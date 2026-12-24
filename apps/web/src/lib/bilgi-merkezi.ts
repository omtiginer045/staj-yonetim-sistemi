// Staj Bilgi Merkezi'nin saf yardımcıları (veritabanına dokunmaz; birim testli).
import { STATUS_NAMES } from "./durumlar.ts";

/** Bu durumlarda staj süreci tamamlanmıştır; hiçbir adım işaretlenmez (GR-04). */
const DONE_STATUSES = new Set(["APPROVED", "TRANSFERRED", "GRADE_PENDING"]);

/** Öğrencinin stajının durumundan süreçteki adımı bulur. Eşleme her adımın kaydındadır (komisyon değiştirebilir). */
export function stepForStatus(steps: { number: number; statuses: readonly string[] }[], status: string | null): number | "done" | null {
  if (!status) return null;
  if (DONE_STATUSES.has(status)) return "done";
  return steps.find((step) => step.statuses.includes(status))?.number ?? null;
}

/** Öğrenciye süreç kartının üstünde gösterilen ileti. Stajı olup durumu hiçbir adıma bağlı olmayan öğrenciye
 * "başvurunuz yok" denmez (komisyon bir durumu bir adımdan ötekine taşırken arada böyle kalabilir). */
export function stepNotice(current: number | "done" | null, status: string | null): string {
  if (current === "done") return "Staj sürecin tamamlandı.";
  if (typeof current === "number") return `Şu an ${current}. adımdasın.`;
  if (status) return `Başvurunun durumu: ${STATUS_NAMES[status] ?? status}.`;
  return "Henüz bir staj başvurun yok; süreç 1. adımdan başlar.";
}

export type DocumentFilter = { kind: "SUMMER" | "TERM" | null; paid: boolean | null };

/** Evrak filtresi adres parametrelerinden (?tur=yaz|donem&ucret=evet|hayir); geçersiz değerler yok sayılır. */
export function parseDocumentFilter(params: { tur?: string; ucret?: string }): DocumentFilter {
  const kinds: Record<string, DocumentFilter["kind"]> = { yaz: "SUMMER", donem: "TERM" };
  const paid: Record<string, boolean> = { evet: true, hayir: false };
  return { kind: kinds[params.tur ?? ""] ?? null, paid: paid[params.ucret ?? ""] ?? null };
}

export function filterDocuments<T extends { kinds: readonly string[]; paidOnly: boolean }>(docs: T[], filter: DocumentFilter): T[] {
  return docs.filter((doc) => (filter.kind === null || doc.kinds.includes(filter.kind)) && !(filter.paid === false && doc.paidOnly));
}

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/** "MM-DD" biçimindeki ayarı Türkçe yazar: 06-01 → "1 Haziran". */
export function monthDayText(value: string): string {
  const [month, day] = value.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

export function periodText(setting: { start: string; end: string }): string {
  return `${monthDayText(setting.start)} – ${monthDayText(setting.end)}`;
}

/** Sürecin bölümleri: son adım numarasına göre. Sonradan eklenen adımlar son bölüme girer. */
const PHASES: [name: string, lastStep: number][] = [["Hazırlık", 7], ["Başvuru", 10], ["Staj", 16], ["Teslim", Infinity]];

export function stepPhases<T extends { number: number }>(steps: T[]): { name: string; steps: T[] }[] {
  return PHASES.map(([name, last], i) => {
    const previous = i ? PHASES[i - 1][1] : 0;
    return { name, steps: steps.filter((s) => s.number > previous && s.number <= last) };
  }).filter((phase) => phase.steps.length > 0);
}
