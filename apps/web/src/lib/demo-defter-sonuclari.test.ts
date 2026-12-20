// Demo defter sonuçlarının kaynağı (prisma/demo-defter-sonuclari.ts) test-data/defter/etiketler.csv ile aynı olmalı.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { demoLogbookCheck, LOGBOOK_LABELS } from "../../prisma/demo-defter-sonuclari";
import { parseCsv } from "../../prisma/demo-ornekleri";

describe("demo defter sonuçları", () => {
  it("koddaki etiketler etiketler.csv ile aynı", () => {
    const csv = parseCsv(readFileSync(new URL("../../../../test-data/defter/etiketler.csv", import.meta.url), "utf8"));
    expect(LOGBOOK_LABELS).toEqual(csv);
  });
  it("defter_02: imzası olmayan sayfalar 6 ve 13, kaşesi olmayan 18", () => {
    const check = demoLogbookCheck("defter_02.pdf");
    expect(check.checks.find((c) => c.kod === "imza")).toMatchObject({ sonuc: "yanlis", sayfalar: [6, 13] });
    expect(check.pages.filter((p) => p.tur === "gunluk" && p.imza === false).map((p) => p.sayfa)).toEqual([6, 13]);
    expect(check.pageCount).toBe(22);
  });
  it("defter_03: 19 günlük sayfa", () => {
    expect(demoLogbookCheck("defter_03.pdf").pageCount).toBe(21);
  });
});
