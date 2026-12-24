// Akademik takvim ve tatillerin ilk verisi (data/akademik_takvim.json). Yalnızca betikler kullanır: yayında data/ yoktur.
import { readFileSync } from "node:fs";
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { replaceCalendar } from "../src/lib/takvim.ts";
import { calendarDataFromJson } from "../src/lib/takvim-taslagi.ts";

/** reset: false → takvimi olan birime dokunulmaz (komisyonun girdikleri korunur, GR-80); true → ilk veriye döner (demo). */
export async function seedCalendar(prisma: PrismaClient, unitId: string, { reset }: { reset: boolean }) {
  if (!reset && (await prisma.academicYear.count({ where: { unitId } }))) return null;
  const data = calendarDataFromJson(JSON.parse(readFileSync(new URL("../../../data/akademik_takvim.json", import.meta.url), "utf8")));
  await prisma.$transaction(async (tx) => {
    await tx.calendarDraft.deleteMany({ where: { unitId } });
    await replaceCalendar(tx, unitId, data);
  });
  return { years: data.years.length, holidays: data.holidays.length };
}
