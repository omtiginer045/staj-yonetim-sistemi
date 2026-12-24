import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calendarDataFromJson, calendarDiff, calendarPayload, calendarWarnings, onlyCalendarMissing, putHoliday, putYear, removeHoliday, removeYear, waitsForCalendar, type CalendarData, type YearData } from "./takvim-taslagi";

const json = JSON.parse(readFileSync(new URL("../../../../data/akademik_takvim.json", import.meta.url), "utf8"));
const published: CalendarData = calendarDataFromJson(json);
const year = (over: Partial<YearData> = {}): YearData => ({
  name: "2027-28", springFinalStart: "2028-06-08", springFinalEnd: "2028-06-16", springMakeupStart: "2028-06-26", springMakeupEnd: "2028-06-30",
  summerSchoolStart: null, summerSchoolEnd: null, summerSchoolExamsStart: null, summerSchoolExamsEnd: null, nextFallStart: "2028-09-18", ...over,
});
const errors = (y: YearData, original: string | null = null) => { const r = putYear(published, original, y); return r.ok ? {} : r.errors; };

describe("akademik yıl", () => {
  it("ilk veri kurallara uyar", () => {
    for (const y of published.years) expect(putYear(published, y.name, y).ok, y.name).toBe(true);
  });
  it("yeni yıl ada göre sıraya girer; var olan yıl değişir; kaynak değişmez", () => {
    const r = putYear(published, null, year({ name: "2021-22", springFinalStart: null, springFinalEnd: null, springMakeupStart: "2022-07-01", springMakeupEnd: "2022-07-05", nextFallStart: "2022-09-19" }));
    expect(r.ok && r.data.years[0].name).toBe("2021-22");
    const e = putYear(published, "2026-27", { ...published.years[4], nextFallStart: "2027-09-20" });
    expect(e.ok && e.data.years[4].nextFallStart).toBe("2027-09-20");
    expect(published.years[4].nextFallStart).toBeNull();
  });
  it("ad: ardışık iki yıl ve tekil", () => {
    expect(errors(year({ name: "2027-29" }))).toHaveProperty("name");
    expect(errors(year({ name: "2027" }))).toHaveProperty("name");
    expect(errors({ ...published.years[4] })).toHaveProperty("name");
  });
  it("yüzyıl geçişi: 2099-00", () => {
    expect(errors(year({ name: "2099-00" }))).not.toHaveProperty("name");
  });
  it("bütünleme zorunlu; tarihler çift ve sırayla", () => {
    expect(errors(year({ springMakeupStart: null, springMakeupEnd: null }))).toHaveProperty("springMakeupStart");
    expect(errors(year({ springFinalEnd: null }))).toHaveProperty("springFinalEnd");
    expect(errors(year({ springMakeupEnd: "2028-06-20" }))).toHaveProperty("springMakeupEnd");
    expect(errors(year({ springFinalEnd: "2028-06-27" }))).toHaveProperty("springMakeupStart");
    expect(errors(year({ nextFallStart: "2028-06-30" }))).toHaveProperty("nextFallStart");
    expect(errors(year({ springMakeupEnd: "2028-02-31" }))).toHaveProperty("springMakeupEnd");
  });
  it("tarihler yılın yazına ait olmalı (yanlış yıl yazımı)", () => {
    expect(errors(year({ springMakeupStart: "2027-06-26", springMakeupEnd: "2027-06-30" }))).toHaveProperty("springMakeupStart");
    expect(errors(year({ nextFallStart: "2029-09-18" }))).toHaveProperty("nextFallStart");
  });
});

describe("tatil", () => {
  const h = { name: "Kurban Bayramı", start: "2028-05-04", end: "2028-05-08", halfDay: false };
  it("eklenir, değişir, silinir", () => {
    const a = putHoliday(published, null, h);
    expect(a.ok && a.data.holidays.at(-1)).toEqual(h);
    if (!a.ok) return;
    const b = putHoliday(a.data, { name: h.name, start: h.start }, { ...h, end: "2028-05-07" });
    expect(b.ok && b.data.holidays.at(-1)?.end).toBe("2028-05-07");
    expect(removeHoliday(a.data, h).holidays).toHaveLength(published.holidays.length);
  });
  it("hatalar: ad, sıra, uzunluk, yarım gün, aynı kayıt", () => {
    const bad = (over: object, original: null = null) => { const r = putHoliday(published, original, { ...h, ...over }); return r.ok ? [] : Object.keys(r.errors); };
    expect(bad({ name: " " })).toEqual(["name"]);
    expect(bad({ end: "2028-05-01" })).toEqual(["end"]);
    expect(bad({ end: "2028-06-30" })).toEqual(["end"]);
    expect(bad({ halfDay: true })).toEqual(["halfDay"]);
    expect(bad({ start: "2027-05-15", end: "2027-05-19" })).toEqual(["start"]);
  });
});

describe("fark ve uyarılar", () => {
  it("fark eklenen, değişen ve silineni söyler; aynıysa boş", () => {
    expect(calendarDiff(published, published)).toEqual([]);
    const a = putYear(published, "2026-27", { ...published.years[4], nextFallStart: "2027-09-20" });
    const b = a.ok && putHoliday(a.data, null, { name: "Kurban Bayramı", start: "2028-05-04", end: "2028-05-08", halfDay: false });
    if (!b || !b.ok) throw new Error();
    expect(calendarDiff(published, removeYear(b.data, "2022-23"))).toEqual([
      "2022-23 silindi",
      "2026-27, sonraki güz başlangıcı: boş → 20.09.2027",
      "Tatil eklendi: Kurban Bayramı, 04.05.2028 – 08.05.2028",
    ]);
  });
  it("bu yılın ve gelecek yazın eksikleri; geçmiş yıllar için uyarı yok", () => {
    expect(calendarWarnings(published, "2026-12-24")).toEqual([
      "2026-27: sonraki güz yarıyılının başlangıcı girilmedi. 2027 yazında yapılan başvurularda madde 26 yanlış çıkar.",
    ]);
    expect(calendarWarnings(published, "2028-01-10")).toEqual([
      "2028 yazı için akademik takvim yok. Bu yaza yapılan başvurularda madde 26 yanlış çıkar.",
      "2028 için hiç tatil girilmedi; iş günü sayısı yanlış hesaplanır.",
    ]);
  });
  it("yazı geçen yıl için uyarı sonraki yaza döner", () => {
    expect(calendarWarnings(published, "2026-10-01")[0]).toContain("2026-27");
  });
});

describe("takvim eksikliğinden dönen başvuru", () => {
  const reason = "Madde 26, staj tarihleri: 2027 yazı için akademik takvim girilmemiş; komisyon takvimi girince belge yeniden denetlenecek.";
  const full = putYear(published, "2026-27", { ...published.years[4], nextFallStart: "2027-09-20" });
  if (!full.ok) throw new Error();
  it("tek yanlış madde takvimse ve takvim artık tamamsa listelenir", () => {
    expect(waitsForCalendar([{ item: 26, reason }], "2027-07-19", full.data)).toBe(true);
    expect(waitsForCalendar([{ item: 26, reason }], "2027-07-19", published)).toBe(false);
    expect(waitsForCalendar([{ item: 26, reason }, { item: 7, reason: "x" }], "2027-07-19", full.data)).toBe(false);
    expect(waitsForCalendar([{ item: 26, reason: "19 iş günü" }], "2027-07-19", full.data)).toBe(false);
    expect(waitsForCalendar([], "2027-07-19", full.data)).toBe(false);
  });
});

describe("öğrencinin düzelteceği bir şey yok", () => {
  it("yalnızca takvim eksikse", () => {
    const missing = { item: 26, reason: "Madde 26, staj tarihleri: … komisyon takvimi girince belge yeniden denetlenecek." };
    expect(onlyCalendarMissing([missing])).toBe(true);
    expect(onlyCalendarMissing([missing, { item: 7, reason: "x" }])).toBe(false);
    expect(onlyCalendarMissing([])).toBe(false);
  });
});

describe("denetim isteğindeki takvim", () => {
  it("data/akademik_takvim.json alan adlarıyla; bütünlemesi olmayan yıl gitmez", () => {
    const payload = calendarPayload({ years: [published.years[3], { ...published.years[4], springMakeupEnd: null }], holidays: [published.holidays[0]] });
    expect(payload.academic_years).toEqual([{ name: "2025-26", spring_makeup_exams: { start: "2026-07-08", end: "2026-07-14" }, next_fall_start: "2026-09-14" }]);
    expect(payload.holidays).toEqual([json.holidays[0]]);
  });
});
