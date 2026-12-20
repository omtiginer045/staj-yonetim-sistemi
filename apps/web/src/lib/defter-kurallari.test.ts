import { describe, expect, it } from "vitest";
import {
  advisorSheet,
  ADVISOR_COLUMNS,
  approveInternshipProblem,
  gradeProblem,
  pageRejectProblem,
  parsePageList,
  transferProblem,
  videoUrlProblem,
} from "./defter-kurallari";
import { parseLogbookResponse } from "./defter-denetimi";

describe("sayfa listesi (GR-43)", () => {
  it("tek sayfa, aralık, ayraçlar, tekrar ve sıralama", () => {
    expect(parsePageList("3, 5-7 ;12 5")).toEqual({ pages: [3, 5, 6, 7, 12] });
  });
  it("geçersiz girdiler", () => {
    expect(parsePageList("")).toHaveProperty("problem");
    expect(parsePageList("üç")).toEqual({ problem: '"üç" bir sayfa numarası ya da aralık değil.' });
    expect(parsePageList("0")).toHaveProperty("problem");
    expect(parsePageList("7-5")).toHaveProperty("problem");
    expect(parsePageList("41")).toHaveProperty("problem");
  });
});

describe("video linki (GR-44)", () => {
  it("http(s) bağlantılar geçer", () => {
    expect(videoUrlProblem("https://youtu.be/abc")).toBeNull();
    expect(videoUrlProblem(" http://example.com/video ")).toBeNull();
  });
  it("boş, şemasız ya da başka şema", () => {
    expect(videoUrlProblem("")).toContain("bağlantısını yazın");
    expect(videoUrlProblem("youtu.be/abc")).toContain("Geçerli");
    expect(videoUrlProblem("ftp://x.com/a")).toContain("http");
    expect(videoUrlProblem("https://localhost/a")).toContain("Geçerli");
  });
});

describe("sayfa reddi", () => {
  it("yalnızca incelemedeki defter, gerekçeyle", () => {
    expect(pageRejectProblem("LOGBOOK_REVIEW", "Bu sayfalarda imza yok.")).toBeNull();
    expect(pageRejectProblem("LOGBOOK_PENDING", "Bu sayfalarda imza yok.")).not.toBeNull();
    expect(pageRejectProblem("LOGBOOK_REVIEW", "kısa")).toContain("en az 10");
  });
});

describe("staj onayı (GR-50)", () => {
  const ready = { status: "RECORD_PENDING" as const, logbookAcceptedAt: new Date(), videoUrl: "https://youtu.be/a", hasRecordSheet: true };
  it("defter kabul, video ve sicil fişi tamamsa onaylanır", () => {
    expect(approveInternshipProblem(ready)).toBeNull();
  });
  it("eksikler", () => {
    expect(approveInternshipProblem({ ...ready, hasRecordSheet: false })).toBe("Önce sicil fişini yükleyin.");
    expect(approveInternshipProblem({ ...ready, videoUrl: null })).toContain("videosunun");
    expect(approveInternshipProblem({ ...ready, logbookAcceptedAt: null })).toBe("Önce defteri kabul edin.");
    expect(approveInternshipProblem({ ...ready, status: "LOGBOOK_REVIEW" })).not.toBeNull();
  });
});

describe("toplu aktarım (GR-50)", () => {
  const ok = (id: string) => ({ id, status: "APPROVED" as const, studentName: id, hasAdvisor: true });
  it("onaylı ve danışmanlı stajlar aktarılır", () => {
    expect(transferProblem(["a", "b"], [ok("a"), ok("b")])).toBeNull();
  });
  it("boş seçim, eksik, onaysız, danışmansız", () => {
    expect(transferProblem([], [])).toContain("en az bir");
    expect(transferProblem(["a", "b"], [ok("a")])).toContain("bulunamadı");
    expect(transferProblem(["a"], [{ ...ok("a"), status: "RECORD_PENDING" }])).toContain("onaylı");
    expect(transferProblem(["a"], [{ ...ok("a"), studentName: "Ayşe", hasAdvisor: false }])).toBe("Danışmanı seçilmemiş öğrenciler aktarılamaz: Ayşe.");
  });
});

describe("not girildi (rapor 12, karar 7)", () => {
  const base = { status: "TRANSFERRED" as const, gradedAt: null, advisorId: "d1" };
  it("kendi öğrencisinin aktarılmış stajında bir kez", () => {
    expect(gradeProblem(base, "d1")).toBeNull();
    expect(gradeProblem(base, "d2")).toContain("sizin öğrencinize");
    expect(gradeProblem({ ...base, status: "APPROVED" }, "d1")).toContain("aktarılmamış");
    expect(gradeProblem({ ...base, gradedAt: new Date() }, "d1")).toContain("zaten");
  });
});

describe("danışman Excel'i (GR-53)", () => {
  it("başlık ve numaraya göre sıra", () => {
    const sheet = advisorSheet([
      { studentNumber: "2", studentName: "B", company: "X", start: "03.08.2026", end: "28.08.2026", workdays: 20, graded: true },
      { studentNumber: "1", studentName: "A", company: "Y", start: "03.08.2026", end: "28.08.2026", workdays: 20, graded: false },
    ]);
    expect(sheet[0]).toEqual(ADVISOR_COLUMNS.map(([t]) => t));
    expect(sheet[1]).toEqual([1, "1", "A", "Y", "03.08.2026", "28.08.2026", 20, "H"]);
    expect(sheet[2][7]).toBe("E");
  });
});

describe("denetim servisi cevabı", () => {
  it("POST /defter cevabını ayrıştırır", () => {
    const parsed = parseLogbookResponse({
      sayfa_sayisi: 3,
      ozet: { genel: "Özet", teknolojiler: ["Python"], gunler: [{ sayfa: 2, tarih: "03.08.2026", ozet: "iş" }] },
      sayfalar: [
        { sayfa: 1, tur: "kapak", tarih: null, imza: null, kase: null, gozlem: null },
        { sayfa: 2, tur: "gunluk", tarih: "03.08.2026", imza: false, kase: true, gozlem: "imza yok" },
      ],
      son_sayfa: { video_linki: "https://youtu.be/a", karekod: true },
      kontroller: [{ kod: "imza", baslik: "Her günlük sayfada imza", sonuc: "yanlis", gerekce: "İmzası olmayan sayfalar: 2.", sayfalar: [2] }],
      model: { saglayici: "gemini", model: "m", istem_surumleri: { defter: "1", defter_isaret: "1" } },
    });
    expect(parsed.kontroller[0].sayfalar).toEqual([2]);
  });
  it("bilinmeyen sonuç reddedilir", () => {
    expect(() => parseLogbookResponse({ sayfa_sayisi: 1 })).toThrow();
  });
});
