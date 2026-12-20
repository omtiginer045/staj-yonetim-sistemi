// Tarih denetimi (GR-62, saf): modelin cevabındaki her tarih gönderilen kaynak parçalarında geçmeli. Model takvimde
// olmayan bir tarihi uydurursa cevap gösterilmez, soru "bilinmiyor" gibi komisyona gider.
import { fold } from "./metin.ts";

const MONTHS = ["ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik"];

export type FoundDates = { full: Set<string>; monthDay: Set<string> };

const pad = (n: number) => String(n).padStart(2, "0");

function valid(year: number, month: number, day: number): boolean {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

/** Metindeki tarihler: tam tarihler "YYYY-MM-DD", yılsız olanlar (ör. "1 Haziran") "MM-DD". Takvimde olmayan gün alınmaz. */
export function findDates(text: string): FoundDates {
  const found: FoundDates = { full: new Set(), monthDay: new Set() };
  const t = fold(text);
  const add = (year: number | null, month: number, day: number) => {
    if (!valid(year ?? 2024, month, day)) return; // yılsız 29 Şubat geçerli sayılsın diye artık yıl
    if (year === null) found.monthDay.add(`${pad(month)}-${pad(day)}`);
    else found.full.add(`${year}-${pad(month)}-${pad(day)}`);
  };
  for (const m of t.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(Number(m[1]), Number(m[2]), Number(m[3]));
  for (const m of t.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/g)) add(Number(m[3]), Number(m[2]), Number(m[1]));
  const names = MONTHS.join("|");
  for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2})\\s+(${names})[a-z']*(?:\\s+(\\d{4})\\b)?`, "g"))) {
    add(m[3] ? Number(m[3]) : null, MONTHS.indexOf(m[2]) + 1, Number(m[1]));
  }
  return found;
}

/** Cevapta geçip kaynaklarda geçmeyen tarihler ("GG.AA.YYYY" ya da "GG.AA"). Boşsa cevap tarih bakımından temiz. */
export function unsupportedDates(answer: string, sourceTexts: string[]): string[] {
  const inAnswer = findDates(answer);
  const known = findDates(sourceTexts.join("\n"));
  const knownMonthDays = new Set([...known.monthDay, ...[...known.full].map((d) => d.slice(5))]);
  const out: string[] = [];
  for (const d of inAnswer.full) {
    // Kaynakta yılsız yazan yıllık bir kural (ör. başvuru dönemi "1 Haziran") yıl eklenerek de söylenebilir.
    if (!known.full.has(d) && !known.monthDay.has(d.slice(5))) out.push(`${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`);
  }
  for (const md of inAnswer.monthDay) {
    if (!knownMonthDays.has(md)) out.push(`${md.slice(3)}.${md.slice(0, 2)}`);
  }
  return out;
}
