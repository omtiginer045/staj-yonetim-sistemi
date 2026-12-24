"use client";
// Kontrol maddelerinin formu (GR-82): hepsi tek formda, yayımlayınca yeni kural seti sürümü.
import { maddeleriYayimla } from "@/app/eylemler/kurallar";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";
import { LOCKED_ITEM, type RuleItem } from "@/lib/kural-seti";

const DECISION = { RULE: "Yapay zekâ okur, kod karar verir", MODEL: "Yapay zekâ karar verir", MODEL_PDF: "Yapay zekâ ve PDF incelemesi" } as const;

export function ItemsForm({ version, items }: { version: string; items: RuleItem[] }) {
  const [state, action, key] = useFormAction(maddeleriYayimla);
  const v = state.ok ? undefined : state.values;
  return (
    <form key={`${version}-${key}`} action={action} className="space-y-6">
      <input type="hidden" name="version" value={version} />
      <ul className="divide-y divide-ink-100">
        {items.map((item) => {
          const locked = item.number === LOCKED_ITEM;
          const checked = v ? v[`active-${item.number}`] === "on" : item.isActive;
          return (
            <li key={item.number} className="grid items-start gap-x-4 gap-y-1 py-4 sm:grid-cols-[7.5rem_1fr]">
              <label className="flex min-h-11 w-fit items-center gap-3 font-semibold">
                <input type="checkbox" name={`active-${item.number}`} defaultChecked={locked || checked} disabled={locked} className="size-5 accent-brand-700" />
                Madde {item.number}
              </label>
              {locked && <input type="hidden" name={`active-${item.number}`} value="on" />}
              <div className="space-y-1">
                <input
                  name={`title-${item.number}`}
                  aria-label={`Madde ${item.number} başlığı`}
                  required
                  maxLength={120}
                  defaultValue={v?.[`title-${item.number}`] ?? item.title}
                  className="block w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-base text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30"
                />
                <p className="text-sm text-ink-600">{DECISION[item.decisionType]}{locked && ", kapatılamaz"}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <SubmitButton>Değişiklikleri yayımla</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
