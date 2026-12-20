// Günlük geçişlerin uygulanması (takip.ts'deki kurallar): günlük cron ve öğrencinin SGK işareti kullanır.
// Her geçiş changeStatus'la yapılır: status_history'ye yazılır ve bildirim olayı üretir.
import type { InternshipStatus } from "../generated/prisma/enums.ts";
import { prisma } from "./db.ts";
import { changeStatus } from "./staj-durumu.ts";
import { dailySteps, TRACKED_STATUSES } from "./takip.ts";

type Tracked = { id: string; status: InternshipStatus; abroad: boolean; startDate: Date | null; endDate: Date | null; sgkConfirmedAt: Date | null };

export async function applyDailySteps(internship: Tracked, todayIso: string, actorId: string | null): Promise<number> {
  const steps = dailySteps(
    {
      status: internship.status, abroad: internship.abroad, sgkConfirmed: Boolean(internship.sgkConfirmedAt),
      startDate: internship.startDate?.toISOString().slice(0, 10) ?? null, endDate: internship.endDate?.toISOString().slice(0, 10) ?? null,
    },
    todayIso,
  );
  if (!steps.length) return 0;
  return prisma.$transaction(async (tx) => {
    let done = 0;
    for (const step of steps) {
      if (!(await changeStatus(tx, internship.id, [step.from], step.to, actorId, step.note))) break;
      done++;
    }
    return done;
  });
}

/** Günlük cron: SGK kontrolü, staj başlangıcı ve bitişi geçişleri (bütün birimler, demo dahil). */
export async function runDailyTransitions(todayIso: string): Promise<{ checked: number; moved: number }> {
  const candidates = await prisma.internship.findMany({
    where: { status: { in: TRACKED_STATUSES }, startDate: { not: null } },
    select: { id: true, status: true, abroad: true, startDate: true, endDate: true, sgkConfirmedAt: true },
  });
  let moved = 0;
  for (const internship of candidates) {
    try {
      moved += await applyDailySteps(internship, todayIso, null);
    } catch (error) {
      console.error(`[cron] staj ${internship.id} ilerletilemedi:`, error instanceof Error ? error.message : error);
    }
  }
  return { checked: candidates.length, moved };
}
