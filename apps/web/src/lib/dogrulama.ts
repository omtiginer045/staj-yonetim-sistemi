// Form doğrulama kuralları (saf fonksiyonlar ve zod şemaları). Hata mesajları Türkçe.
import { z } from "zod";

export const STUDENT_EMAIL_DOMAIN = "ogr.balikesir.edu.tr";
export const FIRST_ENTRY_YEAR = 2015; // denetim kuralları madde 1 ile aynı
export const MIN_PASSWORD_LENGTH = 10;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isStudentEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  const at = normalized.lastIndexOf("@");
  return at > 0 && normalized.indexOf("@") === at && normalized.slice(at + 1) === STUDENT_EMAIL_DOMAIN && !/\s/.test(normalized);
}

/** Öğrenci numarası: YYYY13709NNN, giriş yılı 2015 ile bu yıl arasında (denetim kuralları madde 1). */
export function studentNumberProblem(value: string, today = new Date()): string | null {
  const text = value.trim();
  const match = /^(\d{4})13709\d{3}$/.exec(text);
  if (!match) return "Öğrenci numarası 12 haneli olmalı ve YYYY13709NNN biçiminde yazılmalı.";
  const year = Number(match[1]);
  if (year < FIRST_ENTRY_YEAR || year > today.getFullYear()) {
    return `Öğrenci numarasındaki giriş yılı ${FIRST_ENTRY_YEAR} ile ${today.getFullYear()} arasında olmalı.`;
  }
  return null;
}

export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`;
  if (password.length > 200) return "Şifre en çok 200 karakter olabilir.";
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password) || !/\d/.test(password)) return "Şifre en az bir harf ve bir rakam içermeli.";
  return null;
}

const name = z.string().trim().min(3, "Ad soyad en az 3 karakter olmalı.").max(100, "Ad soyad en çok 100 karakter olabilir.");
const email = z.string().trim().max(200).email("Geçerli bir e-posta adresi yazın.").transform(normalizeEmail);
const password = z.string().superRefine((value, ctx) => {
  const problem = passwordProblem(value);
  if (problem) ctx.addIssue({ code: "custom", message: problem });
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Şifrenizi yazın."),
});

export const registerSchema = z
  .object({
    name,
    email: email.refine(isStudentEmail, `Yalnızca @${STUDENT_EMAIL_DOMAIN} uzantılı e-posta ile kayıt olunabilir.`),
    studentNumber: z.string().trim().superRefine((value, ctx) => {
      const problem = studentNumberProblem(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
    advisorId: z.string().min(1, "Danışmanınızı seçin."),
    password,
    passwordAgain: z.string(),
  })
  .refine((data) => data.password === data.passwordAgain, { path: ["passwordAgain"], message: "Şifreler aynı değil." });

export const setPasswordSchema = z
  .object({ token: z.string().min(1), password, passwordAgain: z.string() })
  .refine((data) => data.password === data.passwordAgain, { path: ["passwordAgain"], message: "Şifreler aynı değil." });

export const staffSchema = z.object({
  name,
  email,
  role: z.enum(["COMMISSION", "ADVISOR"], { message: "Rol seçin." }),
});

export type FieldErrors = Record<string, string>;

/** zod hatalarını alan → ilk mesaj biçimine çevirir (formda alanın altında gösterilir). */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    out[key] ??= issue.message;
  }
  return out;
}
