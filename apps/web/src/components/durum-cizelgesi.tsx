// Durum çizelgesi (14. adım): başvurunun bütün yolu. Hesap src/lib/durum-cizelgesi.ts'te (saf, testli);
// burası yalnızca çizer. Öğrencinin başvuru sayfası ve komisyonun inceleme sayfası kullanır.
import type { InternshipStatus } from "@/generated/prisma/enums";
import { statusChart, type ChartInput, type ChartStage } from "@/lib/durum-cizelgesi";

export type InternshipForChart = {
  status: InternshipStatus;
  abroad: boolean;
  startDate: Date | null;
  endDate: Date | null;
  approvedAt: Date | null;
  gradedAt: Date | null;
  statusHistory: ChartInput["history"];
};

const isoDay = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : null);

export function chartInput(internship: InternshipForChart): ChartInput {
  return {
    status: internship.status,
    abroad: internship.abroad,
    startDate: isoDay(internship.startDate),
    endDate: isoDay(internship.endDate),
    approvedAt: internship.approvedAt,
    gradedAt: internship.gradedAt,
    history: internship.statusHistory,
  };
}

const STATE_TEXT: Record<ChartStage["state"], string> = {
  done: "tamamlandı",
  current: "şu an",
  fix: "düzeltme bekleniyor",
  upcoming: "sırada",
};

function Marker({ state }: { state: ChartStage["state"] }) {
  const base = "absolute -left-[1.85rem] top-0.5 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold";
  if (state === "done") return <span aria-hidden className={`${base} bg-brand-700 text-white`}>✓</span>;
  if (state === "current") return <span aria-hidden className={`${base} border-2 border-brand-700 bg-white`}><span className="h-2.5 w-2.5 rounded-full bg-brand-700" /></span>;
  if (state === "fix") return <span aria-hidden className={`${base} bg-fix-700 text-white`}>!</span>;
  return <span aria-hidden className={`${base} border-2 border-ink-300 bg-white`} />;
}

function dayText(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function StatusChart({ internship }: { internship: InternshipForChart }) {
  const stages = statusChart(chartInput(internship));
  return (
    <ol className="relative ml-2.5 space-y-3 border-l-2 border-ink-200 pl-6">
      {stages.map((s) => {
        const active = s.state === "current" || s.state === "fix";
        const nameColor = s.state === "upcoming" ? "text-ink-500" : s.state === "fix" ? "text-fix-900" : "text-ink-900";
        return (
          <li key={s.key} className="relative" aria-current={active ? "step" : undefined}>
            <Marker state={s.state} />
            <p className="text-sm">
              <span className={`${active ? "font-semibold" : "font-medium"} ${nameColor}`}>{s.name}</span>
              <span className="sr-only"> ({STATE_TEXT[s.state]})</span>
              {s.state === "current" && <span aria-hidden className="ml-2 rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-900">şu an</span>}
              {s.date && (
                <span className="ml-2 text-xs text-ink-500">
                  {s.estimated ? "tahmini " : ""}
                  <time dateTime={s.date}>{dayText(s.date)}</time>
                </span>
              )}
            </p>
            {s.note && <p className={`mt-0.5 text-sm ${s.state === "fix" ? "text-fix-800" : "text-ink-700"}`}>{s.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}
