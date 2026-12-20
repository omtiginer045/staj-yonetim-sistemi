// Yayındaki demo için örnek EK-1 belgeleri (9. adım). Demo öğrencisi dosya yüklemez, buradan seçer: yayına
// hiçbir zaman sahte olmayan bir belge girmez (KVKK, CLAUDE.md "Yayın"). Belgeler depo kökündeki sahte test
// setindendir (test-data/ek1); seed geliştiricinin makinesinde çalıştığı için dosyalar oradan okunup
// veritabanına (stored_files) yazılır.
import { readFileSync } from "node:fs";
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { putFile } from "../src/lib/depolama.ts";

const DATA_DIR = new URL("../../../test-data/ek1/", import.meta.url);

/** Tırnaklı alanları (virgül içeren açıklamalar) destekleyen küçük CSV okuyucu. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows;
  return body.map((values) => Object.fromEntries(header.map((key, i) => [key, values[i] ?? ""])));
}

export async function seedDemoSamples(prisma: PrismaClient, unitId: string): Promise<number> {
  const rows = parseCsv(readFileSync(new URL("belgeler.csv", DATA_DIR), "utf8")).filter((r) => r.kaynak === "sentetik");
  const fields = JSON.parse(readFileSync(new URL("alanlar.json", DATA_DIR), "utf8")) as Record<string, unknown>;
  let order = 0;
  for (const row of rows) {
    const pdf = readFileSync(new URL(`belgeler/${row.belge}`, DATA_DIR));
    const storageKey = await putFile(pdf, "application/pdf", prisma);
    await prisma.demoSample.create({
      data: {
        unitId,
        sortOrder: ++order,
        fileName: row.belge,
        description: row.aciklama || "Bilinçli hatalı örnek.",
        knownErrors: row.bilincli_hatalar === "—" ? "" : row.bilincli_hatalar,
        uploadedAt: new Date(row.yukleme_zamani),
        fields: (fields[row.belge] ?? {}) as never,
        storageKey,
      },
    });
  }
  return rows.length;
}
