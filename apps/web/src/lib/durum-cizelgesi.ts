// Durum çizelgesi (14. adım; GR-71'in devamı): başvurunun bütün yolu. Tamamlanan aşamalar tarihli, şu anki aşama
// "sıradaki iş" ipucuyla, gelecek aşamalar kurallarla hesaplanabiliyorsa tahmini tarihli. Saf, birim testli.
import type { InternshipStatus } from "../generated/prisma/enums.ts";
import { STATUS_HINTS, STATUS_NAMES } from "./durumlar.ts";
import { todayIsoInTurkey } from "./tarih.ts";
import { SGK_REMINDER_DAYS } from "./takip.ts";

export type ChartInput = {
  status: InternshipStatus;
  abroad: boolean;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD
  approvedAt: Date | null;
  gradedAt: Date | null;
  /** Eskiden yeniye. */
  history: { fromStatus: InternshipStatus | null; toStatus: InternshipStatus; createdAt: Date }[];
};

export type ChartStage = {
  key: InternshipStatus | "GRADED";
  name: string;
  state: "done" | "current" | "upcoming" | "fix";
  date: string | null; // YYYY-MM-DD (Türkiye günü)
  estimated: boolean;
  note: string | null;
};

const PATH: (InternshipStatus | "GRADED")[] = [
  "DRAFT", "AI_CHECK", "COMMISSION_REVIEW", "SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP",
  "LOGBOOK_PENDING", "LOGBOOK_REVIEW", "RECORD_PENDING", "APPROVED", "TRANSFERRED", "GRADED",
];

export const GRADED_NAME = "Not girildi";
const FIX_NOTE = "Düzeltme bekleniyor";
const PAGE_REJECT_NOTE = "Komisyon bazı sayfaları reddetti; defterin tamamını yeniden yükleyin.";

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function dayText(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** Günlük cronun kurallarıyla (takip.ts) hesaplanabilen tahmini tarihler; diğer aşamalar için null. */
function estimate(key: ChartStage["key"], input: ChartInput): string | null {
  if (key === "SGK_CHECK" && input.startDate) return addDays(input.startDate, -SGK_REMINDER_DAYS);
  if (key === "IN_INTERNSHIP") return input.startDate;
  if (key === "LOGBOOK_PENDING" && input.endDate) return addDays(input.endDate, 1);
  return null;
}

export function statusChart(input: ChartInput): ChartStage[] {
  const path = PATH.filter((key) => !(input.abroad && key === "SGK_CHECK"));
  const last = input.history.at(-1);
  const lastEntry = (key: ChartStage["key"]) => {
    const entry = [...input.history].reverse().find((h) => h.toStatus === key);
    return entry ? todayIsoInTurkey(entry.createdAt) : null;
  };

  // Yoldaki konum. NEEDS_FIX yolda yoktur: başvurunun döndüğü aşama "fix" olur. GRADE_PENDING, TRANSFERRED gibidir.
  let status: ChartStage["key"] = input.status === "GRADE_PENDING" ? "TRANSFERRED" : input.status;
  let fix = false;
  if (status === "NEEDS_FIX") {
    status = last?.toStatus === "NEEDS_FIX" && last.fromStatus === "COMMISSION_REVIEW" ? "COMMISSION_REVIEW" : "AI_CHECK";
    fix = true;
  }
  if (status === "TRANSFERRED" && input.gradedAt) status = "GRADED";
  const graded = status === "GRADED";
  const index = path.indexOf(status);

  return path.map((key, i): ChartStage => {
    const name = key === "GRADED" ? GRADED_NAME : STATUS_NAMES[key];
    if (i < index || (graded && i === index)) {
      const date = key === "GRADED" && input.gradedAt ? todayIsoInTurkey(input.gradedAt) : lastEntry(key);
      return { key, name, state: "done", date, estimated: false, note: null };
    }
    if (i === index) {
      if (fix) return { key, name, state: "fix", date: lastEntry(key), estimated: false, note: FIX_NOTE };
      let note: string | null = STATUS_HINTS[key] ?? null;
      if (key === "COMMISSION_REVIEW" && input.approvedAt) {
        note = `Komisyon onayladı (${dayText(todayIsoInTurkey(input.approvedAt))}); staj bürosuna gönderilmesi bekleniyor.`;
      }
      if (key === "LOGBOOK_PENDING" && last?.fromStatus === "LOGBOOK_REVIEW" && last.toStatus === "LOGBOOK_PENDING") note = PAGE_REJECT_NOTE;
      return { key, name, state: "current", date: lastEntry(key), estimated: false, note };
    }
    const date = estimate(key, input);
    return { key, name, state: "upcoming", date, estimated: date !== null, note: null };
  });
}
