import { describe, expect, it } from "vitest";
import { approveProblem, dispatchFileName, dispatchProblem, filterCondition, officeSheet, OFFICE_COLUMNS, parseListQuery, rejectProblem, type OfficeRow } from "./komisyon";

describe("liste sorgusu (GR-20)", () => {
  it("varsayılan: onay bekleyen", () => {
    expect(parseListQuery({})).toEqual({ filter: "bekleyen", kind: null, from: null, to: null, search: "" });
  });
  it("geçerli değerler alınır, geçersizler atılır", () => {
    expect(parseListQuery({ durum: "itirazli", tur: "TERM", baslangic: "2027-07-01", bitis: "x", ara: "  Ayşe " }))
      .toEqual({ filter: "itirazli", kind: "TERM", from: "2027-07-01", to: null, search: "Ayşe" });
    expect(parseListQuery({ durum: "yok", tur: "X" })).toMatchObject({ filter: "bekleyen", kind: null });
  });
  it("filtre koşulları", () => {
    expect(filterCondition("onayli")).toEqual({ status: "COMMISSION_REVIEW", approvedAt: { not: null } });
    expect(filterCondition("bekleyen")).toEqual({ status: "COMMISSION_REVIEW", approvedAt: null });
    expect(filterCondition("hepsi")).toEqual({ status: { not: "DRAFT" } });
  });
});

describe("onay ve ret (GR-22)", () => {
  it("yalnızca incelemedeki, onaysız başvuru onaylanır", () => {
    expect(approveProblem({ status: "COMMISSION_REVIEW", approvedAt: null })).toBeNull();
    expect(approveProblem({ status: "COMMISSION_REVIEW", approvedAt: new Date() })).toBe("Başvuru zaten onaylı.");
    expect(approveProblem({ status: "NEEDS_FIX", approvedAt: null })).not.toBeNull();
  });
  it("ret: gerekçe ve evrak seçimi zorunlu, evrak istenenlerden olmalı", () => {
    const ok = { status: "COMMISSION_REVIEW" as const };
    expect(rejectProblem(ok, "Kaşe okunmuyor, yeniden taratın.", ["EK1"], ["EK1"])).toBeNull();
    expect(rejectProblem(ok, "kısa", ["EK1"], ["EK1"])).toContain("en az 10");
    expect(rejectProblem(ok, "Kaşe okunmuyor, yeniden taratın.", [], ["EK1"])).toContain("en az bir evrak");
    expect(rejectProblem(ok, "Kaşe okunmuyor, yeniden taratın.", ["EK2"], ["EK1"])).toContain("istenmiyor");
    expect(rejectProblem({ status: "SENT_TO_OFFICE" }, "Kaşe okunmuyor, yeniden taratın.", ["EK1"], ["EK1"])).not.toBeNull();
  });
});

describe("staj bürosuna gönderim (GR-23, GR-24)", () => {
  const approved = (id: string) => ({ id, status: "COMMISSION_REVIEW" as const, approvedAt: new Date() });
  const mail = { method: "eposta" as const, email: "buro@example.com" };
  it("onaylı ve gönderilmemişler gönderilir", () => {
    expect(dispatchProblem(["a", "b"], [approved("a"), approved("b")], mail)).toBeNull();
  });
  it("seçim boş, eksik ya da onaysız", () => {
    expect(dispatchProblem([], [], mail)).toContain("en az bir");
    expect(dispatchProblem(["a", "b"], [approved("a")], mail)).toContain("bulunamadı");
    expect(dispatchProblem(["a"], [{ id: "a", status: "COMMISSION_REVIEW", approvedAt: null }], mail)).toContain("onaylı");
    expect(dispatchProblem(["a"], [{ ...approved("a"), status: "SENT_TO_OFFICE" }], mail)).toContain("onaylı");
  });
  it("e-posta yönteminde adres gerekli; indirme yönteminde gerekmez", () => {
    expect(dispatchProblem(["a"], [approved("a")], { method: "eposta", email: null })).toContain("ayarlanmamış");
    expect(dispatchProblem(["a"], [approved("a")], { method: "indir", email: null })).toBeNull();
  });
  it("Excel satırları: başlık, numaraya göre sıra, E/H, tarih biçimi", () => {
    const row = (n: string, name: string): OfficeRow => ({
      studentNumber: n, studentName: name, studentEmail: `${n}@ogr.example.com`, kind: "SUMMER", abroad: false, paid: true,
      companyName: "Kurgu Yazılım", companyCity: "Balıkesir", companyPhone: "0266 612 14 00", companyEmail: "ik@kurgu.example.com",
      engineerName: "Ali Veli", engineerTitle: "Yazılım Mühendisi", startDate: "2027-07-05", endDate: "2027-07-30", workdays: 20,
      saturdayWork: false, approvedAt: new Date("2027-06-01T21:30:00Z"),
    });
    const sheet = officeSheet([row("202213709002", "Ziya"), row("202113709001", "Ayşe")]);
    expect(sheet[0]).toEqual(OFFICE_COLUMNS.map(([t]) => t));
    expect(sheet[1].slice(0, 3)).toEqual([1, "202113709001", "Ayşe"]);
    expect(sheet[2][0]).toBe(2);
    expect(sheet[1].slice(4, 7)).toEqual(["Yaz", "Yurt içi", "E"]);
    expect(sheet[1].slice(13, 18)).toEqual(["05.07.2027", "30.07.2027", 20, "H", "02.06.2027"]); // onay: TR saatiyle ertesi gün
    expect(sheet[1]).toHaveLength(OFFICE_COLUMNS.length);
  });
  it("dosya adı", () => {
    expect(dispatchFileName("2027-06-03", 12)).toBe("staj-burosu-2027-06-03-12-ogrenci.xlsx");
  });
});
