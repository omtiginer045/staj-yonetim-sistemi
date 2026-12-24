"use client";
// 17 adımlık staj süreci (GR-02) ve giriş yapmış öğrencinin bulunduğu adım (GR-04). Solda adımlar, sağda seçilen
// adım. Adres #adim-N ise o adım açılır (ana sayfa ve chatbot kaynakları buraya bağlanır).
import { useEffect, useRef, useState } from "react";
import { stepNotice, stepPhases } from "@/lib/bilgi-merkezi";

type Step = { id: string; number: number; tag: string; title: string; description: string; actions: string[]; warnings: string[] };

function stepFromHash(steps: Step[]): number | null {
  const match = /^#adim-(\d+)$/.exec(window.location.hash);
  const number = match ? Number(match[1]) : null;
  return number !== null && steps.some((s) => s.number === number) ? number : null;
}

export function ProcessSteps({ steps, current, status, isStudent }: { steps: Step[]; current: number | "done" | null; status: string | null; isStudent: boolean }) {
  const mine = typeof current === "number" ? current : null;
  const [selected, setSelected] = useState(mine ?? steps[0]?.number ?? 1);
  const panel = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const open = () => {
      const number = stepFromHash(steps);
      if (number === null) return;
      setSelected(number);
      panel.current?.scrollIntoView({ block: "nearest" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [steps]);

  // Telefonda adımlar yana kayan bir şerittir: seçilen adım görünür tutulur (sayfa kaymaz).
  useEffect(() => {
    const box = strip.current;
    const button = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && button) box.scrollLeft = button.offsetLeft - box.offsetLeft - (box.clientWidth - button.clientWidth) / 2;
  }, [selected]);

  const index = steps.findIndex((s) => s.number === selected);
  const step = steps[index];
  if (!step) return null;
  const choose = (number: number) => {
    setSelected(number);
    window.history.replaceState(null, "", `#adim-${number}`);
  };

  return (
    <section aria-labelledby="surec-baslik">
      <h2 id="surec-baslik" className="text-2xl font-bold">Staj süreci</h2>
      {isStudent && <p className="mt-1 mb-4 font-medium text-ink-700" role="status">{stepNotice(current, status)}</p>}
      <div className="mt-4 grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
        <div ref={strip} className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:block lg:space-y-4 lg:overflow-visible">
          {stepPhases(steps).map((phase) => (
            <div key={phase.name} className="shrink-0">
              <h3 className="mb-1.5 text-sm font-bold lg:px-2.5 lg:text-base">{phase.name}</h3>
              <ol className="flex gap-1 lg:block">
                {phase.steps.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => choose(s.number)}
                      aria-current={s.number === selected ? "step" : undefined}
                      aria-label={`${s.number}. adım: ${s.title}`}
                      className="flex size-11 items-center justify-center gap-3 rounded-md bg-white text-left font-medium text-ink-800 aria-[current]:bg-brand-700 aria-[current]:text-white lg:h-9 lg:w-full lg:justify-start lg:bg-transparent lg:px-2.5 not-aria-[current]:hover:bg-white"
                    >
                      <b className="lg:w-5 lg:text-right">{s.number}</b>
                      <span className="hidden flex-1 lg:inline">{s.tag}</span>
                      {s.number === mine && <span className="hidden rounded bg-wait-200 px-1.5 text-sm font-bold text-wait-900 lg:inline">sen</span>}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        <article ref={panel} id={`adim-${step.number}`} aria-live="polite" className="scroll-mt-4 self-start overflow-hidden rounded-2xl bg-white">
          <div className="flex items-start gap-4 bg-navy p-5 text-white sm:gap-7 sm:p-8">
            <span aria-hidden className="text-5xl leading-none font-extrabold text-wait-200 [font-stretch:120%] sm:text-7xl">{step.number}</span>
            <div>
              {step.number === mine && <p className="mb-2 w-fit rounded-md bg-wait-200 px-2 py-0.5 text-sm font-bold text-wait-950">Buradasın</p>}
              <h3 className="text-xl leading-tight font-bold [font-stretch:118%] sm:text-2xl">{step.title}</h3>
              <p className="mt-2 max-w-prose text-navy-text">{step.description}</p>
            </div>
          </div>
          <div className={`grid gap-6 p-5 sm:p-8 ${step.warnings.length ? "xl:grid-cols-[1.4fr_1fr]" : ""}`}>
            {step.actions.length > 0 && (
              <div>
                <h4 className="mb-2 text-lg font-bold">Yapılacaklar</h4>
                <ul className="divide-y divide-ink-100">
                  {step.actions.map((a) => (
                    <li key={a} className="py-2.5">{a}</li>
                  ))}
                </ul>
              </div>
            )}
            {step.warnings.length > 0 && (
              <div className="self-start rounded-lg bg-wait-200 p-5 text-wait-950">
                <h4 className="mb-1 text-lg font-bold">Dikkat</h4>
                <ul className="space-y-2">
                  {step.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="flex justify-between gap-3 border-t border-ink-100 px-3 py-2 font-semibold text-brand-800 sm:px-6">
            <button type="button" disabled={index === 0} onClick={() => choose(steps[index - 1].number)} className="min-h-11 rounded-lg px-3 hover:bg-brand-50 disabled:invisible">Önceki adım</button>
            <button type="button" disabled={index === steps.length - 1} onClick={() => choose(steps[index + 1].number)} className="min-h-11 rounded-lg px-3 hover:bg-brand-50 disabled:invisible">Sonraki adım</button>
          </div>
        </article>
      </div>
    </section>
  );
}
