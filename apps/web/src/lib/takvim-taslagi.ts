// GR-80: takvimin panelden düzenlenmesi. Saf ve testli: doğrulama, taslağın değişmesi, yayımdakiyle farkı ve eksik
// uyarıları. Taslak, birimin bütün takvimidir (calendar_drafts.data); yayımlanınca tablolara yazılır.
import { formatIso } from "./is-gunu.ts";

export const YEAR_FIELDS = {
  springFinalStart: "bahar final başlangıcı", springFinalEnd: "bahar final bitişi",
  springMakeupStart: "bahar bütünleme başlangıcı", springMakeupEnd: "bahar bütünleme bitişi",
  summerSchoolStart: "yaz okulu başlangıcı", summerSchoolEnd: "yaz okulu bitişi",
  summerSchoolExamsStart: "yaz okulu sınav başlangıcı", summerSchoolExamsEnd: "yaz okulu sınav bitişi",
  nextFallStart: "sonraki güz başlangıcı",
} as const;
export type YearField = keyof typeof YEAR_FIELDS;
export type YearData = { name: string } & Record<YearField, string | null>;
export type HolidayData = { name: string; start: string; end: string; halfDay: boolean };
export type CalendarData = { years: YearData[]; holidays: HolidayData[] };
export type PutResult = { ok: true; data: CalendarData } | { ok: false; errors: Record<string, string> };

const PAIRS: [YearField, YearField][] = [
  ["springFinalStart", "springFinalEnd"], ["springMakeupStart", "springMakeupEnd"],
  ["summerSchoolStart", "summerSchoolEnd"], ["summerSchoolExamsStart", "summerSchoolExamsEnd"],
];
const MAX_HOLIDAY_DAYS = 10;
const DAY_MS = 86_400_000;

type Range = { start: string; end: string } | null;
type CalendarJson = {
  academic_years: { name: string; spring_final_exams: Range; spring_makeup_exams: Range; summer_school: Range; summer_school_exams: Range; next_fall_start: string | null }[];
  holidays: { name: string; start: string; end: string; half_day: boolean }[];
};

/** data/akademik_takvim.json (ilk veri) biçiminden. */
export function calendarDataFromJson(json: CalendarJson): CalendarData {
  return {
    years: json.academic_years.map((y) => ({
      name: y.name,
      springFinalStart: y.spring_final_exams?.start ?? null, springFinalEnd: y.spring_final_exams?.end ?? null,
      springMakeupStart: y.spring_makeup_exams?.start ?? null, springMakeupEnd: y.spring_makeup_exams?.end ?? null,
      summerSchoolStart: y.summer_school?.start ?? null, summerSchoolEnd: y.summer_school?.end ?? null,
      summerSchoolExamsStart: y.summer_school_exams?.start ?? null, summerSchoolExamsEnd: y.summer_school_exams?.end ?? null,
      nextFallStart: y.next_fall_start,
    })),
    holidays: sortHolidays(json.holidays.map((h) => ({ name: h.name, start: h.start, end: h.end, halfDay: h.half_day }))),
  };
}

function sortHolidays(holidays: HolidayData[]): HolidayData[] {
  return [...holidays].sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name, "tr"));
}

function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

/** "2026-27" → 2027 (o eğitim yılının yazı); geçersiz ad → null. */
function summerOf(name: string): number | null {
  const match = /^(\d{4})-(\d{2})$/.exec(name);
  if (!match) return null;
  const next = Number(match[1]) + 1;
  return next % 100 === Number(match[2]) ? next : null;
}

export function putYear(data: CalendarData, originalName: string | null, year: YearData): PutResult {
  const errors: Record<string, string> = {};
  const add = (key: string, message: string) => { errors[key] ??= message; };
  const summer = summerOf(year.name);
  if (summer === null) add("name", "Eğitim yılını 2026-27 biçiminde yaz.");
  else if (year.name !== originalName && data.years.some((y) => y.name === year.name)) add("name", `${year.name} takvimde zaten var.`);

  for (const field of Object.keys(YEAR_FIELDS) as YearField[]) {
    const value = year[field];
    if (value === null) continue;
    if (!isDay(value)) add(field, "Geçerli bir tarih gir.");
    else if (summer !== null && Number(value.slice(0, 4)) !== summer) add(field, `${year.name} için bu tarih ${summer} yılında olmalı.`);
  }
  if (!year.springMakeupStart && !year.springMakeupEnd) add("springMakeupStart", "Bütünleme tarihleri zorunlu; yaz stajı bütünlemeden sonra başlar.");
  for (const [start, end] of PAIRS) {
    if (Boolean(year[start]) !== Boolean(year[end])) add(year[start] ? end : start, "Başlangıç ve bitişi birlikte gir.");
    else if (year[start] && year[end]! < year[start]!) add(end, "Bitiş başlangıçtan önce olamaz.");
  }
  if (year.springFinalEnd && year.springMakeupStart && year.springMakeupStart <= year.springFinalEnd) add("springMakeupStart", "Bütünleme, final sınavlarından sonra başlamalı.");
  if (year.nextFallStart && year.springMakeupEnd && year.nextFallStart <= year.springMakeupEnd) add("nextFallStart", "Güz yarıyılı bütünlemeden sonra başlamalı.");
  if (Object.keys(errors).length) return { ok: false, errors };

  const years = data.years.filter((y) => y.name !== originalName).concat(year).sort((a, b) => a.name.localeCompare(b.name));
  return { ok: true, data: { ...data, years } };
}

export function removeYear(data: CalendarData, name: string): CalendarData {
  return { ...data, years: data.years.filter((y) => y.name !== name) };
}

type HolidayKey = { name: string; start: string };
const sameHoliday = (a: HolidayKey, b: HolidayKey) => a.name === b.name && a.start === b.start;

export function putHoliday(data: CalendarData, original: HolidayKey | null, holiday: HolidayData): PutResult {
  const errors: Record<string, string> = {};
  const value = { ...holiday, name: holiday.name.trim() };
  if (!value.name) errors.name = "Tatilin adını yaz.";
  if (!isDay(value.start)) errors.start = "Geçerli bir tarih gir.";
  if (!isDay(value.end)) errors.end = "Geçerli bir tarih gir.";
  if (!errors.start && !errors.end) {
    const days = (Date.parse(value.end) - Date.parse(value.start)) / DAY_MS + 1;
    if (days < 1) errors.end = "Bitiş başlangıçtan önce olamaz.";
    else if (days > MAX_HOLIDAY_DAYS) errors.end = `Bir tatil en çok ${MAX_HOLIDAY_DAYS} gün olabilir; tarihleri kontrol et.`;
    else if (value.halfDay && days > 1) errors.halfDay = "Yarım gün tek günlük olmalı; arifeyi ayrı kayıt olarak ekle.";
  }
  const others = original ? data.holidays.filter((h) => !sameHoliday(h, original)) : data.holidays;
  if (!errors.start && others.some((h) => sameHoliday(h, value))) errors.start = "Bu tatil takvimde zaten var.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { ...data, holidays: sortHolidays([...others, value]) } };
}

export function removeHoliday(data: CalendarData, key: HolidayKey): CalendarData {
  return { ...data, holidays: data.holidays.filter((h) => !sameHoliday(h, key)) };
}

const day = (value: string | null) => (value ? formatIso(value) : "boş");
export const holidayRange = (h: HolidayData) => `${h.start === h.end ? day(h.start) : `${day(h.start)} – ${day(h.end)}`}${h.halfDay ? " (yarım gün)" : ""}`;

/** Yayımdaki takvime göre değişiklikler; onay ekranında gösterilir ve denetim kaydına yazılır. */
export function calendarDiff(from: CalendarData, to: CalendarData): string[] {
  const lines: string[] = [];
  for (const y of from.years) if (!to.years.some((t) => t.name === y.name)) lines.push(`${y.name} silindi`);
  for (const y of to.years) {
    const old = from.years.find((f) => f.name === y.name);
    if (!old) {
      lines.push(`${y.name} eklendi`);
      continue;
    }
    for (const field of Object.keys(YEAR_FIELDS) as YearField[]) {
      if (old[field] !== y[field]) lines.push(`${y.name}, ${YEAR_FIELDS[field]}: ${day(old[field])} → ${day(y[field])}`);
    }
  }
  for (const h of from.holidays) if (!to.holidays.some((t) => sameHoliday(t, h))) lines.push(`Tatil silindi: ${h.name}, ${holidayRange(h)}`);
  for (const h of to.holidays) {
    const old = from.holidays.find((f) => sameHoliday(f, h));
    if (!old) lines.push(`Tatil eklendi: ${h.name}, ${holidayRange(h)}`);
    else if (old.end !== h.end || old.halfDay !== h.halfDay) lines.push(`Tatil değişti: ${h.name}, ${holidayRange(old)} → ${holidayRange(h)}`);
  }
  return lines;
}

/** Sıradaki yaz için eksikler (eylülden sonra gelecek yılın yazına bakılır). */
export function calendarWarnings(data: CalendarData, todayIso: string): string[] {
  const summer = Number(todayIso.slice(0, 4)) + (todayIso.slice(5) >= "09-01" ? 1 : 0);
  const warnings: string[] = [];
  const year = data.years.find((y) => summerOf(y.name) === summer);
  if (!year) warnings.push(`${summer} yazı için akademik takvim yok. Bu yaza yapılan başvurularda madde 26 yanlış çıkar.`);
  else if (!year.nextFallStart) warnings.push(`${year.name}: sonraki güz yarıyılının başlangıcı girilmedi. ${summer} yazında yapılan başvurularda madde 26 yanlış çıkar.`);
  if (!data.holidays.some((h) => h.start.startsWith(`${summer}-`))) warnings.push(`${summer} için hiç tatil girilmedi; iş günü sayısı yanlış hesaplanır.`);
  return warnings;
}

/** Denetim servisinin takvim eksikliği gerekçesindeki ifade (services/denetim, denetim/kurallar/maddeler.py). */
export const MISSING_CALENDAR_TEXT = "takvimi girince belge yeniden denetlenecek";

/** Tek yanlış madde takvimin eksik olması mı? Öyleyse öğrencinin düzelteceği bir şey yoktur. */
export function onlyCalendarMissing(wrong: { item: number; reason: string }[]): boolean {
  return wrong.length === 1 && wrong[0].item === 26 && wrong[0].reason.includes(MISSING_CALENDAR_TEXT);
}

/** Başvuru yalnızca takvim eksik olduğu için mi döndü ve takvim artık tamam mı? */
export function waitsForCalendar(wrong: { item: number; reason: string }[], startIso: string | null, data: CalendarData): boolean {
  if (!onlyCalendarMissing(wrong) || !startIso) return false;
  return data.years.some((y) => summerOf(y.name) === Number(startIso.slice(0, 4)) && Boolean(y.nextFallStart));
}

/** Denetim servisinin beklediği biçim (data/akademik_takvim.json ile aynı alan adları). */
export function calendarPayload(data: CalendarData) {
  return {
    academic_years: data.years
      .filter((y) => y.springMakeupEnd)
      .map((y) => ({ name: y.name, spring_makeup_exams: { start: y.springMakeupStart, end: y.springMakeupEnd }, next_fall_start: y.nextFallStart })),
    holidays: data.holidays.map((h) => ({ name: h.name, start: h.start, end: h.end, half_day: h.halfDay })),
  };
}
