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
      className={`inline-flex min-h-9 items-center rounded-full border px-3 text-sm font-medium ${active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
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
          <span className="w-20 text-sm text-slate-600">Staj türü</span>
          {kindChips.map(([label, kind]) => (
            <Chip key={label} label={label} active={filter.kind === kind} to={href({ ...filter, kind })} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-sm text-slate-600">Ücret</span>
          {paidChips.map(([label, paid]) => (
            <Chip key={label} label={label} active={filter.paid === paid} to={href({ ...filter, paid })} />
          ))}
        </div>
      </div>
      <ul className="mt-5 divide-y divide-slate-100">
        {list.map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">
                <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{doc.shortName}</span>
                {doc.title}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Form kodu: {doc.formCode ?? "—"} · Sürüm: {doc.version ?? "—"}
                {doc.paidOnly && " · Yalnızca ücretli stajda"}
              </p>
            </div>
            <a
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-teal-800 hover:bg-teal-50"
            >
              İndir ↗
            </a>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="mt-4 text-slate-600">Bu seçim için evrak yok.</p>}
    </Card>
  );
}
