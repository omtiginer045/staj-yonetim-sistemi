import { describe, expect, it } from "vitest";
import { currentVersion, DEFAULT_FORM_VERSIONS, deactivateProblem, fileKind, headerPayload, parseVersion, versionText, type VersionInfo } from "./form-surumleri";

const EK1: VersionInfo[] = DEFAULT_FORM_VERSIONS["EK-1"].map((v, i) => ({ id: `v${i}`, isActive: true, hasFile: false, ...v }));
const off = (index: number) => EK1.map((v, i) => (i === index ? { ...v, isActive: false } : v));

describe("sürümlerin gösterimi", () => {
  it("güncel sürüm önce, geçerli eskiler sonra; pasifler yazılmaz", () => {
    expect(versionText(EK1)).toBe("Rev. 01 (08.07.2026); Rev. 00 da geçerli");
    expect(versionText(off(0))).toBe("Rev. 01 (08.07.2026)");
    expect(versionText([])).toBeNull();
  });
  it("indirilen sürüm en yeni yürürlükteki", () => {
    expect(currentVersion(EK1)?.label).toBe("Rev. 01");
    expect(currentVersion(off(1))?.label).toBe("Rev. 00");
    expect(currentVersion(EK1.map((v) => ({ ...v, isActive: false })))).toBeUndefined();
  });
});

describe("pasife alma", () => {
  it("EK-1'in son yürürlükteki sürümü pasife alınamaz; diğer evraklarda alınabilir", () => {
    expect(deactivateProblem("EK-1", "v0", EK1)).toBeNull();
    expect(deactivateProblem("EK-1", "v1", off(0))).toContain("en az bir");
    expect(deactivateProblem("EK-2", "x", [{ id: "x", isActive: true }])).toBeNull();
  });
});

describe("denetim isteği", () => {
  it("bütün sürümler gider, pasif işaretli; tarihler GG.AA.YYYY", () => {
    expect(headerPayload(off(0))).toEqual([
      { dokuman_no: "KDYS.FR.0296", ilk_yayin: "19.03.2025", revizyon_tarihi: null, revizyon_no: "00", sayfa_no: "1/1", yururlukte: false },
      { dokuman_no: "KDYS.FR.0296", ilk_yayin: "19.03.2025", revizyon_tarihi: "08.07.2026", revizyon_no: "01", sayfa_no: "1/1", yururlukte: true },
    ]);
  });
  it("yürürlükte sürüm yoksa gönderilmez (servis varsayılanı kullanır)", () => {
    expect(headerPayload([])).toBeUndefined();
    expect(headerPayload(EK1.map((v) => ({ ...v, isActive: false })))).toBeUndefined();
  });
});

describe("yeni sürüm", () => {
  const input = { label: "", publishedOn: "2027-02-01", documentNo: "KDYS.FR.0296", firstIssue: "2025-03-19", revisionDate: "2027-02-01", revisionNo: "02", pageNo: "1/1" };
  it("EK-1'de ad revizyon numarasından gelir ve başlık kutusu zorunludur", () => {
    expect(parseVersion("EK-1", input, EK1)).toEqual({ ok: true, version: { label: "Rev. 02", publishedOn: "2027-02-01", header: { documentNo: "KDYS.FR.0296", firstIssue: "2025-03-19", revisionDate: "2027-02-01", revisionNo: "02", pageNo: "1/1" } } });
    const bad = parseVersion("EK-1", { ...input, documentNo: "", revisionNo: "", pageNo: "bir", firstIssue: "2025-02-30" }, EK1);
    expect(bad.ok || Object.keys(bad.errors).sort()).toEqual(["documentNo", "firstIssue", "pageNo", "revisionNo"]);
  });
  it("aynı sürüm iki kez eklenmez; ilk yayından önce revizyon olmaz", () => {
    const same = parseVersion("EK-1", { ...input, revisionNo: "01" }, EK1);
    expect(same.ok || same.errors.revisionNo).toContain("zaten var");
    const early = parseVersion("EK-1", { ...input, revisionDate: "2024-01-01" }, EK1);
    expect(early.ok || early.errors).toHaveProperty("revisionDate");
  });
  it("diğer evraklarda yalnızca ad zorunlu", () => {
    expect(parseVersion("EK-2", { ...input, label: " 2026 baskısı ", publishedOn: "" }, [])).toEqual({ ok: true, version: { label: "2026 baskısı", publishedOn: null, header: null } });
    expect(parseVersion("EK-2", { ...input, label: "" }, []).ok).toBe(false);
  });
});

it("dosya türü içeriğinden tanınır", () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  expect(fileKind(bytes("%PDF-1.7"), "a.pdf")?.extension).toBe("pdf");
  expect(fileKind(bytes("PK\u0003\u0004..."), "Form.DOCX")?.extension).toBe("docx");
  expect(fileKind(bytes("PK\u0003\u0004..."), "x.zip")).toBeNull();
  expect(fileKind(bytes("<html>"), "a.pdf")).toBeNull();
});
