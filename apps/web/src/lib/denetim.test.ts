import { describe, expect, it } from "vitest";
import { calendarPayload, canRetryCheck, errorForStatus, parseServiceResponse } from "./denetim";

const response = {
  belge_turu: "EK-1",
  kural_seti_tanimli: true,
  maddeler: [
    { madde: 0, sonuc: "dogru", gerekce: "Belge EK-1.", okunan_deger: null, karar_turu: "model" },
    { madde: 7, sonuc: "yanlis", gerekce: "Madde 7, firma telefonu: 612 1400 kısa numara.", okunan_deger: "612 1400", karar_turu: "kural" },
  ],
  isaretler: [{ tur: "authority_stamp", sayfa: 1, dhash: "a".repeat(64) }],
  okunan_alanlar: { ogrenci_no: "202313709901", ad_soyad: "Elif Yıldırım", firma: "Kurgu", baslangic: "2026-08-03", bitis: null },
  model: { saglayici: "gemini", model: "gemini-3.5-flash-lite", istem_surumleri: { cikarim: "1", karar: "2", isaret: "1" } },
};

describe("parseServiceResponse", () => {
  it("servisin yanıtını okur", () => {
    const parsed = parseServiceResponse(response);
    expect(parsed.items).toEqual([
      { item: 0, passed: true, reason: "Belge EK-1.", readValue: null, decisionType: "MODEL" },
      { item: 7, passed: false, reason: "Madde 7, firma telefonu: 612 1400 kısa numara.", readValue: "612 1400", decisionType: "RULE" },
    ]);
    expect(parsed.marks).toEqual([{ kind: "authority_stamp", page: 1, dhash: "a".repeat(64) }]);
    expect(parsed.formType).toBe("EK-1");
    expect(parsed.provider).toBe("gemini");
    expect(parsed.readFields.baslangic).toBe("2026-08-03");
  });

  it("eksik ya da bozuk yanıtı reddeder", () => {
    expect(() => parseServiceResponse({ ...response, maddeler: [{ madde: 1 }] })).toThrow();
    expect(() => parseServiceResponse({})).toThrow();
  });
});

describe("errorForStatus", () => {
  it("meşgul servis 'sırada', okunamayan PDF düzeltme, diğerleri ulaşılamadı", () => {
    expect(errorForStatus(503)).toMatchObject({ retry: true });
    expect(errorForStatus(503).message).toContain("sırada");
    expect(errorForStatus(422)).toMatchObject({ retry: false });
    expect(errorForStatus(500)).toMatchObject({ retry: true });
  });
});

describe("calendarPayload", () => {
  it("veritabanı satırlarını data/akademik_takvim.json biçimine çevirir", () => {
    const payload = calendarPayload(
      [{ name: "2025-26", springMakeupStart: new Date("2026-07-08T00:00:00Z"), springMakeupEnd: new Date("2026-07-14T00:00:00Z"), nextFallStart: new Date("2026-09-14T00:00:00Z") }],
      [{ name: "Zafer Bayramı", start: new Date("2026-08-30T00:00:00Z"), end: new Date("2026-08-30T00:00:00Z"), halfDay: false }],
    );
    expect(payload).toEqual({
      academic_years: [{ name: "2025-26", spring_makeup_exams: { start: "2026-07-08", end: "2026-07-14" }, next_fall_start: "2026-09-14" }],
      holidays: [{ name: "Zafer Bayramı", start: "2026-08-30", end: "2026-08-30", half_day: false }],
    });
  });
});

describe("canRetryCheck", () => {
  const now = Date.parse("2026-12-20T12:00:00Z");
  it("hata varsa ya da denetim 5 dakikadan uzun sürdüyse yeniden denenebilir", () => {
    expect(canRetryCheck({ checkStartedAt: new Date(now - 60_000), checkError: "sırada" }, now)).toBe(true);
    expect(canRetryCheck({ checkStartedAt: new Date(now - 6 * 60_000), checkError: null }, now)).toBe(true);
  });
  it("süren denetim yeniden başlatılmaz", () => {
    expect(canRetryCheck({ checkStartedAt: new Date(now - 60_000), checkError: null }, now)).toBe(false);
  });
});
