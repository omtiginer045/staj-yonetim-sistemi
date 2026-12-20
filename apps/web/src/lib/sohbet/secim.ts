// Modele gönderilecek parçaların seçimi (saf). Gömme ya da vektör veritabanı yok: soru ile parçanın ortak kökleri
// sayılır, en ilgiliden başlanarak karakter bütçesi dolana kadar alınır. Gemini'de bütçe bütün kaynağa yeter
// (pratikte hepsi gider, sıra önemlidir); küçük bağlamlı yerel modelde (Ollama) yalnızca en ilgililer gider.
import type { Chunk } from "./parcalar.ts";
import { stems } from "./metin.ts";

/** Her soruda giden parçalar: kurallar ve takvimdeki yıllar (GR-62: hangi yılın takvimi olduğu bilinsin). */
export const PINNED_IDS = ["kurallar", "takvim-yillar"];

export const DEFAULT_CONTEXT_CHARS = 60_000;

export function scoreChunk(questionStems: Set<string>, chunk: Chunk): number {
  const title = stems(chunk.title);
  const text = stems(chunk.text);
  let score = 0;
  for (const stem of questionStems) {
    if (title.has(stem)) score += 2;
    else if (text.has(stem)) score += 1;
  }
  return score;
}

export function selectChunks(chunks: Chunk[], question: string, budget = DEFAULT_CONTEXT_CHARS): Chunk[] {
  const q = stems(question);
  const pinned = chunks.filter((c) => PINNED_IDS.includes(c.id));
  const ranked = chunks
    .map((chunk, index) => ({ chunk, index, score: scoreChunk(q, chunk) }))
    .filter((r) => !PINNED_IDS.includes(r.chunk.id))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const size = (c: Chunk) => c.title.length + c.text.length;
  let used = pinned.reduce((sum, c) => sum + size(c), 0);
  const chosen = [...pinned];
  for (const { chunk } of ranked) {
    if (used + size(chunk) > budget) continue; // büyük bir parça sığmazsa daha küçükler denenir
    chosen.push(chunk);
    used += size(chunk);
  }
  return chosen;
}

/** CHAT_CONTEXT_CHARS ortam değişkeni (yoksa ya da geçersizse varsayılan). */
export function contextBudget(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 2_000 ? n : DEFAULT_CONTEXT_CHARS;
}
