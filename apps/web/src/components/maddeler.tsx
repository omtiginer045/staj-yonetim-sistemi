// Yapay zekâ denetiminin maddeleri: yanlışlar numara, konu ve açıklamayla; doğrular açılır listede. Öğrenci ve
// komisyon aynı görünümü kullanır; komisyonda maddenin altında öğrencinin itirazı da görünür.
import { splitReason } from "@/lib/gerekce";

type Item = { item: number; reason: string };

export function WrongItems({ items, objections }: { items: Item[]; objections?: Map<number, string> }) {
  return (
    <ul className="space-y-2.5">
      {items.map((i) => {
        const { title, text } = splitReason(i.item, i.reason);
        const objection = objections?.get(i.item);
        return (
          <li key={i.item} className="grid grid-cols-[2.6rem_1fr] gap-x-2 rounded-lg bg-white p-4 text-ink-900 sm:grid-cols-[3.4rem_1fr] sm:px-5">
            <span className="text-2xl leading-tight font-bold text-fix-600 [font-stretch:118%] sm:text-3xl" aria-label={`Madde ${i.item}`}>{i.item}</span>
            <div>
              <h3 className="text-lg font-bold">{title}</h3>
              <p>{text}</p>
              {objection && (
                <p className="mt-3 rounded-md bg-wait-200 px-3 py-2 text-wait-950">
                  <b className="block">Öğrencinin itirazı</b>
                  {objection}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function RightItems({ items }: { items: Item[] }) {
  if (!items.length) return null;
  return (
    <details>
      <summary className="cursor-pointer font-semibold">Doğru bulunan maddeler ({items.length})</summary>
      <ul className="mt-3 divide-y divide-ink-100 text-[0.95rem] text-ink-700">
        {items.map((i) => (
          <li key={i.item} className="py-2">{i.reason}</li>
        ))}
      </ul>
    </details>
  );
}
