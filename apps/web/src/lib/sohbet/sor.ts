// Bir sorunun baştan sona işlenmesi (kaydetmeden): parçalar → seçim → model (denetim servisi) → kod kararı → metin.
// Sunucu eylemi sonucu kaydeder ve olayı üretir; değerlendirme betiği yalnızca sonucu kullanır (next/* yok).
import { loadCalendar } from "../takvim.ts";
import { todayIsoInTurkey } from "../tarih.ts";
import { BUSY_TEXT, decide, statusText, UNKNOWN_TEXT_STAFF, UNKNOWN_TEXT_STUDENT, type ChatOutcome } from "./karar.ts";
import { callChatService } from "./istemci.ts";
import { sourceLabel } from "./parcalar.ts";
import { contextBudget, selectChunks } from "./secim.ts";
import { loadChunks, loadHistory, loadStatus } from "./veri.ts";

export type ChatSource = { id: string; label: string; href: string | null };

export type ChatRun = {
  outcome: ChatOutcome;
  answer: string;
  sources: ChatSource[];
  modelAnswer: string | null;
  note: string | null;
  provider: string | null;
  model: string | null;
  promptVersion: string | null;
  durationMs: number;
  sentChunks: number;
};

export const MIN_QUESTION = 3;
export const MAX_QUESTION = 500;

export async function runChat(input: {
  user: { id: string; unitId: string; role: string };
  question: string;
  useHistory?: boolean;
  now?: Date;
}): Promise<ChatRun> {
  const started = Date.now();
  const now = input.now ?? new Date();
  const [{ chunks, workdays }, calendar, history] = await Promise.all([
    loadChunks(input.user.unitId),
    loadCalendar(input.user.unitId),
    input.useHistory === false ? [] : loadHistory(input.user.id, now),
  ]);
  const selected = selectChunks(chunks, input.question, contextBudget(process.env.CHAT_CONTEXT_CHARS));
  const base = { sentChunks: selected.length };

  let service;
  try {
    service = await callChatService({ question: input.question, chunks: selected, history, today: todayIsoInTurkey(now) });
  } catch (error) {
    console.error("[sohbet] servis hatası:", error instanceof Error ? error.message : error);
    return {
      ...base, outcome: "ERROR", answer: BUSY_TEXT, sources: [], modelAnswer: null,
      note: error instanceof Error ? error.message.slice(0, 500) : "Bilinmeyen hata", provider: null, model: null, promptVersion: null,
      durationMs: Date.now() - started,
    };
  }

  const decision = decide(service.reading, { chunks: selected, calendar, workdays });
  let answer = decision.answer;
  if (decision.outcome === "UNKNOWN") answer = input.user.role === "STUDENT" ? UNKNOWN_TEXT_STUDENT : UNKNOWN_TEXT_STAFF;
  if (decision.outcome === "STATUS") {
    const status = await loadStatus(input.user.id);
    answer = statusText(input.user.role, status.internship, status.steps);
  }
  const byId = new Map(selected.map((c) => [c.id, c]));
  return {
    ...base,
    outcome: decision.outcome,
    answer: answer ?? "",
    // Kaynak yalnızca gösterilen cevapta anlamlıdır (kod cevabı reddettiyse kaynak da gösterilmez).
    sources: (decision.outcome === "ANSWERED" || decision.outcome === "CALCULATION" ? decision.sourceIds : []).flatMap((id) => {
      const c = byId.get(id);
      return c ? [{ id, label: sourceLabel(c), href: c.href }] : [];
    }),
    modelAnswer: service.reading.cevap,
    note: decision.note,
    provider: service.provider,
    model: service.model,
    promptVersion: service.promptVersion,
    durationMs: Date.now() - started,
  };
}
