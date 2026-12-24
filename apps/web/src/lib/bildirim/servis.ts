// Bildirim servisi: giden kutusundaki (notification_events) olayları işler. Her olay için bağlamı okur,
// şablondan alıcı bildirimlerini üretir (sablonlar.ts), site içi kaydı yazar ve dış kanallara gönderir.
// Olay sahiplenilerek işlenir: aynı olay iki istekte birden işlenmez. Yarıda kalan olay (after() kesildi,
// sunucu durdu) bayatlayınca bir sonraki işlemede yeniden alınır; tamamlanmış gönderimler tekrarlanmaz.
import type { InternshipStatus } from "../../generated/prisma/enums.ts";
import { DOCUMENT_NAMES, type DocumentKind } from "../basvuru.ts";
import { prisma } from "../db.ts";
import { defaultChannels, deliverAll, InAppChannel, type ChannelName, type ExternalChannel } from "./kanallar.ts";
import { buildNotifications, type ChatReviewResult, type EventContext, type ItemNote, type Recipient } from "./sablonlar.ts";

const STALE_AFTER_MS = 2 * 60_000;
const BATCH = 25;

const recipientSelect = {
  id: true, name: true, email: true, role: true, isActive: true,
  emailNotifications: true, telegramChatId: true, telegramNotifications: true,
  unit: { select: { isDemo: true } },
} as const;

type RecipientRow = {
  id: string; name: string; email: string; role: Recipient["role"]; isActive: boolean;
  emailNotifications: boolean; telegramChatId: string | null; telegramNotifications: boolean; unit: { isDemo: boolean };
};

function toRecipient(u: RecipientRow): Recipient {
  return {
    id: u.id, name: u.name, email: u.email, role: u.role, unitIsDemo: u.unit.isDemo,
    emailNotifications: u.emailNotifications, telegramChatId: u.telegramChatId, telegramNotifications: u.telegramNotifications,
  };
}

const isoDay = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

async function commissionOf(unitId: string): Promise<Recipient[]> {
  const rows = await prisma.user.findMany({ where: { unitId, role: "COMMISSION", isActive: true }, select: recipientSelect, orderBy: { createdAt: "asc" } });
  return rows.map(toRecipient);
}

async function itemTitles(unitId: string, rulesetVersion: string): Promise<Map<number, string>> {
  const rows = await prisma.checkItem.findMany({ where: { unitId, rulesetVersion }, select: { number: true, title: true } });
  return new Map(rows.map((r) => [r.number, r.title]));
}

type EventRow = { id: string; type: string; internshipId: string | null; payload: unknown };
type StatusPayload = { from?: InternshipStatus | null; to: InternshipStatus; note?: string | null; checkResultId?: string; fixDocuments?: string[] };

/** Olayın bağlamı. null: olay artık işlenemez (staj silindi, öğrenci devre dışı); olay yine işlendi sayılır. */
async function loadContext(event: EventRow): Promise<EventContext | null> {
  const payload = (event.payload ?? {}) as Record<string, unknown>;

  if (event.type === "CHAT_ANSWERED" || event.type === "CHAT_UNANSWERED") {
    const question = String(payload.question ?? "");
    if (event.type === "CHAT_ANSWERED") {
      const student = await prisma.user.findUnique({ where: { id: String(payload.studentId ?? "") }, select: recipientSelect });
      const result = ["cevaplandi", "dogrulandi", "duzeltildi"].includes(String(payload.sonuc)) ? (payload.sonuc as ChatReviewResult) : undefined;
      const answer = typeof payload.cevap === "string" ? payload.cevap : null;
      return student?.isActive ? { type: "CHAT_ANSWERED", question, student: toRecipient(student), result, answer } : null;
    }
    return { type: "CHAT_UNANSWERED", question, commission: await commissionOf(String(payload.unitId ?? "")) };
  }

  if (!event.internshipId) return null;
  const internship = await prisma.internship.findUnique({
    where: { id: event.internshipId },
    select: {
      id: true, unitId: true, kind: true, companyName: true, startDate: true, endDate: true,
      student: { select: { ...recipientSelect, studentNumber: true, advisor: { select: recipientSelect } } },
    },
  });
  if (!internship || !internship.student.isActive) return null;
  const summary = { id: internship.id, kind: internship.kind, companyName: internship.companyName, startDate: isoDay(internship.startDate), endDate: isoDay(internship.endDate) };
  const student = { ...toRecipient(internship.student), studentNumber: internship.student.studentNumber };

  if (event.type === "SGK_REMINDER") return { type: "SGK_REMINDER", internship: summary, student };
  if (event.type === "COMMISSION_APPROVED" || event.type === "APPROVAL_LETTER" || event.type === "GRADE_ENTERED") {
    return { type: event.type, internship: summary, student };
  }

  const p = payload as unknown as StatusPayload;
  const from = p.from ?? null;
  const to = p.to;
  const key = `${from ?? ""}>${to}`;
  const needsCommission = key === "AI_CHECK>COMMISSION_REVIEW" || key === "NEEDS_FIX>COMMISSION_REVIEW" || key === "DRAFT>COMMISSION_REVIEW";
  const advisor = to === "TRANSFERRED" && internship.student.advisor?.isActive ? toRecipient(internship.student.advisor) : null;

  let check: Extract<EventContext, { type: "STATUS_CHANGED" }>["check"] = null;
  if (p.checkResultId) {
    const result = await prisma.checkResult.findUnique({
      where: { id: p.checkResultId },
      select: { rulesetVersion: true, rulesetDefined: true, formType: true, items: { where: { passed: false }, orderBy: { item: "asc" }, select: { item: true, reason: true } } },
    });
    if (result) {
      const titles = await itemTitles(internship.unitId, result.rulesetVersion);
      check = {
        rulesetDefined: result.rulesetDefined,
        formType: result.formType,
        wrong: result.items.map((i) => ({ item: i.item, title: titles.get(i.item) ?? `Madde ${i.item}`, reason: i.reason })),
      };
    }
  }

  let objections: ItemNote[] = [];
  if (key === "NEEDS_FIX>COMMISSION_REVIEW") {
    const latest = await prisma.objection.findFirst({ where: { internshipId: internship.id }, orderBy: { createdAt: "desc" }, select: { checkResultId: true } });
    if (latest) {
      const [rows, result] = await Promise.all([
        prisma.objection.findMany({ where: { checkResultId: latest.checkResultId }, orderBy: { item: "asc" }, select: { item: true, reason: true } }),
        prisma.checkResult.findUnique({ where: { id: latest.checkResultId }, select: { rulesetVersion: true } }),
      ]);
      const titles = await itemTitles(internship.unitId, result?.rulesetVersion ?? "");
      objections = rows.map((o) => ({ item: o.item, title: titles.get(o.item) ?? `Madde ${o.item}`, reason: o.reason }));
    }
  }

  return {
    type: "STATUS_CHANGED", from, to, note: p.note ?? null, internship: summary, student, advisor,
    commission: needsCommission ? await commissionOf(internship.unitId) : [], check, objections,
    fixDocuments: (p.fixDocuments ?? []).map((k) => DOCUMENT_NAMES[k as DocumentKind] ?? k),
  };
}

async function claim(eventId: string): Promise<boolean> {
  const { count } = await prisma.notificationEvent.updateMany({
    where: { id: eventId, processedAt: null, OR: [{ claimedAt: null }, { claimedAt: { lt: new Date(Date.now() - STALE_AFTER_MS) } }] },
    data: { claimedAt: new Date() },
  });
  return count === 1;
}

async function processEvent(event: EventRow, channels: ExternalChannel[]): Promise<void> {
  const ctx = await loadContext(event);
  for (const n of ctx ? buildNotifications(ctx) : []) {
    const stored = await InAppChannel.store(event.id, event.internshipId, n);
    const done = stored.deliveries.map((d) => d.channel as ChannelName);
    await deliverAll(stored.id, n, channels, done);
  }
  await prisma.notificationEvent.update({ where: { id: event.id }, data: { processedAt: new Date() } });
}

/**
 * Bekleyen olayları işler. Bir olayın hatası ötekileri durdurmaz; hatalı olay bayatlayınca yeniden denenir.
 * Olay üreten kod bunu after() ile çağırır (olay.ts); bekleyenler her çağrıda toplanır.
 */
export async function processEvents(channels: ExternalChannel[] = defaultChannels()): Promise<number> {
  let processed = 0;
  try {
    const pending = await prisma.notificationEvent.findMany({
      where: { processedAt: null, OR: [{ claimedAt: null }, { claimedAt: { lt: new Date(Date.now() - STALE_AFTER_MS) } }] },
      orderBy: { createdAt: "asc" },
      take: BATCH,
      select: { id: true, type: true, internshipId: true, payload: true },
    });
    for (const event of pending) {
      if (!(await claim(event.id))) continue;
      try {
        await processEvent(event, channels);
        processed++;
      } catch (error) {
        console.error(`[bildirim] olay ${event.id} işlenemedi:`, error instanceof Error ? error.message : error);
      }
    }
  } catch (error) {
    console.error("[bildirim] olaylar okunamadı:", error instanceof Error ? error.message : error);
  }
  return processed;
}
