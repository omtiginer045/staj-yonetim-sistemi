"use server";
// Chatbot eylemleri (GR-60…GR-67). Soru sorma giriş yapmış her role açıktır; cevaplanamayan soru yalnızca öğrenci
// sorduysa komisyona iletilir (GR-64). İnceleme yalnızca komisyonda, kendi biriminin sorularında (GR-65, GR-66).
import { refresh } from "next/cache";
import { z } from "zod";
import { emitEvent } from "@/lib/bildirim/olay";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/kayit-defteri";
import { wakeChatService } from "@/lib/sohbet/istemci";
import { MAX_QUESTION, MIN_QUESTION, runChat, type ChatSource } from "@/lib/sohbet/sor";
import { quotaProblem } from "@/lib/sohbet/veri";
import { ForbiddenError, requireActionUser } from "@/lib/yetki";
import type { ChatReview } from "@/generated/prisma/enums";
import type { ActionState } from "./durum";

export type ChatMessage = {
  id: string;
  question: string;
  answer: string;
  outcome: string;
  review: string;
  reviewedAnswer: string | null;
  sources: ChatSource[];
  createdAt: string;
};

export type AskResult = { ok: true; message: ChatMessage } | { ok: false; error: string };

const ALL_ROLES = ["STUDENT", "COMMISSION", "ADVISOR"] as const;

function toMessage(q: {
  id: string; question: string; answer: string; outcome: string; review: string; reviewedAnswer: string | null; sources: unknown; createdAt: Date;
}): ChatMessage {
  return {
    id: q.id, question: q.question, answer: q.answer, outcome: q.outcome, review: q.review, reviewedAnswer: q.reviewedAnswer,
    sources: Array.isArray(q.sources) ? (q.sources as ChatSource[]) : [], createdAt: q.createdAt.toISOString(),
  };
}

async function currentUserOrNull() {
  try {
    return await requireActionUser([...ALL_ROLES]);
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

export async function soruSor(rawQuestion: string): Promise<AskResult> {
  const user = await currentUserOrNull();
  if (!user) return { ok: false, error: "Soru sormak için giriş yapın." };
  const question = String(rawQuestion ?? "").replace(/\s+/g, " ").trim();
  if (question.length < MIN_QUESTION) return { ok: false, error: "Sorunuzu yazın." };
  if (question.length > MAX_QUESTION) return { ok: false, error: `Soru en çok ${MAX_QUESTION} karakter olabilir.` };
  const quota = await quotaProblem(user);
  if (quota) return { ok: false, error: quota };

  const run = await runChat({ user, question });
  const codeAnswered = run.outcome === "CALCULATION" || run.outcome === "STATUS" || run.outcome === "ERROR";
  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.chatQuestion.create({
      data: {
        unitId: user.unitId, userId: user.id, question, answer: run.answer, outcome: run.outcome, sources: run.sources,
        modelAnswer: run.modelAnswer, note: run.note, provider: run.provider, model: run.model, promptVersion: run.promptVersion,
        durationMs: run.durationMs, review: codeAnswered ? "DISMISSED" : "PENDING",
      },
    });
    if (run.outcome === "UNKNOWN" && user.role === "STUDENT") {
      await emitEvent(tx, { type: "CHAT_UNANSWERED", actorId: user.id, payload: { question, unitId: user.unitId, questionId: row.id } });
    }
    return row;
  });
  return { ok: true, message: toMessage(saved) };
}

/** Panel açılınca: son sorular ve servisin uyandırılması (Render ücretsiz planı). */
export async function sohbetGecmisi(): Promise<ChatMessage[]> {
  const user = await currentUserOrNull();
  if (!user) return [];
  const [rows] = await Promise.all([
    prisma.chatQuestion.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    wakeChatService(),
  ]);
  return rows.reverse().map(toMessage);
}

// ── Komisyon incelemesi (GR-65, GR-66; GR-09 SSS) ──────────────────────────────────────────────────────

const reviewSchema = z.object({
  id: z.string().min(1),
  islem: z.enum(["dogrula", "duzelt", "cevapla", "gec", "kaydet", "kaldir"]),
  cevap: z.string().trim().max(4000).optional().default(""),
  kbSoru: z.string().trim().max(500).optional().default(""),
  sss: z.string().optional(),
});

const MIN_ANSWER = 10;

export async function soruIncele(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Geçersiz istek." };
  const { id, islem, cevap, kbSoru, sss } = parsed.data;
  const fail = (message: string): ActionState => ({ message, values: { cevap, kbSoru } });
  const q = await prisma.chatQuestion.findFirst({
    where: { id, unitId: actor.unitId },
    include: { user: { select: { id: true, role: true } } },
  });
  if (!q) return fail("Soru bulunamadı.");
  const showInFaq = sss === "on";
  const kbQuestion = kbSoru || q.question;
  const reviewedNow = { reviewedById: actor.id, reviewedAt: new Date() };

  if (islem === "kaldir") {
    await prisma.chatQuestion.update({ where: { id }, data: { inKnowledgeBase: false, showInFaq: false } });
    await audit(actor.id, "sohbet.bilgi_tabanindan_cikarildi", { type: "chat_question", id });
    refresh();
    return { ok: true, message: "Bilgi tabanından çıkarıldı; sonraki cevaplarda kullanılmayacak." };
  }
  if (islem === "kaydet") {
    if (!q.reviewedAnswer) return fail("Bu soru henüz incelenmedi.");
    if (cevap.length < MIN_ANSWER) return fail(`Cevap en az ${MIN_ANSWER} karakter olmalı.`);
    await prisma.chatQuestion.update({ where: { id }, data: { reviewedAnswer: cevap, kbQuestion, showInFaq, inKnowledgeBase: true, ...reviewedNow } });
    await audit(actor.id, "sohbet.bilgi_tabani_guncellendi", { type: "chat_question", id }, { showInFaq });
    refresh();
    return { ok: true, message: "Bilgi tabanındaki kayıt güncellendi." };
  }
  if (q.review !== "PENDING") return fail("Bu soru zaten incelendi.");
  if (islem === "gec") {
    await prisma.chatQuestion.update({ where: { id }, data: { review: "DISMISSED", ...reviewedNow } });
    await audit(actor.id, "sohbet.gecildi", { type: "chat_question", id });
    refresh();
    return { ok: true, message: "Soru incelendi olarak işaretlendi; bilgi tabanına eklenmedi." };
  }

  let review: ChatReview;
  let answer: string;
  let result: "dogrulandi" | "duzeltildi" | "cevaplandi";
  if (islem === "dogrula") {
    if (q.outcome !== "ANSWERED") return fail("Yalnızca yapay zekânın cevapladığı sorular doğrulanabilir.");
    [review, answer, result] = ["VERIFIED", q.answer, "dogrulandi"];
  } else {
    if (cevap.length < MIN_ANSWER) return fail(`Cevap en az ${MIN_ANSWER} karakter olmalı.`);
    if (islem === "duzelt" && q.outcome !== "ANSWERED") return fail("Yalnızca yapay zekânın cevapladığı sorular düzeltilebilir.");
    [review, answer, result] = islem === "duzelt" ? ["CORRECTED", cevap, "duzeltildi"] : ["ANSWERED", cevap, "cevaplandi"];
  }
  await prisma.$transaction(async (tx) => {
    await tx.chatQuestion.update({
      where: { id },
      data: { review, reviewedAnswer: answer, kbQuestion, inKnowledgeBase: true, showInFaq, ...reviewedNow },
    });
    if (q.user.role === "STUDENT") {
      await emitEvent(tx, {
        type: "CHAT_ANSWERED", actorId: actor.id,
        payload: { question: q.question, studentId: q.user.id, sonuc: result, cevap: answer, questionId: id },
      });
    }
  });
  await audit(actor.id, `sohbet.${result}`, { type: "chat_question", id }, { showInFaq });
  refresh();
  const notified = q.user.role === "STUDENT" ? " Öğrenciye bildirim gönderildi." : "";
  return { ok: true, message: `Kaydedildi ve bilgi tabanına eklendi.${notified}` };
}
