import { describe, expect, it } from "vitest";
import { approveProblem, dispatchFileName, dispatchProblem, filterCondition, officeSheet, OFFICE_COLUMNS, parseListQuery, rejectProblem, pipelineStages, decisionBadge, type OfficeRow } from "./komisyon";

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

describe("aşama şeridi (komisyon paneli)", () => {
  it("yol sırasıyla, taslak yok; komisyon onayı bekleyen ve onaylı olarak ayrılır", () => {
    const rows = pipelineStages({ DRAFT: 4, COMMISSION_REVIEW: 5, TRANSFERRED: 2, GRADE_PENDING: 1, LOGBOOK_REVIEW: 1 }, { approved: 3 });
    expect(rows.map((r) => [r.filter, r.count])).toEqual([
      ["denetimde", 0], ["duzeltme", 0], ["bekleyen", 2], ["onayli", 3], ["buro", 0], ["sgk", 0], ["stajda", 0],
      ["defter-bekleniyor", 0], ["defter", 1], ["sicil", 0], ["aktarilacak", 0], ["aktarildi", 3],
    ]);
  });
  it("iş bekleyen aşama yalnızca kayıt varsa renklenir", () => {
    const tone = (counts: Parameters<typeof pipelineStages>[0], approved = 0) =>
      Object.fromEntries(pipelineStages(counts, { approved }).map((r) => [r.filter, r.tone]));
    expect(tone({})).toMatchObject({ bekleyen: "idle", onayli: "idle", aktarildi: "idle" });
    expect(tone({ COMMISSION_REVIEW: 2, NEEDS_FIX: 1, SENT_TO_OFFICE: 1, TRANSFERRED: 1 }, 1))
      .toMatchObject({ bekleyen: "decide", onayli: "act", duzeltme: "fix", buro: "idle", aktarildi: "done" });
  });
});

describe("karar listesindeki etiket", () => {
  const app = { status: "COMMISSION_REVIEW" as const, hasObjection: false, check: { rulesetDefined: true, passed: 25, wrong: 0 }, logbook: null };
  const log = { ...app, status: "LOGBOOK_REVIEW" as const, check: null };
  it("başvuru", () => {
    expect(decisionBadge(app)).toEqual({ text: "25 madde doğru", tone: "ok" });
    expect(decisionBadge({ ...app, hasObjection: true, check: { rulesetDefined: true, passed: 23, wrong: 2 } })).toEqual({ text: "İtirazlı, 2 madde", tone: "fix" });
    expect(decisionBadge({ ...app, check: { rulesetDefined: false, passed: 0, wrong: 1 } })).toEqual({ text: "Elle incelenecek", tone: "wait" });
    expect(decisionBadge({ ...app, check: null })).toEqual({ text: "Denetim sonucu yok", tone: "wait" });
  });
  it("defter", () => {
    expect(decisionBadge({ ...log, logbook: { problems: 0 } })).toEqual({ text: "Kontroller tamam", tone: "ok" });
    expect(decisionBadge({ ...log, logbook: { problems: 2 } })).toEqual({ text: "2 kontrolde sorun", tone: "fix" });
    expect(decisionBadge(log)).toEqual({ text: "Denetim sonucu yok", tone: "wait" });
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
    expect(rejectProblem(ok, "Kaşe okunmuyor, yeniden tarat.", ["EK1"], ["EK1"])).toBeNull();
    expect(rejectProblem(ok, "kısa", ["EK1"], ["EK1"])).toContain("en az 10");
    expect(rejectProblem(ok, "Kaşe okunmuyor, yeniden tarat.", [], ["EK1"])).toContain("en az bir evrak");
    expect(rejectProblem(ok, "Kaşe okunmuyor, yeniden tarat.", ["EK2"], ["EK1"])).toContain("istenmiyor");
    expect(rejectProblem({ status: "SENT_TO_OFFICE" }, "Kaşe okunmuyor, yeniden tarat.", ["EK1"], ["EK1"])).not.toBeNull();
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
