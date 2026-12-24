// Defter denetimi istemcisi (GR-41, GR-42; rapor 12). Defteri denetim servisine (POST /defter) gönderir ve sonucu
// logbook_checks'e yazar. Sonuç uyarıdır: durum değiştirmez, kararı komisyon verir (GR-43). İstek yanıttan sonra
// arka planda çalışır (after); hata olursa belgeye yazılır, öğrenci "yeniden denet" ile tekrar başlatabilir.
import { z } from "zod";
import { prisma } from "./db.ts";
import { LOCKED_TEXT, STALE_AFTER_MS, errorForStatus, isLocked } from "./denetim.ts";
import { getFile } from "./depolama.ts";

const REQUEST_TIMEOUT_MS = 280_000;

const responseSchema = z.object({
  sayfa_sayisi: z.number().int(),
  ozet: z.object({
    genel: z.string(),
    teknolojiler: z.array(z.string()),
    gunler: z.array(z.object({ sayfa: z.number().int(), tarih: z.string().nullable(), ozet: z.string().nullable() })),
  }),
  sayfalar: z.array(
    z.object({
      sayfa: z.number().int(),
      tur: z.string(),
      tarih: z.string().nullable(),
      imza: z.boolean().nullable(),
      kase: z.boolean().nullable(),
      gozlem: z.string().nullable(),
    }),
  ),
  son_sayfa: z.object({ video_linki: z.string().nullable(), karekod: z.boolean() }),
  kontroller: z.array(
    z.object({ kod: z.string(), baslik: z.string(), sonuc: z.enum(["dogru", "yanlis", "bilinmiyor"]), gerekce: z.string(), sayfalar: z.array(z.number().int()) }),
  ),
  model: z.object({ saglayici: z.string(), model: z.string(), istem_surumleri: z.record(z.string(), z.string()) }),
});

export type LogbookResult = z.infer<typeof responseSchema>;
export type LogbookCheckItem = LogbookResult["kontroller"][number];
export type LogbookPageRow = LogbookResult["sayfalar"][number];
export type LogbookSummary = LogbookResult["ozet"];

export function parseLogbookResponse(json: unknown): LogbookResult {
  return responseSchema.parse(json);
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

async function recordError(documentId: string, message: string) {
  await prisma.document.update({ where: { id: documentId }, data: { checkError: message } });
}

/** Defteri denetler. claimed: çağıran denetimi zaten başlatılmış olarak işaretledi (yükleme anında). */
export async function runLogbookCheck(documentId: string, { claimed = false }: { claimed?: boolean } = {}): Promise<void> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: { id: true, kind: true, storageKey: true, internship: { select: { workdays: true, videoUrl: true, unit: { select: { isDemo: true } } } } },
  });
  if (!doc || doc.kind !== "LOGBOOK") return;
  if (!claimed && !(await claim(doc.id))) return;

  const url = process.env.DENETIM_API_URL;
  const key = process.env.DENETIM_API_KEY;
  if (!url || !key) {
    await recordError(doc.id, "Denetim servisi ayarlanmamış (DENETIM_API_URL, DENETIM_API_KEY). Komisyona bildir.");
    return;
  }
  const file = await getFile(doc.storageKey);
  if (!file) {
    await recordError(doc.id, "Defter dosyası bulunamadı. Defteri yeniden yükle.");
    return;
  }
  let result: LogbookResult;
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/defter`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": key },
      body: JSON.stringify({
        belge: Buffer.from(file.data).toString("base64"),
        demo: doc.internship.unit.isDemo,
        baglam: { is_gunu: doc.internship.workdays, video_linki: doc.internship.videoUrl },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (isLocked(response.status)) {
      await recordError(doc.id, LOCKED_TEXT);
      return;
    }
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      console.error("[defter] servis hatası", response.status, detail);
      const message = response.status === 422 ? `Defter okunamadı: ${safeDetail(detail) ?? "dosya bozuk ya da sayfa sınırını aşıyor"}. Defteri yeniden yükle.` : errorForStatus(response.status).message;
      await recordError(doc.id, message);
      return;
    }
    result = parseLogbookResponse(await response.json());
  } catch (error) {
    console.error("[defter] istek başarısız:", error instanceof Error ? error.message : error);
    await recordError(doc.id, errorForStatus(0).message);
    return;
  }
  await prisma.$transaction([
    prisma.logbookCheck.create({
      data: {
        documentId: doc.id, provider: result.model.saglayici, model: result.model.model, promptVersions: result.model.istem_surumleri,
        pageCount: result.sayfa_sayisi, summary: result.ozet, pages: result.sayfalar, lastPage: result.son_sayfa, checks: result.kontroller,
      },
    }),
    prisma.document.update({ where: { id: doc.id }, data: { checkError: null } }),
  ]);
}

/** FastAPI hata cevabındaki "detail" metni (yalnızca kısa, düz metinse). */
function safeDetail(body: string): string | null {
  try {
    const detail = (JSON.parse(body) as { detail?: unknown }).detail;
    return typeof detail === "string" && detail.length < 200 ? detail.replace(/\.$/, "") : null;
  } catch {
    return null;
  }
}
