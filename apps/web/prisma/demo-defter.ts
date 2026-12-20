// Demo: sahte staj defterleri (12. adım). Defterler test-data/defter'dedir (python -m test_seti.defter); demo
// öğrencisi dosya yüklemez, buradan seçer. Yalnızca seed kullanır (dosya sisteminden okur).
import { readFileSync } from "node:fs";
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { putFile } from "../src/lib/depolama.ts";
import { parseCsv } from "./demo-ornekleri.ts";

export const LOGBOOK_DATA_DIR = new URL("../../../test-data/defter/", import.meta.url);

/** Demo öğrencisinin seçeceği sahte defterler (DemoSample, kind LOGBOOK). */
export async function seedDemoLogbooks(prisma: PrismaClient, unitId: string): Promise<number> {
  const rows = parseCsv(readFileSync(new URL("belgeler.csv", LOGBOOK_DATA_DIR), "utf8"));
  let order = 100;
  for (const row of rows) {
    const pdf = readFileSync(new URL(`belgeler/${row.belge}`, LOGBOOK_DATA_DIR));
    const storageKey = await putFile(pdf, "application/pdf", prisma);
    await prisma.demoSample.create({
      data: {
        unitId, kind: "LOGBOOK", sortOrder: ++order, fileName: row.belge, description: row.aciklama, knownErrors: "",
        uploadedAt: new Date(), fields: { sayfa: Number(row.sayfa), video_linki: row.video_linki }, storageKey,
      },
    });
  }
  return rows.length;
}
