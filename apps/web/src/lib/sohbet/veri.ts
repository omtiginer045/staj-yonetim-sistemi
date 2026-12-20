// Chatbot'un veritabanı okumaları (yalnızca sunucuda; seed ve değerlendirme betiği de kullanır, next/* yok).
import { prisma } from "../db.ts";
import { loadInfoSettings } from "../bilgi-merkezi-veri.ts";
import { todayIsoInTurkey } from "../tarih.ts";
import type { StatusInput } from "./karar.ts";
import {
  announcementChunks, calendarChunks, documentsChunk, knowledgeChunks, rulesChunk, stepChunks, verifiedChunks, type Chunk,
} from "./parcalar.ts";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export const CHAT_SETTING_KEYS = { perUser: "sohbet.kisi_gunluk", perUnit: "sohbet.birim_gunluk", minDays: "basvuru.teslim_en_az_gun" } as const;

async function numberSetting(unitId: string, key: string, fallback: number): Promise<number> {
  const row = await prisma.setting.findUnique({ where: { unitId_key: { unitId, key } } });
  const n = Number(row?.value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Bütün kaynak parçaları, birimin güncel içeriğiyle (GR-61, GR-66). */
export async function loadChunks(unitId: string): Promise<{ chunks: Chunk[]; workdays: number }> {
  const [settings, minDays, steps, docs, announcements, years, holidays, knowledge, verified] = await Promise.all([
    loadInfoSettings(unitId),
    numberSetting(unitId, CHAT_SETTING_KEYS.minDays, 20),
    prisma.infoStep.findMany({ where: { unitId }, orderBy: { number: "asc" } }),
    prisma.infoDocument.findMany({ where: { unitId }, orderBy: { sortOrder: "asc" } }),
    prisma.announcement.findMany({ where: { unitId, isPublished: true }, orderBy: { createdAt: "desc" } }),
    prisma.academicYear.findMany({ orderBy: { name: "asc" } }),
    prisma.holiday.findMany({ orderBy: { start: "asc" } }),
    prisma.knowledgeChunk.findMany({ where: { unitId }, orderBy: [{ source: "asc" }, { sortOrder: "asc" }] }),
    prisma.chatQuestion.findMany({
      where: { unitId, inKnowledgeBase: true, reviewedAnswer: { not: null } },
      orderBy: { reviewedAt: "desc" },
      take: 200,
      select: { id: true, question: true, kbQuestion: true, reviewedAnswer: true },
    }),
  ]);
  const chunks: Chunk[] = [
    rulesChunk({ summer: settings.summer, termLastDay: settings.termLastDay, workdays: settings.workdays, minDaysBefore: minDays }),
    ...calendarChunks(
      years.map((y) => ({
        name: y.name,
        springFinalStart: iso(y.springFinalStart), springFinalEnd: iso(y.springFinalEnd),
        springMakeupStart: iso(y.springMakeupStart), springMakeupEnd: iso(y.springMakeupEnd),
        summerSchoolStart: iso(y.summerSchoolStart), summerSchoolEnd: iso(y.summerSchoolEnd),
        summerSchoolExamsStart: iso(y.summerSchoolExamsStart), summerSchoolExamsEnd: iso(y.summerSchoolExamsEnd),
        nextFallStart: iso(y.nextFallStart),
      })),
      holidays.map((h) => ({ name: h.name, start: iso(h.start)!, end: iso(h.end)!, halfDay: h.halfDay })),
    ),
    ...stepChunks(steps),
    ...[documentsChunk(docs)].filter((c): c is Chunk => c !== null),
    ...announcementChunks(announcements),
    ...verifiedChunks(verified.map((v) => ({ id: v.id, question: v.kbQuestion ?? v.question, answer: v.reviewedAnswer! }))),
    ...knowledgeChunks(knowledge, { yonerge: settings.yonerge, elKitabi: settings.elKitabi }),
  ];
  return { chunks, workdays: settings.workdays };
}

/** Aynı sohbetin son iki turu (30 dakika içinde). Başvuru durumu cevapları öğrencinin verisini taşıdığı için modele gitmez. */
export async function loadHistory(userId: string, now = new Date()): Promise<{ question: string; answer: string }[]> {
  const rows = await prisma.chatQuestion.findMany({
    where: { userId, createdAt: { gte: new Date(now.getTime() - 30 * 60_000) }, outcome: { in: ["ANSWERED", "CALCULATION", "OFF_TOPIC", "UNKNOWN"] } },
    orderBy: { createdAt: "desc" },
    take: 2,
    select: { question: true, answer: true },
  });
  return rows.reverse();
}

/** Günlük sınır (ayar): kişi başına ve birim toplamı, Türkiye gününe göre. null: soru sorulabilir. */
export async function quotaProblem(user: { id: string; unitId: string }, now = new Date()): Promise<string | null> {
  const dayStart = new Date(`${todayIsoInTurkey(now)}T00:00:00+03:00`);
  const [perUser, perUnit, mine, unit] = await Promise.all([
    numberSetting(user.unitId, CHAT_SETTING_KEYS.perUser, 30),
    numberSetting(user.unitId, CHAT_SETTING_KEYS.perUnit, 500),
    prisma.chatQuestion.count({ where: { userId: user.id, createdAt: { gte: dayStart } } }),
    prisma.chatQuestion.count({ where: { unitId: user.unitId, createdAt: { gte: dayStart } } }),
  ]);
  if (mine >= perUser) return `Bugün en çok ${perUser} soru sorabilirsiniz; sınır doldu. Yarın yeniden deneyin ya da Bilgi Merkezi'ne bakın.`;
  if (unit >= perUnit) return "Chatbot bugünkü soru sınırına ulaştı. Yarın yeniden deneyin ya da Bilgi Merkezi'ne bakın.";
  return null;
}

/** GR-67: öğrencinin en son güncellenen stajı ve (düzeltme bekliyorsa) son denetimin yanlış maddeleri. */
export async function loadStatus(userId: string): Promise<{ internship: StatusInput; steps: { number: number; statuses: string[] }[] }> {
  const internship = await prisma.internship.findFirst({
    where: { studentId: userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, unitId: true, status: true, approvedAt: true, gradedAt: true },
  });
  if (!internship) return { internship: null, steps: [] };
  const [steps, check] = await Promise.all([
    prisma.infoStep.findMany({ where: { unitId: internship.unitId }, select: { number: true, statuses: true } }),
    internship.status === "NEEDS_FIX"
      ? prisma.checkResult.findFirst({
          where: { document: { internshipId: internship.id } },
          orderBy: { createdAt: "desc" },
          select: { items: { where: { passed: false }, orderBy: { item: "asc" }, select: { item: true, reason: true } } },
        })
      : null,
  ]);
  return {
    internship: { status: internship.status, approvedAt: internship.approvedAt, gradedAt: internship.gradedAt, wrongItems: check?.items ?? [] },
    steps,
  };
}
