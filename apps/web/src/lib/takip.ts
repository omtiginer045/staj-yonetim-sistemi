// Staj başladıktan önceki günlük geçişler (GR-30, GR-31; rapor 11, karar 8). Saf: bugün ve staj bilgisi
// verilir, uygulanacak geçişler sırayla döner. Günlük cron (/api/cron/gunluk) ve öğrencinin SGK işareti kullanır.
import type { InternshipStatus } from "../generated/prisma/enums.ts";

/** SGK işe giriş kontrolü staj başlangıcından bu kadar gün önce başlar (Bilgi Merkezi 11. adım, GR-30). */
export const SGK_REMINDER_DAYS = 3;

export type TrackedInternship = {
  status: InternshipStatus;
  abroad: boolean;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD
  sgkConfirmed: boolean;
};

export type Step = { from: InternshipStatus; to: InternshipStatus; note: string };

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

/**
 * Bugün yapılacak geçişler (sırayla):
 * - SENT_TO_OFFICE, yurt içi: başlangıca 3 gün ya da daha az kaldıysa → SGK_CHECK (bildirim SGK hatırlatmasıdır).
 * - SENT_TO_OFFICE, yurt dışı: SGK adımı atlanır; başlangıç günü geldiyse → IN_INTERNSHIP.
 * - SGK_CHECK: başlangıç günü geldiyse ve öğrenci SGK girişini işaretlediyse → IN_INTERNSHIP.
 *   İşaretlemediyse SGK_CHECK'te kalır (komisyon listesinde uyarı).
 * - IN_INTERNSHIP: bitiş günü geçtiyse → LOGBOOK_PENDING (defter ve video bekleniyor; 12. adım).
 */
export function dailySteps(internship: TrackedInternship, todayIso: string): Step[] {
  if (!internship.startDate) return [];
  const left = daysBetween(todayIso, internship.startDate);
  const steps: Step[] = [];
  let status = internship.status;

  if (status === "SENT_TO_OFFICE") {
    if (internship.abroad) {
      if (left <= 0) {
        steps.push({ from: status, to: "IN_INTERNSHIP", note: "Yurt dışı staj: SGK adımı atlandı, staj başladı." });
        status = "IN_INTERNSHIP";
      }
    } else if (left <= SGK_REMINDER_DAYS) {
      steps.push({ from: status, to: "SGK_CHECK", note: `Staja ${Math.max(left, 0)} gün kaldı: SGK işe giriş kontrolü.` });
      status = "SGK_CHECK";
    }
  }
  if (status === "SGK_CHECK" && left <= 0 && internship.sgkConfirmed) {
    steps.push({ from: status, to: "IN_INTERNSHIP", note: "Staj başladı (öğrenci SGK girişini işaretledi)." });
    status = "IN_INTERNSHIP";
  }
  if (status === "IN_INTERNSHIP" && internship.endDate && daysBetween(todayIso, internship.endDate) < 0) {
    steps.push({ from: status, to: "LOGBOOK_PENDING", note: "Staj bitti: staj defteri ve video bekleniyor." });
  }
  return steps;
}

/** SGK ve OBS işaretleri hangi durumlarda yapılabilir (GR-31). */
export const SGK_MARK_STATUSES: InternshipStatus[] = ["SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP"];
/** Günlük cronun incelediği durumlar. */
export const TRACKED_STATUSES: InternshipStatus[] = ["SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP"];
