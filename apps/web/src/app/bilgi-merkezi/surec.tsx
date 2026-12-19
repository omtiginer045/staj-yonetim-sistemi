// 17 adımlık staj süreci (GR-02) ve giriş yapmış öğrencinin bulunduğu adım (GR-04).
import { Card } from "@/components/ui";
import { stepNotice } from "@/lib/bilgi-merkezi";

type Step = { id: string; number: number; tag: string; title: string; description: string; actions: string[]; warnings: string[] };

export function ProcessSteps({ steps, current, status, isStudent }: { steps: Step[]; current: number | "done" | null; status: string | null; isStudent: boolean }) {
  return (
    <Card title="Staj süreci">
      {isStudent && (
        <p className="mb-4 rounded-lg bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900" role="status">
          {stepNotice(current, status)}
        </p>
      )}
      <ol className="space-y-4">
        {steps.map((step) => {
          const active = step.number === current;
          return (
            <li
              key={step.id}
              id={`adim-${step.number}`}
              aria-current={active ? "step" : undefined}
              className={`rounded-xl border p-4 sm:p-5 ${active ? "border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/30" : "border-slate-200"}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${active ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700"}`}>
                  {step.number}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600">{step.tag}</span>
                {active && <span className="rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">Buradasınız</span>}
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-900 sm:text-lg">{step.title}</h3>
              <p className="mt-1 text-slate-700">{step.description}</p>
              {step.actions.length > 0 && (
                <div className="mt-3">
                  <p className="text-sm font-semibold text-slate-800">Yapılacaklar</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {step.actions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
              {step.warnings.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <p className="font-semibold">Dikkat</p>
                  <ul className="mt-1 space-y-1">
                    {step.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
