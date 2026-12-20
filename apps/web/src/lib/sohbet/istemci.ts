// Denetim servisinin POST /sohbet ucu (CLAUDE.md "Model": bütün model çağrıları servisteki sağlayıcı arayüzünden
// geçer). Öğrenci cevabı beklediği için süre kısa: servis yoğunsa hata döner, öğrenciye "şu an yoğun" gösterilir.
import { z } from "zod";
import type { ChatReading } from "./karar.ts";
import type { Chunk } from "./parcalar.ts";

const REQUEST_TIMEOUT_MS = 55_000; // Render uykudan uyanırken ilk istek 30–50 sn sürebilir

const responseSchema = z.object({
  tur: z.enum(["cevap", "konu_disi", "bilinmiyor", "tarih_hesabi", "basvuru_durumu"]),
  cevap: z.string().nullable(),
  kaynaklar: z.array(z.string()),
  hesap: z.object({ baslangic: z.string().nullable(), cumartesi: z.boolean().nullable() }).nullable(),
  model: z.object({ saglayici: z.string(), model: z.string(), istem_surumu: z.string() }),
});

export type ChatServiceResult = { reading: ChatReading; provider: string; model: string; promptVersion: string };

export class ChatServiceError extends Error {}

function serviceConfig(): { url: string; key: string } {
  const url = process.env.DENETIM_API_URL;
  const key = process.env.DENETIM_API_KEY;
  if (!url || !key) throw new ChatServiceError("Denetim servisi ayarlanmamış (DENETIM_API_URL, DENETIM_API_KEY).");
  return { url: url.replace(/\/$/, ""), key };
}

export async function callChatService(input: {
  question: string;
  chunks: Chunk[];
  history: { question: string; answer: string }[];
  today: string;
}): Promise<ChatServiceResult> {
  const { url, key } = serviceConfig();
  let response: Response;
  try {
    response = await fetch(`${url}/sohbet`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": key },
      body: JSON.stringify({
        soru: input.question,
        parcalar: input.chunks.map((c) => ({ kimlik: c.id, kaynak: c.source, baslik: c.title, metin: c.text })),
        gecmis: input.history.map((h) => ({ soru: h.question, cevap: h.answer })),
        bugun: input.today,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new ChatServiceError(`Denetim servisine ulaşılamadı: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new ChatServiceError(`Denetim servisi ${response.status} döndü${detail ? `: ${detail.slice(0, 300)}` : ""}`);
  }
  const data = responseSchema.parse(await response.json());
  return {
    reading: { tur: data.tur, cevap: data.cevap, kaynaklar: data.kaynaklar, hesap: data.hesap },
    provider: data.model.saglayici,
    model: data.model.model,
    promptVersion: data.model.istem_surumu,
  };
}

/** Sohbet paneli açılınca: Render'ın ücretsiz planında uyuyan servisi ilk sorudan önce uyandırır (/health herkese açık). */
export async function wakeChatService(): Promise<void> {
  const url = process.env.DENETIM_API_URL;
  if (!url) return;
  await fetch(`${url.replace(/\/$/, "")}/health`, { signal: AbortSignal.timeout(3_000) }).catch(() => undefined);
}
