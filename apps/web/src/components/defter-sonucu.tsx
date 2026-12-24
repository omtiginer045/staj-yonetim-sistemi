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
  dogru: "border-ok-200 bg-ok-50 text-ok-900",
  yanlis: "border-fix-200 bg-fix-50 text-fix-900",
  bilinmiyor: "border-wait-200 bg-wait-50 text-wait-900",
} as const;
const MARK = { dogru: "✓", yanlis: "✗", bilinmiyor: "?" } as const;

function yesNo(value: boolean | null) {
  if (value === null) return <span className="text-ink-400">—</span>;
  return value ? <span className="text-ok-700">var</span> : <span className="font-semibold text-fix-700">yok</span>;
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
        <h3 className="mb-1 text-sm font-semibold text-ink-900">Özet (GR-41)</h3>
        <p className="text-sm text-ink-700">{check.summary.genel}</p>
        {check.summary.teknolojiler.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-1 text-xs">
            {check.summary.teknolojiler.map((t) => (
              <span key={t} className="rounded bg-ink-100 px-2 py-0.5 text-ink-700">{t}</span>
            ))}
          </p>
        )}
      </div>

      <details className="text-sm" open={problems.length > 0}>
        <summary className="cursor-pointer font-semibold text-ink-900">Sayfa sayfa ({check.pageCount} sayfa)</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-ink-200 text-ink-500">
              <tr>
                <th className="py-1 pr-2 font-medium">Sayfa</th>
                <th className="py-1 pr-2 font-medium">Tarih</th>
                <th className="py-1 pr-2 font-medium">İçerik</th>
                <th className="py-1 pr-2 font-medium">İmza</th>
                <th className="py-1 font-medium">Kaşe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {check.pages.map((p) => (
                <tr key={p.sayfa} className={flagged.has(p.sayfa) ? "bg-fix-50/60" : ""}>
                  <td className="py-1 pr-2 tabular-nums">{p.sayfa}</td>
                  <td className="py-1 pr-2 tabular-nums">{p.tarih ?? "—"}</td>
                  <td className="py-1 pr-2 text-ink-700">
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
      <p className="text-xs text-ink-500">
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
