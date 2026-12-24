import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { filterDocuments, parseDocumentFilter, periodText, stepForStatus, stepPhases, stepNotice } from "./bilgi-merkezi";

const data = JSON.parse(readFileSync(new URL("../../../../data/bilgi_merkezi.json", import.meta.url), "utf8")) as {
  steps: { number: number; statuses: string[] }[];
  documents: { shortName: string; kinds: string[]; paidOnly: boolean }[];
};

describe("stepForStatus (GR-04)", () => {
  it.each([
    ["DRAFT", 8], ["AI_CHECK", 8], ["NEEDS_FIX", 8], ["COMMISSION_REVIEW", 9], ["SENT_TO_OFFICE", 10],
    ["SGK_CHECK", 11], ["IN_INTERNSHIP", 12], ["LOGBOOK_PENDING", 17], ["LOGBOOK_REVIEW", 17], ["RECORD_PENDING", 17],
  ] as const)("%s → %i. adım", (status, step) => {
    expect(stepForStatus(data.steps, status)).toBe(step);
  });

  it.each(["APPROVED", "TRANSFERRED", "GRADE_PENDING"])("%s → süreç tamamlandı", (status) => {
    expect(stepForStatus(data.steps, status)).toBe("done");
  });

  it("stajı olmayan öğrenci için adım yok", () => {
    expect(stepForStatus(data.steps, null)).toBeNull();
  });

  it("hiçbir adıma bağlanmamış durum için adım yok", () => {
    expect(stepForStatus([{ number: 1, statuses: [] }], "DRAFT")).toBeNull();
  });
});

describe("parseDocumentFilter", () => {
  it("geçerli parametreler", () => {
    expect(parseDocumentFilter({ tur: "yaz", ucret: "evet" })).toEqual({ kind: "SUMMER", paid: true });
    expect(parseDocumentFilter({ tur: "donem", ucret: "hayir" })).toEqual({ kind: "TERM", paid: false });
  });

  it("geçersiz ya da eksik parametre yok sayılır", () => {
    expect(parseDocumentFilter({ tur: "xyz", ucret: "belki" })).toEqual({ kind: null, paid: null });
    expect(parseDocumentFilter({})).toEqual({ kind: null, paid: null });
  });
});

describe("filterDocuments (GR-05)", () => {
  const names = (kind: "SUMMER" | "TERM" | null, paid: boolean | null) =>
    filterDocuments(data.documents, { kind, paid }).map((d) => d.shortName);

  it("ücretsiz yaz stajı: EK-1 var; EK-1A, EK-2, EK-3 yok", () => {
    const list = names("SUMMER", false);
    expect(list).toContain("EK-1");
    expect(list).not.toContain("EK-1A");
    expect(list).not.toContain("EK-2");
    expect(list).not.toContain("EK-3");
    expect(list).toContain("Sicil fişi");
  });

  it("ücretli dönem içi staj: EK-1A, EK-2, EK-3 var; EK-1 yok", () => {
    const list = names("TERM", true);
    expect(list).toEqual(expect.arrayContaining(["EK-1A", "EK-2", "EK-3"]));
    expect(list).not.toContain("EK-1");
  });

  it("filtresiz: bütün evraklar", () => {
    expect(names(null, null)).toHaveLength(data.documents.length);
  });
});

describe("periodText", () => {
  it("ay-gün ayarını Türkçe yazar", () => {
    expect(periodText({ start: "06-01", end: "07-15" })).toBe("1 Haziran – 15 Temmuz");
  });
});

describe("stepNotice (öğrenciye süreç iletisi)", () => {
  it("adım, tamamlanma ve başvurusuzluk iletileri", () => {
    expect(stepNotice(9, "COMMISSION_REVIEW")).toBe("Şu an 9. adımdasın.");
    expect(stepNotice("done", "APPROVED")).toBe("Staj sürecin tamamlandı.");
    expect(stepNotice(null, null)).toBe("Henüz bir staj başvurun yok; süreç 1. adımdan başlar.");
  });

  it("stajı var ama durumu hiçbir adıma bağlı değilse 'başvurun yok' demez", () => {
    expect(stepNotice(null, "DRAFT")).toBe("Başvurunun durumu: Taslak.");
  });
});

describe("sürecin bölümleri (ana sayfa ve Bilgi Merkezi)", () => {
  const steps = Array.from({ length: 18 }, (_, i) => ({ number: i + 1 }));
  it("adımlar dört bölüme ayrılır; sonradan eklenen adım son bölüme girer", () => {
    expect(stepPhases(steps).map((p) => [p.name, p.steps[0].number, p.steps.at(-1)?.number])).toEqual([
      ["Hazırlık", 1, 7], ["Başvuru", 8, 10], ["Staj", 11, 16], ["Teslim", 17, 18],
    ]);
  });
  it("adımı olmayan bölüm gösterilmez", () => {
    expect(stepPhases([{ number: 9 }]).map((p) => p.name)).toEqual(["Başvuru"]);
  });
});
