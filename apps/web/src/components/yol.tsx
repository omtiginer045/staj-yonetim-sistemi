// Stajın yolu: durum çizelgesinin (lib/durum-cizelgesi.ts) yatay özeti. Dar ekranda yalnızca şerit ve bulunulan aşama.
import { statusChart, type ChartStage } from "@/lib/durum-cizelgesi";
import { chartInput, type InternshipForChart } from "./durum-cizelgesi";

const SHORT: Partial<Record<ChartStage["key"], string>> = {
  AI_CHECK: "Yapay zekâ kontrolü", SENT_TO_OFFICE: "Staj bürosu", SGK_CHECK: "SGK", IN_INTERNSHIP: "Staj", LOGBOOK_PENDING: "Defter",
  LOGBOOK_REVIEW: "Defter kontrolü", RECORD_PENDING: "Sicil fişi", APPROVED: "Staj onayı", TRANSFERRED: "Danışman", GRADED: "Not",
};
const BAR = { done: "bg-brand-700", current: "bg-wait-400", fix: "bg-fix-500", upcoming: "bg-white ring-[1.5px] ring-ink-200 ring-inset" };
const TEXT = { done: "text-ink-900", current: "font-bold text-ink-900", fix: "font-bold text-fix-700", upcoming: "text-ink-500" };
const STATE = { done: "tamamlandı", current: "şu an", fix: "düzeltme bekleniyor", upcoming: "sırada" };

export function StatusTrack({ internship }: { internship: InternshipForChart }) {
  const stages = statusChart(chartInput(internship));
  const index = stages.findIndex((s) => s.state === "current" || s.state === "fix");
  const active = stages[index];
  return (
    <div>
      <ol aria-label="Stajın aşamaları" className="flex gap-1">
        {stages.map((s) => {
          const isActive = s === active;
          return (
            <li key={s.key} aria-current={isActive ? "step" : undefined} className={`min-w-0 flex-1 ${isActive ? "xl:flex-[1.7]" : ""}`}>
              <span aria-hidden className={`block h-3 rounded-sm ${BAR[s.state]}`} />
              <span className={`mt-2 hidden text-[0.82rem] leading-tight font-medium xl:block ${TEXT[s.state]}`}>
                {SHORT[s.key] ?? s.name}
                <span className="sr-only">, {STATE[s.state]}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {active && (
        <p className="mt-2.5 text-sm font-semibold xl:hidden">
          {index + 1}. aşama: {active.name}
        </p>
      )}
    </div>
  );
}
