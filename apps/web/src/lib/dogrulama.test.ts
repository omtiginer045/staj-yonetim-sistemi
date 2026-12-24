import { describe, expect, it } from "vitest";
import {
  announcementSchema,
  applicationSchema,
  infoSettingsSchema,
  infoStepSchema,
  isStudentEmail,
  loginSchema,
  passwordProblem,
  registerSchema,
  splitLines,
  staffSchema,
  studentNumberProblem,
} from "./dogrulama";

const TODAY = new Date("2026-12-18T12:00:00Z");

describe("öğrenci e-postası", () => {
  it.each(["ali.veli@ogr.balikesir.edu.tr", "  ALI@OGR.BALIKESIR.EDU.TR "])("kabul: %s", (email) => {
    expect(isStudentEmail(email)).toBe(true);
  });
  it.each([
    "ali@balikesir.edu.tr", // personel alanı
    "ali@ogr.balikesir.edu.tr.example.com",
    "ali@sahte-ogr.balikesir.edu.tr",
    "a@b@ogr.balikesir.edu.tr",
    "@ogr.balikesir.edu.tr",
    "ali veli@ogr.balikesir.edu.tr",
    "ali@gmail.com",
  ])("red: %s", (email) => {
    expect(isStudentEmail(email)).toBe(false);
  });
});

describe("öğrenci numarası (denetim kuralları madde 1)", () => {
  it("kural belgesindeki doğru örnek", () => expect(studentNumberProblem("202313709045", TODAY)).toBeNull());
  it("kural belgesindeki yanlış örnek: giriş yılı 2012", () => expect(studentNumberProblem("201213709045", TODAY)).toMatch(/2015/));
  it("gelecek yıl", () => expect(studentNumberProblem("202713709045", TODAY)).toMatch(/2026/));
  it.each(["20231370904", "2023137090455", "202313708045", "2023-13709045", ""])("biçim: %s", (value) => {
    expect(studentNumberProblem(value, TODAY)).toMatch(/12 haneli/);
  });
});

describe("şifre", () => {
  it("geçerli", () => expect(passwordProblem("staj2026guvenli")).toBeNull());
  it("kısa", () => expect(passwordProblem("abc123")).toMatch(/10 karakter/));
  it("rakamsız", () => expect(passwordProblem("yalnizcaharfler")).toMatch(/rakam/));
  it("harfsiz", () => expect(passwordProblem("12345678901")).toMatch(/harf/));
  it("Türkçe harf sayılır", () => expect(passwordProblem("çğıöşü12345")).toBeNull());
});

describe("kayıt şeması", () => {
  const valid = {
    name: "Elif Yıldırım",
    email: "Elif.Yildirim@ogr.balikesir.edu.tr",
    studentNumber: "202313709045",
    advisorId: "danisman-1",
    password: "staj2026guvenli",
    passwordAgain: "staj2026guvenli",
  };
  it("geçerli kayıt, e-posta küçük harfe çevrilir", () => {
    const parsed = registerSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.email).toBe("elif.yildirim@ogr.balikesir.edu.tr");
  });
  it("şifreler aynı değil", () => {
    const parsed = registerSchema.safeParse({ ...valid, passwordAgain: "baska2026sifre" });
    expect(parsed.error?.issues.map((i) => i.path[0])).toEqual(["passwordAgain"]);
  });
  it("danışman seçilmemiş", () => {
    const parsed = registerSchema.safeParse({ ...valid, advisorId: "" });
    expect(parsed.error?.issues[0].message).toMatch(/Danışman/);
  });
  it("üniversite dışı e-posta", () => {
    const parsed = registerSchema.safeParse({ ...valid, email: "elif@gmail.com" });
    expect(parsed.error?.issues[0].message).toMatch(/ogr\.balikesir\.edu\.tr/);
  });
});

describe("diğer şemalar", () => {
  it("giriş: boş şifre", () => expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false));
  it("personel: öğrenci rolü komisyon tarafından açılamaz", () => {
    expect(staffSchema.safeParse({ name: "Dr. Ali Veli", email: "ali@example.com", role: "STUDENT" }).success).toBe(false);
    expect(staffSchema.safeParse({ name: "Dr. Ali Veli", email: "ali@example.com", role: "ADVISOR" }).success).toBe(true);
  });
});

describe("Bilgi Merkezi formları (GR-03, GR-07)", () => {
  it("splitLines kırpar ve boş satırları atar", () => {
    expect(splitLines("a\n\n  b  \r\n \n")).toEqual(["a", "b"]);
  });

  const step = {
    stepId: "x", tag: "Takvim", title: "Başvuru tarih aralığı", description: "Başvuru dönemi içinde yapılmalıdır.",
    actions: "Birinci\n\nİkinci", warnings: "", statuses: ["DRAFT", "AI_CHECK"],
  };

  it("adım: yapılacaklar satırlara bölünür, durumlar listelenir", () => {
    const parsed = infoStepSchema.parse(step);
    expect(parsed.actions).toEqual(["Birinci", "İkinci"]);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.statuses).toEqual(["DRAFT", "AI_CHECK"]);
  });

  it("adım: bilinmeyen durum ve kısa başlık reddedilir", () => {
    expect(infoStepSchema.safeParse({ ...step, statuses: ["YOK"] }).success).toBe(false);
    expect(infoStepSchema.safeParse({ ...step, title: "ab" }).success).toBe(false);
  });

  it("duyuru: başlık ve metin gerekli", () => {
    expect(announcementSchema.safeParse({ title: "Teslim tarihi", body: "30 Ekim" }).success).toBe(true);
    expect(announcementSchema.safeParse({ title: "", body: "30 Ekim" }).success).toBe(false);
  });

  const settings = { summerStart: "06-01", summerEnd: "07-15", termLastDay: "10", yonerge: "https://baunwebapi.balikesir.edu.tr/y.pdf", elKitabi: "https://baunwebapi.balikesir.edu.tr/e.pdf" };

  it("ayarlar: geçerli değerler", () => {
    expect(infoSettingsSchema.parse(settings)).toEqual({ ...settings, termLastDay: 10, logbookDeadline: "" });
    expect(infoSettingsSchema.parse({ ...settings, logbookDeadline: "2027-10-29" }).logbookDeadline).toBe("2027-10-29");
    expect(infoSettingsSchema.safeParse({ ...settings, logbookDeadline: "2027-02-30" }).success).toBe(false);
  });

  it("ayarlar: takvimde olmayan gün, ters dönem, 28'den büyük gün ve http adresi reddedilir", () => {
    expect(infoSettingsSchema.safeParse({ ...settings, summerStart: "02-30" }).success).toBe(false);
    expect(infoSettingsSchema.safeParse({ ...settings, summerStart: "08-01" }).success).toBe(false);
    expect(infoSettingsSchema.safeParse({ ...settings, termLastDay: "31" }).success).toBe(false);
    expect(infoSettingsSchema.safeParse({ ...settings, yonerge: "http://baunwebapi.balikesir.edu.tr/y.pdf" }).success).toBe(false);
  });

  it("ayarlar: kaynak adresi yalnızca balikesir.edu.tr ve alt alan adlarından olabilir", () => {
    const at = (yonerge: string) => infoSettingsSchema.safeParse({ ...settings, yonerge }).success;
    expect(at("https://baunwebapi.balikesir.edu.tr/uploads/1737451478850.pdf")).toBe(true);
    expect(at("https://balikesir.edu.tr/y.pdf")).toBe(true);
    expect(at("https://kotu-site.com/y.pdf")).toBe(false);
    expect(at("https://balikesir.edu.tr.kotu-site.com/y.pdf")).toBe(false);
    expect(at("https://kotubalikesir.edu.tr/y.pdf")).toBe(false);
  });
});

describe("Başvuru formu (GR-11, GR-12)", () => {
  const form = {
    kind: "SUMMER", companyName: "Kurgu Yazılım A.Ş.", companyCity: "Balıkesir", companyPhone: "0266 000 12 34",
    companyEmail: "ik@kurgu.example.com", engineerName: "Ahmet Karaca", engineerTitle: "Yazılım Mühendisi",
    startDate: "2026-08-03", endDate: "2026-08-28",
  };

  it("geçerli form; işaretsiz kutular false", () => {
    const parsed = applicationSchema.parse({ ...form, paid: "on" });
    expect(parsed).toMatchObject({ kind: "SUMMER", paid: true, abroad: false, saturdayWork: false, companyEmail: "ik@kurgu.example.com" });
  });

  it("bitiş başlangıçtan önce olamaz", () => {
    const result = applicationSchema.safeParse({ ...form, endDate: "2026-08-01" });
    expect(result.success).toBe(false);
  });

  it("geçersiz e-posta, kısa telefon ve bilinmeyen tür reddedilir", () => {
    expect(applicationSchema.safeParse({ ...form, companyEmail: "ik@kurgu" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...form, companyPhone: "612 14" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...form, kind: "WINTER" }).success).toBe(false);
  });

  it("takvimde olmayan tarih reddedilir", () => {
    expect(applicationSchema.safeParse({ ...form, startDate: "2026-06-31" }).success).toBe(false);
  });
});
