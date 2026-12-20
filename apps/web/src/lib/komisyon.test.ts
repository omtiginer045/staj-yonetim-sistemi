import { describe, expect, it } from "vitest";
import { approveProblem, dispatchFileName, dispatchProblem, filterCondition, officeSheet, OFFICE_COLUMNS, parseListQuery, rejectProblem, statusDistribution, type OfficeRow } from "./komisyon";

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
  it("aşama süzgeçleri (durum dağılımı)", () => {
    expect(filterCondition("duzeltme")).toEqual({ status: "NEEDS_FIX" });
    expect(filterCondition("denetimde")).toEqual({ status: "AI_CHECK" });
    expect(filterCondition("komisyonda")).toEqual({ status: "COMMISSION_REVIEW" });
    expect(filterCondition("buro")).toEqual({ status: "SENT_TO_OFFICE" });
    expect(filterCondition("sgk")).toEqual({ status: "SGK_CHECK" });
    expect(filterCondition("stajda")).toEqual({ status: "IN_INTERNSHIP" });
    expect(filterCondition("defter-bekleniyor")).toEqual({ status: "LOGBOOK_PENDING" });
    expect(parseListQuery({ durum: "defter-bekleniyor" }).filter).toBe("defter-bekleniyor");
  });
});

describe("durum dağılımı (14. adım)", () => {
  it("aşamalar yol sırasıyla, taslak yok; aktarılanlara not bekleyenler de sayılır", () => {
    const rows = statusDistribution({ DRAFT: 4, COMMISSION_REVIEW: 5, TRANSFERRED: 2, GRADE_PENDING: 1, IN_INTERNSHIP: 10 }, { approved: 3, graded: 1 });
    expect(rows.map((r) => r.status)).toEqual([
      "AI_CHECK", "NEEDS_FIX", "COMMISSION_REVIEW", "SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP",
      "LOGBOOK_PENDING", "LOGBOOK_REVIEW", "RECORD_PENDING", "APPROVED", "TRANSFERRED",
    ]);
    const by = Object.fromEntries(rows.map((r) => [r.status, r]));
    expect(by.TRANSFERRED).toMatchObject({ count: 3, detail: "1 not girildi", name: "Danışmana aktarıldı" });
    expect(by.COMMISSION_REVIEW).toMatchObject({ count: 5, detail: "3 onaylı", percent: 50 });
    expect(by.IN_INTERNSHIP.percent).toBe(100);
    expect(by.AI_CHECK).toMatchObject({ count: 0, detail: null, percent: 0 });
  });
  it("bağlantılar süzülmüş listeye gider", () => {
    const hrefs = Object.fromEntries(statusDistribution({}, { approved: 0, graded: 0 }).map((r) => [r.status, r.href]));
    expect(hrefs).toEqual({
      AI_CHECK: "/komisyon/basvurular?durum=denetimde",
      NEEDS_FIX: "/komisyon/basvurular?durum=duzeltme",
      COMMISSION_REVIEW: "/komisyon/basvurular?durum=komisyonda",
      SENT_TO_OFFICE: "/komisyon/basvurular?durum=buro",
      SGK_CHECK: "/komisyon/basvurular?durum=sgk",
      IN_INTERNSHIP: "/komisyon/basvurular?durum=stajda",
      LOGBOOK_PENDING: "/komisyon/basvurular?durum=defter-bekleniyor",
      LOGBOOK_REVIEW: "/komisyon/basvurular?durum=defter",
      RECORD_PENDING: "/komisyon/basvurular?durum=sicil",
      APPROVED: "/komisyon/basvurular?durum=aktarilacak",
      TRANSFERRED: "/komisyon/basvurular?durum=aktarildi",
    });
  });
  it("hiç staj yokken bütün satırlar 0 ve çubuk 0", () => {
    const rows = statusDistribution({}, { approved: 0, graded: 0 });
    expect(rows.every((r) => r.count === 0 && r.percent === 0 && r.detail === null)).toBe(true);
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
