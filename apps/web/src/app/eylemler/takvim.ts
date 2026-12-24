"use server";
// GR-80: akademik takvim ve tatiller. Düzenlemeler birimin taslağına yazılır; "Onayla ve yayımla" ile yürürlüğe
// girer. Kurallar src/lib/takvim-taslagi.ts'te (saf). Her yayımlama değişiklikleriyle audit_logs'a yazılır.
import { refresh } from "next/cache";
import { after } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { runCheck } from "@/lib/denetim";
import { audit } from "@/lib/kayit-defteri";
import { changeStatus } from "@/lib/staj-durumu";
import { loadPublishedCalendar, replaceCalendar } from "@/lib/takvim";
import {
  calendarDiff, putHoliday, putYear, removeHoliday, removeYear, YEAR_FIELDS, type CalendarData, type PutResult, type YearData, type YearField,
} from "@/lib/takvim-taslagi";
import { applicationsWaitingForCalendar } from "@/lib/takvim-veri";
import { requireActionUser, type CurrentUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

const STALE = "Takvim taslağı bu arada değişti; sayfayı yenileyip yeniden dene.";
const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

function entered(formData: FormData): Record<string, string> {
  return Object.fromEntries([...formData.entries()].filter(([k, v]) => !k.startsWith("$") && typeof v === "string") as [string, string][]);
}

/** Taslağı (yoksa yayımdakinden başlayarak) değiştirir. Taslak yayımdakiyle aynı hâle gelirse silinir. */
async function editDraft(actor: CurrentUser, change: (data: CalendarData) => PutResult): Promise<{ errors?: Record<string, string>; stale?: boolean }> {
  const { unitId } = actor;
  const [published, draft] = await Promise.all([loadPublishedCalendar(unitId), prisma.calendarDraft.findUnique({ where: { unitId } })]);
  const result = change((draft?.data as CalendarData | undefined) ?? published);
  if (!result.ok) return { errors: result.errors };
  const where = { unitId, revision: draft?.revision };
  if (calendarDiff(published, result.data).length === 0) {
    if (draft) await prisma.calendarDraft.deleteMany({ where });
    return {};
  }
  const data = result.data as unknown as Prisma.InputJsonValue;
  if (draft) {
    const { count } = await prisma.calendarDraft.updateMany({ where, data: { data, updatedById: actor.id, revision: { increment: 1 } } });
    return { stale: count !== 1 };
  }
  // Aynı anda iki üye ilk taslağı açarsa ikincisi eklenmez (birincinin üstüne yazılmaz).
  const { count } = await prisma.calendarDraft.createMany({ data: [{ unitId, data, updatedById: actor.id }], skipDuplicates: true });
  return { stale: count !== 1 };
}

async function saved(actor: CurrentUser, formData: FormData, change: (data: CalendarData) => PutResult, message: string): Promise<ActionState> {
  const { errors, stale } = await editDraft(actor, change);
  if (errors) return { errors, values: entered(formData), message: Object.values(errors)[0] };
  if (stale) return { values: entered(formData), message: STALE };
  refresh();
  return { ok: true, message };
}

export async function takvimYiliKaydet(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const year = {
    name: text(formData, "name"),
    ...Object.fromEntries((Object.keys(YEAR_FIELDS) as YearField[]).map((f) => [f, text(formData, f) || null])),
  } as YearData;
  return saved(actor, formData, (data) => putYear(data, text(formData, "original") || null, year), `${year.name} taslağa kaydedildi.`);
}

export async function takvimYiliSil(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const name = text(formData, "original");
  return saved(actor, formData, (data) => ({ ok: true, data: removeYear(data, name) }), `${name} taslaktan çıkarıldı.`);
}

const holidayKey = (formData: FormData) => ({ name: text(formData, "originalName"), start: text(formData, "originalStart") });

export async function tatilKaydet(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const start = text(formData, "start");
  const holiday = { name: text(formData, "name"), start, end: text(formData, "end") || start, halfDay: formData.get("halfDay") === "on" };
  const key = holidayKey(formData);
  return saved(actor, formData, (data) => putHoliday(data, key.start ? key : null, holiday), `${holiday.name} taslağa kaydedildi.`);
}

export async function tatilSil(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const key = holidayKey(formData);
  return saved(actor, formData, (data) => ({ ok: true, data: removeHoliday(data, key) }), `${key.name} taslaktan çıkarıldı.`);
}

export async function taslagiSil(): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  await prisma.calendarDraft.deleteMany({ where: { unitId: actor.unitId } });
  refresh();
  return { ok: true, message: "Taslak silindi; yayımdaki takvim değişmedi." };
}

/** Yalnızca ekranda görülen sürüm yayımlanır: bu arada değiştiyse komisyon önce yeni hâlini görür. */
export async function taslagiYayimla(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const { unitId } = actor;
  const revision = Number(formData.get("revision"));
  const changes = await prisma.$transaction(async (tx) => {
    const draft = await tx.calendarDraft.findUnique({ where: { unitId } });
    if (!draft || draft.revision !== revision) return null;
    const { count } = await tx.calendarDraft.deleteMany({ where: { unitId, revision } });
    if (count !== 1) return null;
    const data = draft.data as unknown as CalendarData;
    const diff = calendarDiff(await loadPublishedCalendar(unitId, tx), data);
    await replaceCalendar(tx, unitId, data);
    return diff;
  });
  if (!changes) return { message: STALE };
  await audit(actor.id, "takvim.yayimlandi", { type: "unit", id: unitId }, { changes });
  refresh();
  return { ok: true, message: "Takvim yayımlandı. Yeni denetimler, tarih hesaplayıcı ve chatbot artık bunu kullanıyor." };
}

/** Takvim eksik olduğu için dönen başvuruyu, öğrencinin bir şey yapmasına gerek kalmadan yeniden denetler. */
export async function takvimSonrasiDenetle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const waiting = await applicationsWaitingForCalendar(actor.unitId, await loadPublishedCalendar(actor.unitId));
  const target = waiting.find((w) => w.id === text(formData, "internshipId"));
  if (!target) return { message: "Bu başvuru artık yeniden denetim beklemiyor; sayfayı yenile." };
  const moved = await prisma.$transaction(async (tx) => {
    const ok = await changeStatus(tx, target.id, ["NEEDS_FIX"], "AI_CHECK", actor.id, "Akademik takvim güncellendi; belge yeniden denetleniyor.");
    if (ok) await tx.document.update({ where: { id: target.documentId }, data: { checkStartedAt: new Date(), checkError: null } });
    return ok;
  });
  if (!moved) return { message: "Başvuru bu arada değişti; sayfayı yenile." };
  await audit(actor.id, "basvuru.takvim_sonrasi_denetim", { type: "internship", id: target.id });
  after(() => runCheck(target.documentId, { claimed: true }));
  refresh();
  return { ok: true, message: `${target.name} yeniden denetime gönderildi.` };
}
