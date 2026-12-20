// Defterin yapay zekâ özeti ve kontrolleri (GR-41, GR-42). Öğrenci ve komisyon aynı görünümü kullanır.
// Sonuç uyarıdır: kararı komisyon verir (GR-43).
import type { LogbookCheckItem, LogbookPageRow, LogbookSummary } from "@/lib/defter-denetimi";
import { formatDateTime } from "@/lib/tarih";

export type LogbookCheckView = {
  createdAt: Date;
  provider: string;
  model: string;
  pageCount: number;
  summary: LogbookSummary;
  pages: LogbookPageRow[];
  checks: LogbookCheckItem[];
};

const TONE = {
  dogru: "border-emerald-200 bg-emerald-50 text-emerald-900",
  yanlis: "border-red-200 bg-red-50 text-red-900",
  bilinmiyor: "border-amber-200 bg-amber-50 text-amber-900",
} as const;
const MARK = { dogru: "✓", yanlis: "✗", bilinmiyor: "?" } as const;

function yesNo(value: boolean | null) {
  if (value === null) return <span className="text-slate-400">—</span>;
  return value ? <span className="text-emerald-700">var</span> : <span className="font-semibold text-red-700">yok</span>;
}

export function LogbookResult({ check, highlight = [] }: { check: LogbookCheckView; highlight?: number[] }) {
  const problems = check.checks.filter((c) => c.sonuc !== "dogru");
  const flagged = new Set([...highlight, ...problems.flatMap((c) => c.sayfalar)]);
  const dayText = new Map(check.summary.gunler.map((g) => [g.sayfa, g.ozet]));
  return (
    <div className="space-y-5">
      <ul className="space-y-2">
        {check.checks.map((c) => (
          <li key={c.kod} className={`rounded-lg border px-4 py-2 text-sm ${TONE[c.sonuc]}`}>
            <span className="mr-2 font-bold" aria-hidden>{MARK[c.sonuc]}</span>
            <span className="font-semibold">{c.baslik}:</span> {c.gerekce}
          </li>
        ))}
      </ul>

      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Özet (GR-41)</h3>
        <p className="text-sm text-slate-700">{check.summary.genel}</p>
        {check.summary.teknolojiler.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-1 text-xs">
            {check.summary.teknolojiler.map((t) => (
              <span key={t} className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">{t}</span>
            ))}
          </p>
        )}
      </div>

      <details className="text-sm" open={problems.length > 0}>
        <summary className="cursor-pointer font-semibold text-slate-900">Sayfa sayfa ({check.pageCount} sayfa)</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-1 pr-2 font-medium">Sayfa</th>
                <th className="py-1 pr-2 font-medium">Tarih</th>
                <th className="py-1 pr-2 font-medium">İçerik</th>
                <th className="py-1 pr-2 font-medium">İmza</th>
                <th className="py-1 font-medium">Kaşe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {check.pages.map((p) => (
                <tr key={p.sayfa} className={flagged.has(p.sayfa) ? "bg-red-50/60" : ""}>
                  <td className="py-1 pr-2 tabular-nums">{p.sayfa}</td>
                  <td className="py-1 pr-2 tabular-nums">{p.tarih ?? "—"}</td>
                  <td className="py-1 pr-2 text-slate-700">
                    {p.tur === "gunluk" ? (dayText.get(p.sayfa) ?? "—") : p.tur === "kapak" ? "Kapak" : p.tur === "son_sayfa" ? "Son sayfa (video, karekod)" : "Diğer"}
                  </td>
                  <td className="py-1 pr-2">{p.tur === "gunluk" ? yesNo(p.imza) : ""}</td>
                  <td className="py-1">{p.tur === "gunluk" ? yesNo(p.kase) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="text-xs text-slate-500">
        {formatDateTime(check.createdAt)} · {check.provider} / {check.model} · Yapay zekâ sonucu uyarıdır; kararı staj komisyonu verir.
      </p>
    </div>
  );
}

/** Prisma kaydından görünüm (Json alanları servis cevabındaki biçimdedir). */
export function toLogbookView(row: { createdAt: Date; provider: string; model: string; pageCount: number; summary: unknown; pages: unknown; checks: unknown }): LogbookCheckView {
  return {
    createdAt: row.createdAt,
    provider: row.provider,
    model: row.model,
    pageCount: row.pageCount,
    summary: row.summary as LogbookSummary,
    pages: row.pages as LogbookPageRow[],
    checks: row.checks as LogbookCheckItem[],
  };
}
