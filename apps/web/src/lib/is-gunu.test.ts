// Örnekler services/denetim/tests/takvim/test_is_gunu.py ile aynıdır: iki uygulama aynı sonucu vermeli.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addWorkdays, calendarFromJson, countWorkdays, isWorkday, planSummerInternship } from "./is-gunu";

const calendar = calendarFromJson(JSON.parse(readFileSync(new URL("../../../../data/akademik_takvim.json", import.meta.url), "utf8")));

describe("countWorkdays (Python testleriyle aynı)", () => {
  it.each([
    ["2026-08-03", "2026-08-28", false, 20], // kural belgesindeki doğru örnek
    ["2026-07-20", "2026-08-21", false, 25], // Örnek 19
    ["2026-08-03", "2026-08-28", true, 23],
    ["2026-08-03", "2026-08-25", true, 20],
    ["2026-07-13", "2026-07-17", false, 4], // 15 Temmuz çarşamba
    ["2024-06-17", "2024-06-21", false, 2], // Kurban Bayramı
    ["2027-08-30", "2027-09-03", false, 4], // 30 Ağustos pazartesi
    ["2026-08-29", "2026-08-30", true, 1],
    ["2026-08-03", "2026-08-03", false, 1],
    ["2026-08-08", "2026-08-09", false, 0],
  ] as const)("%s – %s, cumartesi %s → %i", (start, end, saturday, expected) => {
    expect(countWorkdays(start, end, calendar, saturday)).toBe(expected);
  });

  it("ters aralık sıfırdır", () => {
    expect(countWorkdays("2026-08-28", "2026-08-03", calendar, false)).toBe(0);
  });
});

describe("addWorkdays (Python testleriyle aynı)", () => {
  it.each([
    ["2026-08-03", 20, false, "2026-08-28"],
    ["2026-07-20", 20, false, "2026-08-14"],
    ["2026-08-03", 20, true, "2026-08-25"],
    ["2026-07-13", 5, false, "2026-07-20"],
    ["2026-08-01", 20, false, "2026-08-28"],
    ["2026-07-15", 1, false, "2026-07-16"],
  ] as const)("%s + %i iş günü, cumartesi %s → %s", (start, count, saturday, expected) => {
    expect(addWorkdays(start, count, calendar, saturday)).toBe(expected);
  });

  it("sayı en az 1 olmalı", () => {
    expect(() => addWorkdays("2026-08-03", 0, calendar, false)).toThrow();
  });
});

describe("isWorkday", () => {
  it("pazar, cumartesi ve bayramları ayırır", () => {
    expect(isWorkday("2026-08-03", calendar, false)).toBe(true);
    expect(isWorkday("2026-08-08", calendar, false)).toBe(false);
    expect(isWorkday("2026-08-08", calendar, true)).toBe(true);
    expect(isWorkday("2026-08-09", calendar, true)).toBe(false);
    expect(isWorkday("2026-07-15", calendar, false)).toBe(false);
  });
});

describe("planSummerInternship (GR-08)", () => {
  const plan = (start: string, workdays = 20, saturdayWork = false) => planSummerInternship({ start, workdays, saturdayWork }, calendar);

  it("uygun bir staj: bitiş tarihi, uyarı yok", () => {
    const result = plan("2026-08-03");
    expect(result).toMatchObject({ ok: true, end: "2026-08-28", warnings: [] });
  });

  it("atlanan bayramı adıyla, pazarları nedeniyle listeler", () => {
    const result = plan("2026-07-15");
    if (!result.ok) throw new Error(result.error);
    expect(result.skipped[0]).toEqual({ date: "2026-07-15", reason: expect.stringContaining("Demokrasi") });
    expect(result.skipped).toContainEqual({ date: "2026-07-19", reason: "Pazar" });
    expect(result.skipped).toContainEqual({ date: "2026-07-18", reason: "Cumartesi" });
  });

  it("cumartesi çalışılırsa cumartesi atlanmaz", () => {
    const result = plan("2026-08-03", 20, true);
    if (!result.ok) throw new Error(result.error);
    expect(result.end).toBe("2026-08-25");
    expect(result.skipped.some((s) => s.reason === "Cumartesi")).toBe(false);
  });

  it("bütünleme sınavları bitmeden başlarsa uyarır", () => {
    const result = plan("2026-07-13");
    expect(result.ok && result.warnings.some((w) => w.includes("Bahar bütünleme sınavları 14.07.2026"))).toBe(true);
  });

  it("güz yarıyılına taşarsa uyarır", () => {
    const result = plan("2026-08-24");
    expect(result.ok && result.warnings.some((w) => w.includes("güz yarıyılı 14.09.2026"))).toBe(true);
  });

  it("takvimi olmayan yaz için uyarır ama bitişi hesaplar", () => {
    const result = plan("2031-08-04");
    expect(result.ok).toBe(true);
    expect(result.ok && result.end).toBe("2031-08-29");
    expect(result.ok && result.warnings.some((w) => w.includes("2031 yazı için akademik takvim"))).toBe(true);
  });

  it("pazartesi dışı başlangıçta 5. adımı hatırlatır", () => {
    const result = plan("2026-08-04");
    expect(result.ok && result.warnings.some((w) => w.includes("pazartesi"))).toBe(true);
  });

  it.each(["", "2026-02-30", "abc"])("geçersiz tarih (%j) hata iletisi döner", (start) => {
    expect(plan(start)).toEqual({ ok: false, error: "Geçerli bir başlangıç tarihi girin." });
  });

  it("iş günü sayısı 1 ile 60 arasında olmalı", () => {
    expect(plan("2026-08-03", 0)).toEqual({ ok: false, error: "İş günü sayısı 1 ile 60 arasında olmalı." });
  });
});
