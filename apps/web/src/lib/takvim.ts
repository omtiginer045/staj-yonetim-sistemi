// Akademik takvim ve tatiller (GR-80): birim bazında, yayımdaki kayıtlar academic_calendar ve holidays'te, henüz
// yayımlanmamış düzenleme calendar_drafts'ta. Hesaplar ve denetim yalnızca yayımdaki takvimi kullanır.
import type { Prisma, PrismaClient } from "../generated/prisma/client.ts";
import type { Calendar } from "./is-gunu.ts";
import { prisma } from "./db.ts";
import { YEAR_FIELDS, type CalendarData, type YearData, type YearField } from "./takvim-taslagi.ts";

const iso = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : null);
const day = (value: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null);
const FIELDS = Object.keys(YEAR_FIELDS) as YearField[];

type Client = PrismaClient | Prisma.TransactionClient;

/** Birimin yayımdaki takvimi, bütün alanlarıyla. */
export async function loadPublishedCalendar(unitId: string, client: Client = prisma): Promise<CalendarData> {
  const [years, holidays] = await Promise.all([
    client.academicYear.findMany({ where: { unitId }, orderBy: { name: "asc" } }),
    client.holiday.findMany({ where: { unitId }, orderBy: [{ start: "asc" }, { name: "asc" }] }),
  ]);
  return {
    years: years.map((y) => ({ name: y.name, ...Object.fromEntries(FIELDS.map((f) => [f, iso(y[f])])) }) as YearData),
    holidays: holidays.map((h) => ({ name: h.name, start: iso(h.start)!, end: iso(h.end)!, halfDay: h.halfDay })),
  };
}

/** İş günü hesabının biçiminde (tarih hesaplayıcı, başvuru, chatbot). */
export async function loadCalendar(unitId: string): Promise<Calendar> {
  const data = await loadPublishedCalendar(unitId);
  return {
    // Bütünleme bitişi girilmemiş yıl, yaz stajının hangi takvime düştüğünü belirleyemez; atlanır.
    years: data.years.flatMap((y) => (y.springMakeupEnd ? [{ name: y.name, springMakeupEnd: y.springMakeupEnd, nextFallStart: y.nextFallStart }] : [])),
    holidays: data.holidays.map((h) => ({ name: h.name, start: h.start, end: h.end })),
  };
}

/** Birimin yayımdaki takvimini verilenle değiştirir (yayımlama, ilk veri, demo sıfırlama). */
export async function replaceCalendar(client: Client, unitId: string, data: CalendarData): Promise<void> {
  await client.academicYear.deleteMany({ where: { unitId } });
  await client.holiday.deleteMany({ where: { unitId } });
  await client.academicYear.createMany({
    data: data.years.map((y) => ({ unitId, name: y.name, ...Object.fromEntries(FIELDS.map((f) => [f, day(y[f])])) })),
  });
  await client.holiday.createMany({ data: data.holidays.map((h) => ({ unitId, name: h.name, start: day(h.start)!, end: day(h.end)!, halfDay: h.halfDay })) });
}
