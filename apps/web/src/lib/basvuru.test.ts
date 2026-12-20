import { describe, expect, it } from "vitest";
import {
  applicationWindow,
  formMismatches,
  hasActiveApplication,
  lockedFieldsProblem,
  missingDocuments,
  objectionProblem,
  parseTrDate,
  prefillFromSample,
  requiredDocuments,
  resubmissionProblem,
  statusAfterCheck,
} from "./basvuru";
import { resubmitRoute, reuploadableDocuments } from "./basvuru";

describe("requiredDocuments (GR-13)", () => {
  it("yaz stajı EK-1, dönem içi EK-1A; ücretli stajda EK-2 ve EK-3 de", () => {
    expect(requiredDocuments("SUMMER", false)).toEqual(["EK1"]);
    expect(requiredDocuments("TERM", false)).toEqual(["EK1A"]);
    expect(requiredDocuments("SUMMER", true)).toEqual(["EK1", "EK2", "EK3"]);
  });

  it("eksik evraklar", () => {
    expect(missingDocuments(["EK1", "EK2", "EK3"], ["EK2", "EK1"])).toEqual(["EK3"]);
    expect(missingDocuments(["EK1"], ["EK1"])).toEqual([]);
  });
});

describe("applicationWindow (GR-10)", () => {
  const settings = { summer: { start: "06-01", end: "07-15" }, termLastDay: 10 };

  it("yaz dönemi 1 Haziran – 15 Temmuz (ikisi de dahil)", () => {
    expect(applicationWindow(settings, "SUMMER", "2026-06-01").open).toBe(true);
    expect(applicationWindow(settings, "SUMMER", "2026-07-15").open).toBe(true);
    expect(applicationWindow(settings, "SUMMER", "2026-07-16").open).toBe(false);
    expect(applicationWindow(settings, "SUMMER", "2026-12-20").text).toContain("1 Haziran – 15 Temmuz");
  });

  it("dönem içi her ayın 10'una kadar (10 dahil)", () => {
    expect(applicationWindow(settings, "TERM", "2026-11-10").open).toBe(true);
    expect(applicationWindow(settings, "TERM", "2026-11-11").open).toBe(false);
  });
});

describe("statusAfterCheck (GR-15)", () => {
  it("bütün maddeler doğru → komisyon onayı", () => {
    expect(statusAfterCheck({ rulesetDefined: true, items: [{ passed: true }, { passed: true }] })).toBe("COMMISSION_REVIEW");
  });

  it("tek bir yanlış madde → düzeltme bekleniyor", () => {
    expect(statusAfterCheck({ rulesetDefined: true, items: [{ passed: true }, { passed: false }] })).toBe("NEEDS_FIX");
  });

  it("EK-1A (kural seti tanımlı değil) reddedilmez, komisyon elle inceler", () => {
    expect(statusAfterCheck({ rulesetDefined: false, items: [{ passed: false }] })).toBe("COMMISSION_REVIEW");
  });
});

describe("objectionProblem (GR-16)", () => {
  it("her yanlış maddeye en az 10 karakterlik gerekçe gerekir", () => {
    expect(objectionProblem([7, 19], { 7: "Firma numarası doğru, 444 ile başlıyor.", 19: "Kaşe ıslak, tarama kalitesi düşük." })).toBeNull();
    expect(objectionProblem([7, 19], { 7: "Firma numarası doğru, 444 ile başlıyor." })).toContain("Madde 19");
    expect(objectionProblem([7], { 7: "kısa" })).toContain("Madde 7");
  });

  it("yanlış madde yoksa itiraz edilemez", () => {
    expect(objectionProblem([], {})).not.toBeNull();
  });
});

describe("formMismatches (GR-18)", () => {
  const form = {
    studentNumber: "202313709901", studentName: "Elif Yıldırım", companyName: "Kurgu Yazılım A.Ş.",
    startDate: "2026-08-03", endDate: "2026-08-28",
  };
  const read = { ogrenci_no: "202313709901", ad_soyad: "ELİF YILDIRIM", firma: "kurgu  yazılım a.ş.", baslangic: "2026-08-03", bitis: "2026-08-28" };

  it("büyük/küçük harf ve boşluk farkı uyarı değildir", () => {
    expect(formMismatches(form, read)).toEqual([]);
  });

  it("farklı değerler uyarı olur", () => {
    const warnings = formMismatches(form, { ...read, ogrenci_no: "202313709902", bitis: "2026-08-27" });
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain("öğrenci numarası");
    expect(warnings[1]).toContain("bitiş");
  });

  it("modelin okuyamadığı alan karşılaştırılmaz", () => {
    expect(formMismatches(form, { ...read, firma: null, baslangic: null })).toEqual([]);
  });
});

describe("parseTrDate (demo örneğinden form doldurma)", () => {
  it.each([
    ["03.08.2026", "2026-08-03"], ["3/8/2026", "2026-08-03"], ["03-08-26", "2026-08-03"],
    ["3 Ağustos 2026", "2026-08-03"], ["31.06.2026", null], ["", null], [null, null],
  ] as const)("%j → %j", (text, expected) => {
    expect(parseTrDate(text)).toBe(expected);
  });
});

describe("prefillFromSample", () => {
  it("örnek belgenin alanlarından form değerleri", () => {
    expect(prefillFromSample({
      company_name: "Kurgu Yazılım A.Ş.", company_phones: ["0266 000 12 34"], company_email: "ik@kurgu.example.com",
      start_date: "03.08.2026", end_date: "28.08.2026", saturday_work: "Evet", paid: "H", abroad: "H",
      authority_name: "Ahmet Karaca", authority_title: "Müdür",
    })).toEqual({
      companyName: "Kurgu Yazılım A.Ş.", companyPhone: "0266 000 12 34", companyEmail: "ik@kurgu.example.com",
      startDate: "2026-08-03", endDate: "2026-08-28", saturdayWork: true, abroad: false,
      engineerName: "Ahmet Karaca", engineerTitle: "Müdür",
    });
  });

  it("boş ya da okunamayan alanlar boş kalır", () => {
    expect(prefillFromSample({ company_name: null, start_date: "31.06.2026" })).toMatchObject({ companyName: null, startDate: null, saturdayWork: false });
  });
});

describe("gözden geçirme bulguları", () => {
  it("gönderilmiş başvuruda staj türü ve ücret değiştirilemez (GR-17: yalnızca ana form yüklenebildiği için)", () => {
    const sent = { submittedAt: new Date(), kind: "SUMMER", paid: false };
    expect(lockedFieldsProblem(sent, { kind: "SUMMER", paid: false })).toBeNull();
    expect(lockedFieldsProblem(sent, { kind: "TERM", paid: false })).toContain("staj türü");
    expect(lockedFieldsProblem(sent, { kind: "SUMMER", paid: true })).toContain("ücret");
    expect(lockedFieldsProblem({ ...sent, submittedAt: null }, { kind: "TERM", paid: true })).toBeNull();
  });

  it("düzeltmede denetlenmiş belge yeniden gönderilemez; yalnızca hata alan deneme tekrarlanabilir", () => {
    expect(resubmissionProblem(null, { checked: true })).toBeNull(); // ilk gönderim
    expect(resubmissionProblem(new Date(), { checked: true })).toContain("yeni");
    expect(resubmissionProblem(new Date(), { checked: false })).toBeNull();
  });

  it("tamamlanmamış herhangi bir staj yeni başvuruyu engeller", () => {
    expect(hasActiveApplication([])).toBe(false);
    expect(hasActiveApplication(["TRANSFERRED", "GRADE_PENDING"])).toBe(false);
    expect(hasActiveApplication(["APPROVED", "COMMISSION_REVIEW"])).toBe(true);
    expect(hasActiveApplication(["DRAFT"])).toBe(true);
  });
});

describe("düzeltme sonrası yeniden gönderim (GR-17, rapor 11)", () => {
  const t0 = new Date("2027-06-10T10:00:00Z");
  const before = new Date("2027-06-09T10:00:00Z");
  const after = new Date("2027-06-11T10:00:00Z");
  const base = { submittedAt: before, rejectedAt: null as Date | null, fixDocuments: [] as string[], kind: "SUMMER" as const, paid: true };

  it("yeniden yüklenebilecek evraklar", () => {
    expect(reuploadableDocuments({ ...base, submittedAt: null })).toEqual(["EK1", "EK2", "EK3"]);
    expect(reuploadableDocuments(base)).toEqual(["EK1"]);
    expect(reuploadableDocuments({ ...base, rejectedAt: t0, fixDocuments: ["EK2", "EK3"] })).toEqual(["EK2", "EK3"]);
  });
  it("yapay zekâ reddi: yeni ana form → denetim; aynı belge → engel", () => {
    expect(resubmitRoute(base, [{ kind: "EK1", createdAt: after, checked: false }])).toEqual({ route: "AI_CHECK" });
    expect(resubmitRoute(base, [{ kind: "EK1", createdAt: before, checked: true }])).toHaveProperty("problem");
  });
  it("komisyon reddi: ana form dışındaki evrak yüklendiyse doğrudan komisyona", () => {
    const rejected = { ...base, rejectedAt: t0, fixDocuments: ["EK2"] };
    expect(resubmitRoute(rejected, [{ kind: "EK1", createdAt: before, checked: true }, { kind: "EK2", createdAt: after, checked: false }]))
      .toEqual({ route: "COMMISSION_REVIEW" });
  });
  it("komisyon reddi: istenen evrak retten sonra yüklenmediyse engel", () => {
    const rejected = { ...base, rejectedAt: t0, fixDocuments: ["EK2"] };
    const r = resubmitRoute(rejected, [{ kind: "EK1", createdAt: before, checked: true }, { kind: "EK2", createdAt: before, checked: false }]);
    expect(r).toEqual({ problem: "Komisyonun istediği evrakları yeniden yükleyin: EK-2 İşsizlik Fonu Katkısı Bilgi Formu." });
  });
  it("komisyon reddi ana formu da istediyse denetim tekrar çalışır", () => {
    const rejected = { ...base, rejectedAt: t0, fixDocuments: ["EK1"] };
    expect(resubmitRoute(rejected, [{ kind: "EK1", createdAt: after, checked: false }])).toEqual({ route: "AI_CHECK" });
  });
});
