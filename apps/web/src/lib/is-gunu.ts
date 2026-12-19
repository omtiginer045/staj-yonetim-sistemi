// İş günü hesabı (madde 26 ve Bilgi Merkezi'ndeki tarih hesaplayıcı, GR-08). Saf fonksiyonlar; tarayıcıda da çalışır.
// Denetim servisindeki denetim/takvim/is_gunu.py ile aynı kurallar: pazar ve bayramlar iş günü değildir,
// cumartesi yalnızca cumartesi çalışılıyorsa sayılır. Takvim kodda sabit yazılmaz; veritabanından (takvim.ts)
// ya da data/akademik_takvim.json'dan gelir. Tarihler "YYYY-MM-DD" dizgisidir ve UTC ile hesaplanır.

export type Calendar = {
  years: { name: string; springMakeupEnd: string; nextFallStart: string | null }[];
  holidays: { name: string; start: string; end: string }[];
};

type CalendarJson = {
  academic_years: { name: string; spring_makeup_exams: { end: string }; next_fall_start: string | null }[];
  holidays: { name: string; start: string; end: string }[];
};

/** data/akademik_takvim.json biçiminden (Python'daki calendar_from_dict ile aynı dönüşüm). */
export function calendarFromJson(data: CalendarJson): Calendar {
  return {
    years: data.academic_years.map((y) => ({ name: y.name, springMakeupEnd: y.spring_makeup_exams.end, nextFallStart: y.next_fall_start })),
    holidays: data.holidays.map((h) => ({ name: h.name, start: h.start, end: h.end })),
  };
}

const DAY_MS = 86_400_000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Geçerli bir "YYYY-MM-DD" ise UTC zaman damgası, değilse null (ör. 2026-02-30). */
function parse(day: string): number | null {
  const match = ISO.exec(day);
  if (!match) return null;
  const time = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(time).toISOString().slice(0, 10) === day ? time : null;
}

function toIso(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

function shift(day: string, days: number): string {
  return toIso(parse(day)! + days * DAY_MS);
}

export function formatIso(day: string): string {
  const [y, m, d] = day.split("-");
  return `${d}.${m}.${y}`;
}

export function holidayName(day: string, cal: Calendar): string | null {
  return cal.holidays.find((h) => h.start <= day && day <= h.end)?.name ?? null;
}

const weekday = (day: string) => new Date(parse(day)!).getUTCDay(); // 0 pazar, 6 cumartesi

export function isWorkday(day: string, cal: Calendar, saturdayWork: boolean): boolean {
  const wd = weekday(day);
  if (wd === 0 || holidayName(day, cal)) return false;
  return wd !== 6 || saturdayWork;
}

/** Başlama ve bitiş günleri dahil, aradaki iş günü sayısı. */
export function countWorkdays(start: string, end: string, cal: Calendar, saturdayWork: boolean): number {
  let count = 0;
  for (let day = start; day <= end; day = shift(day, 1)) if (isWorkday(day, cal, saturdayWork)) count++;
  return count;
}

/** Başlama günü dahil `count` iş gününün son günü (stajın bitmesi gereken gün). */
export function addWorkdays(start: string, count: number, cal: Calendar, saturdayWork: boolean): string {
  if (count < 1) throw new Error("count en az 1 olmalıdır.");
  let counted = 0;
  for (let day = start; ; day = shift(day, 1)) {
    if (isWorkday(day, cal, saturdayWork) && ++counted === count) return day;
  }
}

/** Bahar bütünleme sınavları verilen yılda biten eğitim yılı (o yılın yazı). */
export function yearForSummer(cal: Calendar, year: number) {
  return cal.years.find((y) => y.springMakeupEnd.startsWith(`${year}-`));
}

export type SummerPlan =
  | { ok: true; end: string; skipped: { date: string; reason: string }[]; warnings: string[] }
  | { ok: false; error: string };

/** Tarih hesaplayıcı (GR-08): yaz stajının bitişi, atlanan günler ve takvim uyarıları (madde 26 ile aynı ölçütler). */
export function planSummerInternship(input: { start: string; workdays: number; saturdayWork: boolean }, cal: Calendar): SummerPlan {
  const { start, workdays, saturdayWork } = input;
  if (parse(start) === null) return { ok: false, error: "Geçerli bir başlangıç tarihi girin." };
  if (!Number.isInteger(workdays) || workdays < 1 || workdays > 60) return { ok: false, error: "İş günü sayısı 1 ile 60 arasında olmalı." };

  const end = addWorkdays(start, workdays, cal, saturdayWork);
  const skipped: { date: string; reason: string }[] = [];
  for (let day = start; day <= end; day = shift(day, 1)) {
    if (isWorkday(day, cal, saturdayWork)) continue;
    const wd = weekday(day);
    skipped.push({ date: day, reason: holidayName(day, cal) ?? (wd === 0 ? "Pazar" : "Cumartesi") });
  }

  const warnings: string[] = [];
  const year = yearForSummer(cal, Number(start.slice(0, 4)));
  if (!year) {
    warnings.push(`${start.slice(0, 4)} yazı için akademik takvim henüz girilmemiş; sonuç yalnızca tatillere göre hesaplandı, sınav ve dönem tarihleri denetlenemedi.`);
  } else {
    if (start <= year.springMakeupEnd) {
      warnings.push(`Bahar bütünleme sınavları ${formatIso(year.springMakeupEnd)} tarihinde bitiyor; staj bundan sonra başlamalı.`);
    }
    if (!year.nextFallStart) {
      warnings.push(`${year.name} sonrasındaki güz yarıyılının başlangıcı akademik takvimde henüz yok; bitiş tarihi dönemle karşılaştırılamadı.`);
    } else if (end >= year.nextFallStart) {
      warnings.push(`Staj ${formatIso(end)} tarihinde bitiyor; güz yarıyılı ${formatIso(year.nextFallStart)} tarihinde başlıyor, staj bundan önce bitmeli.`);
    }
  }
  if (weekday(start) !== 1) warnings.push("Özel bir durum yoksa staj pazartesi başlatılır (5. adım).");
  return { ok: true, end, skipped, warnings };
}
