import { describe, expect, it } from "vitest";
import {
  isStudentEmail,
  loginSchema,
  passwordProblem,
  registerSchema,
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
