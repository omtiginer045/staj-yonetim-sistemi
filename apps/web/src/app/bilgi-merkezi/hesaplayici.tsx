"use client";
// Tarih hesaplayıcı (GR-08): yaz stajının bitiş tarihi. Takvim sunucudan gelir; hesap tarayıcıda anında yapılır.
import { useId, useState } from "react";
import { formatIso, planSummerInternship, type Calendar } from "@/lib/is-gunu";

export function DateCalculator({ calendar, defaultWorkdays }: { calendar: Calendar; defaultWorkdays: number }) {
  const id = useId();
  const [start, setStart] = useState("");
  const [workdays, setWorkdays] = useState(String(defaultWorkdays));
  const [saturdayWork, setSaturdayWork] = useState(false);
  const result = start ? planSummerInternship({ start, workdays: Number(workdays), saturdayWork }, calendar) : null;

  const input =
    "block w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-base text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30";
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-600">
        Yaz stajı için: pazar günleri ve resmî/dinî bayramlar sayılmaz; cumartesi yalnızca işyerinde cumartesi çalışılıyorsa sayılır.
        Dönem içi staj için tatil verisi henüz yıl boyunu kapsamıyor.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor={`${id}-start`} className="block text-sm font-medium text-ink-800">Başlangıç tarihi</label>
          <input id={`${id}-start`} type="date" value={start} onChange={(e) => setStart(e.target.value)} className={input} />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-days`} className="block text-sm font-medium text-ink-800">İş günü</label>
          <input id={`${id}-days`} type="number" min={1} max={60} inputMode="numeric" value={workdays} onChange={(e) => setWorkdays(e.target.value)} className={input} />
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-ink-800">
          <input type="checkbox" checked={saturdayWork} onChange={(e) => setSaturdayWork(e.target.checked)} className="size-5 accent-brand-700" />
          Cumartesi çalışılacak
        </label>
      </div>

      <div aria-live="polite">
        {result && !result.ok && <p className="rounded-lg bg-fix-100 px-4 py-3 text-fix-900">{result.error}</p>}
        {result?.ok && (
          <div className="space-y-3 rounded-lg bg-ok-200 p-5 text-ok-950">
            <p>
              <strong className="block text-2xl font-bold [font-stretch:118%]">{formatIso(result.end)}</strong>
              Stajın bu tarihte biter; tam {workdays} iş günü.
            </p>
            {result.warnings.length > 0 && (
              <ul className="space-y-1 rounded-lg bg-wait-200 px-3 py-2 text-sm text-wait-950">
                {result.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            {result.skipped.length > 0 && (
              <details className="text-sm">
                <summary className="cursor-pointer font-medium">Sayılmayan günler ({result.skipped.length})</summary>
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                  {result.skipped.map((s) => (
                    <li key={s.date}>
                      {formatIso(s.date)} · {s.reason}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
