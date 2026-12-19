// Akademik takvim ve tatiller veritabanından (academic_calendar, holidays) iş günü hesabının biçiminde okunur.
import type { Calendar } from "./is-gunu.ts";
import { prisma } from "./db.ts";

const iso = (value: Date) => value.toISOString().slice(0, 10);

export async function loadCalendar(): Promise<Calendar> {
  const [years, holidays] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: { name: "asc" } }),
    prisma.holiday.findMany({ orderBy: { start: "asc" } }),
  ]);
  return {
    // Bütünleme bitişi girilmemiş yıl, yaz stajının hangi takvime düştüğünü belirleyemez; atlanır.
    years: years.flatMap((y) =>
      y.springMakeupEnd ? [{ name: y.name, springMakeupEnd: iso(y.springMakeupEnd), nextFallStart: y.nextFallStart ? iso(y.nextFallStart) : null }] : [],
    ),
    holidays: holidays.map((h) => ({ name: h.name, start: iso(h.start), end: iso(h.end) })),
  };
}
