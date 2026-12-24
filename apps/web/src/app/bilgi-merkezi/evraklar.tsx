// Evraklar (GR-05): staj türüne ve ücrete göre filtre. Filtre adres parametresiyle çalışır (JavaScript gerekmez).
import Link from "next/link";
import { Card } from "@/components/ui";
import { filterDocuments, type DocumentFilter } from "@/lib/bilgi-merkezi";

type Doc = { id: string; shortName: string; title: string; formCode: string | null; version: string | null; url: string; kinds: string[]; paidOnly: boolean };

const KIND_PARAM = { SUMMER: "yaz", TERM: "donem" } as const;

function href(filter: DocumentFilter): string {
  const params = new URLSearchParams();
  if (filter.kind) params.set("tur", KIND_PARAM[filter.kind]);
  if (filter.paid !== null) params.set("ucret", filter.paid ? "evet" : "hayir");
  const query = params.toString();
  return `/bilgi-merkezi${query ? `?${query}` : ""}#evraklar`;
}

function Chip({ label, active, to }: { label: string; active: boolean; to: string }) {
  return (
    <Link
      href={to}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-10 items-center rounded-lg px-3.5 text-[0.95rem] font-semibold ${active ? "bg-brand-700 text-white" : "bg-ink-50 text-ink-700 hover:bg-ink-100"}`}
    >
      {label}
    </Link>
  );
}

export function Documents({ documents, filter }: { documents: Doc[]; filter: DocumentFilter }) {
  const list = filterDocuments(documents, filter);
  const kindChips: [string, DocumentFilter["kind"]][] = [["Tümü", null], ["Yaz stajı", "SUMMER"], ["Dönem içi", "TERM"]];
  const paidChips: [string, boolean | null][] = [["Tümü", null], ["Ücretsiz", false], ["Ücretli", true]];
  return (
    <Card title="Evraklar">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-sm text-ink-600">Staj türü</span>
          {kindChips.map(([label, kind]) => (
            <Chip key={label} label={label} active={filter.kind === kind} to={href({ ...filter, kind })} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-sm text-ink-600">Ücret</span>
          {paidChips.map(([label, paid]) => (
            <Chip key={label} label={label} active={filter.paid === paid} to={href({ ...filter, paid })} />
          ))}
        </div>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((doc) => (
          <li key={doc.id} className="flex flex-col justify-between gap-4 rounded-[0.35rem_1.6rem_0.35rem_0.35rem] bg-ink-50 p-5">
            <div className="min-w-0">
              <h3 className="text-xl font-bold [font-stretch:118%]">{doc.shortName}</h3>
              <p className="mt-1 font-medium">{doc.title}</p>
              <p className="mt-1 text-sm text-ink-600">
                {[doc.formCode, doc.version, doc.paidOnly && "yalnızca ücretli stajda"].filter(Boolean).join(", ")}
              </p>
            </div>
            <a
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-fit items-center rounded-lg bg-white px-4 font-semibold text-brand-800 ring-[1.5px] ring-brand-700 ring-inset hover:bg-brand-50"
            >
              İndir<span className="sr-only">: {doc.title}</span>
            </a>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="mt-4 text-ink-600">Bu seçim için evrak yok.</p>}
    </Card>
  );
}
