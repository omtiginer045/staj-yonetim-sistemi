// Denetim servisi istemcisi (CLAUDE.md "Belge denetimi"). Web uygulaması veritabanının tek sahibidir: servise
// PDF ile bağlamı (yükleme zamanı, takvim, bilinen kaşe/imza özetleri) gönderir, sonucu kendisi saklar.
// Denetim yanıt döndükten sonra arka planda çalışır (after); hata olursa başvuru AI_CHECK'te kalır ve
// öğrenci "yeniden denet" ile tekrar başlatabilir.
import { z } from "zod";
import { statusAfterCheck, type ReadFields } from "./basvuru.ts";
import { prisma } from "./db.ts";
import { getFile } from "./depolama.ts";
import { changeStatus } from "./staj-durumu.ts";
import { HEADER_FORM, headerPayload } from "./form-surumleri.ts";
import { withTitle } from "./kural-seti.ts";
import { loadFormVersions, loadRuleset } from "./kurallar-veri.ts";
import { loadPublishedCalendar } from "./takvim.ts";
import { calendarPayload } from "./takvim-taslagi.ts";

const REQUEST_TIMEOUT_MS = 280_000; // FO-07 hedefi 60 sn; model yoğunken servisin yeniden denemeleri uzayabilir
/** Bu süreden eski, sonuçlanmamış bir denetim takılmış sayılır; yeniden başlatılabilir. */
export const STALE_AFTER_MS = 5 * 60_000;

/** "Yeniden denet" düğmesi: son deneme hata verdiyse ya da takıldıysa. */
export function canRetryCheck(doc: { checkStartedAt: Date | null; checkError: string | null }, now = Date.now()): boolean {
  if (doc.checkError) return true;
  return !doc.checkStartedAt || now - doc.checkStartedAt.getTime() > STALE_AFTER_MS;
}

const DECISION_TYPES = { kural: "RULE", model: "MODEL", model_pdf: "MODEL_PDF" } as const;

const responseSchema = z.object({
  belge_turu: z.string(),
  kural_seti_tanimli: z.boolean(),
  maddeler: z.array(
    z.object({
      madde: z.number().int(),
      sonuc: z.enum(["dogru", "yanlis"]),
      gerekce: z.string(),
      okunan_deger: z.string().nullable(),
      karar_turu: z.enum(["kural", "model", "model_pdf"]),
    }),
  ),
  isaretler: z.array(z.object({ tur: z.string(), sayfa: z.number().int(), dhash: z.string() })),
  okunan_alanlar: z.object({
    ogrenci_no: z.string().nullable(),
    ad_soyad: z.string().nullable(),
    firma: z.string().nullable(),
    baslangic: z.string().nullable(),
    bitis: z.string().nullable(),
  }),
  model: z.object({ saglayici: z.string(), model: z.string(), istem_surumleri: z.record(z.string(), z.string()) }),
});

export type ServiceResult = {
  formType: string;
  rulesetDefined: boolean;
  items: { item: number; passed: boolean; reason: string; readValue: string | null; decisionType: "RULE" | "MODEL" | "MODEL_PDF" }[];
  marks: { kind: string; page: number; dhash: string }[];
  readFields: ReadFields;
  provider: string;
  model: string;
  promptVersions: Record<string, string>;
};

export function parseServiceResponse(json: unknown): ServiceResult {
  const data = responseSchema.parse(json);
  return {
    formType: data.belge_turu,
    rulesetDefined: data.kural_seti_tanimli,
    items: data.maddeler.map((m) => ({
      item: m.madde, passed: m.sonuc === "dogru", reason: m.gerekce, readValue: m.okunan_deger, decisionType: DECISION_TYPES[m.karar_turu],
    })),
    marks: data.isaretler.map((m) => ({ kind: m.tur, page: m.sayfa, dhash: m.dhash })),
    readFields: data.okunan_alanlar,
    provider: data.model.saglayici,
    model: data.model.model,
    promptVersions: data.model.istem_surumleri,
  };
}

/** Gerçek belge kilidi (services/denetim/denetim/kilit.py): demo dışı belge, izin verilmemiş sağlayıcıya gönderilmez. */
export const isLocked = (status: number) => status === 451;
export const LOCKED_TEXT = "Belge, kişisel verilerin korunması için yapay zekâya gönderilmedi; komisyon elle inceler.";

/** retry: öğrenci "yeniden denet" diyebilir; false: belge yeniden yüklenmeli. */
export function errorForStatus(status: number): { message: string; retry: boolean } {
  if (status === 503 || status === 429) {
    return { message: "Denetim sırada: model şu an yoğun ya da istek sınırı doldu. Birkaç dakika sonra yeniden dene.", retry: true };
  }
  if (status === 422 || status === 413) {
    return { message: "Belge okunamadı: dosya bozuk ya da okunabilir bir PDF değil. Belgeyi yeniden yükle.", retry: false };
  }
  return { message: "Denetim servisine şu an ulaşılamıyor. Birkaç dakika sonra yeniden dene.", retry: true };
}

/** Aynı birimin başka başvurularındaki işaret özetleri. Aynı başvurunun önceki sürümleri ve demoda aynı
 * örnekten üretilmiş belgeler gönderilmez (CLAUDE.md, madde 19, 20, 22). */
async function knownMarks(document: { id: string; internshipId: string; sampleName: string | null; unitId: string }) {
  const rows = await prisma.markFingerprint.findMany({
    where: {
      document: {
        internshipId: { not: document.internshipId },
        internship: { unitId: document.unitId },
        ...(document.sampleName ? { OR: [{ sampleName: null }, { sampleName: { not: document.sampleName } }] } : {}),
      },
    },
    select: { documentId: true, kind: true, dhash: true },
  });
  return rows.map((r) => ({ belge: r.documentId, tur: r.kind, dhash: r.dhash }));
}

async function claim(documentId: string): Promise<boolean> {
  const { count } = await prisma.document.updateMany({
    where: {
      id: documentId,
      OR: [{ checkStartedAt: null }, { checkError: { not: null } }, { checkStartedAt: { lt: new Date(Date.now() - STALE_AFTER_MS) } }],
    },
    data: { checkStartedAt: new Date(), checkError: null },
  });
  return count === 1;
}

async function recordError(documentId: string, message: string, internshipId: string, moveToFix: boolean) {
  await prisma.$transaction(async (tx) => {
    await tx.document.update({ where: { id: documentId }, data: { checkError: message } });
    if (moveToFix) await changeStatus(tx, internshipId, ["AI_CHECK"], "NEEDS_FIX", null, message);
  });
}

/**
 * Ana formu denetim servisine gönderir, sonucu yazar ve durumu ilerletir. Durum AI_CHECK değilse bir şey yapmaz.
 * claimed: çağıran denetimi zaten başlatılmış olarak işaretledi (başvuru gönderilirken checkStartedAt yazılır).
 */
export async function runCheck(documentId: string, { claimed = false }: { claimed?: boolean } = {}): Promise<void> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: { id: true, internshipId: true, storageKey: true, uploadedAt: true, sampleName: true, internship: { select: { status: true, unitId: true, unit: { select: { isDemo: true } } } } },
  });
  if (!doc || doc.internship.status !== "AI_CHECK") return;
  // Sahiplenme: denetim sürüyorsa (başlamış, hatasız, bayatlamamış) ikinci bir istek gönderilmez.
  if (!claimed && !(await claim(doc.id))) return;

  const url = process.env.DENETIM_API_URL;
  const key = process.env.DENETIM_API_KEY;
  if (!url || !key) {
    await recordError(doc.id, "Denetim servisi ayarlanmamış (DENETIM_API_URL, DENETIM_API_KEY). Komisyona bildir.", doc.internshipId, false);
    return;
  }
  const file = await getFile(doc.storageKey);
  if (!file) {
    await recordError(doc.id, "Belge dosyası bulunamadı. Belgeyi yeniden yükle.", doc.internshipId, true);
    return;
  }

  const ruleset = await loadRuleset(doc.internship.unitId);
  const openItems = new Map(ruleset.items.filter((i) => i.isActive).map((i) => [i.number, i]));
  let result: ServiceResult;
  try {
    const [calendar, forms, marks] = await Promise.all([
      loadPublishedCalendar(doc.internship.unitId),
      loadFormVersions(doc.internship.unitId, HEADER_FORM),
      knownMarks({ id: doc.id, internshipId: doc.internshipId, sampleName: doc.sampleName, unitId: doc.internship.unitId }),
    ]);
    const response = await fetch(`${url.replace(/\/$/, "")}/denetim`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": key },
      body: JSON.stringify({
        belge: Buffer.from(file.data).toString("base64"),
        demo: doc.internship.unit.isDemo,
        baglam: { yukleme_zamani: doc.uploadedAt.toISOString(), takvim: calendarPayload(calendar), bilinen_isaretler: marks, form_surumleri: headerPayload(forms), aktif_maddeler: [...openItems.keys()] },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (isLocked(response.status)) {
      await prisma.$transaction(async (tx) => {
        await tx.document.update({ where: { id: doc.id }, data: { checkError: LOCKED_TEXT } });
        await changeStatus(tx, doc.internshipId, ["AI_CHECK"], "COMMISSION_REVIEW", null, LOCKED_TEXT);
      });
      return;
    }
    if (!response.ok) {
      const { message, retry } = errorForStatus(response.status);
      console.error("[denetim] servis hatası", response.status, (await response.text()).slice(0, 300));
      await recordError(doc.id, message, doc.internshipId, !retry);
      return;
    }
    result = parseServiceResponse(await response.json());
    // Eski sürüm bir servis kapalı maddeleri de döndürebilir: sonuç yalnızca açık maddelerden kurulur (GR-82).
    result.items = result.items.flatMap((i) => {
      const item = openItems.get(i.item);
      return item ? [{ ...i, reason: withTitle(i.reason, item) }] : [];
    });
  } catch (error) {
    console.error("[denetim] istek başarısız:", error instanceof Error ? error.message : error);
    await recordError(doc.id, errorForStatus(0).message, doc.internshipId, false);
    return;
  }

  const next = statusAfterCheck({ rulesetDefined: result.rulesetDefined, items: result.items });
  await prisma.$transaction(async (tx) => {
    const saved = await tx.checkResult.create({
      data: {
        documentId: doc.id,
        rulesetVersion: ruleset.version,
        provider: result.provider,
        model: result.model,
        promptVersions: result.promptVersions,
        formType: result.formType,
        rulesetDefined: result.rulesetDefined,
        readFields: result.readFields,
        items: { create: result.items },
      },
      select: { id: true },
    });
    if (result.marks.length) {
      await tx.markFingerprint.createMany({ data: result.marks.map((m) => ({ documentId: doc.id, kind: m.kind, page: m.page, dhash: m.dhash })) });
    }
    await tx.document.update({ where: { id: doc.id }, data: { checkError: null } });
    const wrong = result.items.filter((i) => !i.passed).length;
    const note = !result.rulesetDefined
      ? `Belge ${result.formType}: kural seti tanımlı değil, komisyon elle inceler.`
      : wrong ? `Yapay zekâ ${wrong} yanlış madde buldu.` : "Yapay zekâ denetimi: bütün maddeler doğru.";
    await changeStatus(tx, doc.internshipId, ["AI_CHECK"], next, null, note, { checkResultId: saved.id });
  });
}
