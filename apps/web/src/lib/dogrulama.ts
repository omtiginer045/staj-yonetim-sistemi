// Form doğrulama kuralları (saf fonksiyonlar ve zod şemaları). Hata mesajları Türkçe.
import { z } from "zod";
import { InternshipStatus } from "../generated/prisma/enums.ts";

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
const email = z.string().trim().max(200).email("Geçerli bir e-posta adresi yaz.").transform(normalizeEmail);
const password = z.string().superRefine((value, ctx) => {
  const problem = passwordProblem(value);
  if (problem) ctx.addIssue({ code: "custom", message: problem });
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Şifreni yaz."),
});

export const registerSchema = z
  .object({
    name,
    email: email.refine(isStudentEmail, `Yalnızca @${STUDENT_EMAIL_DOMAIN} uzantılı e-posta ile kayıt olunabilir.`),
    studentNumber: z.string().trim().superRefine((value, ctx) => {
      const problem = studentNumberProblem(value);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
    advisorId: z.string().min(1, "Danışmanını seç."),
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
  role: z.enum(["COMMISSION", "ADVISOR"], { message: "Rol seç." }),
});

// ── Staj Bilgi Merkezi (GR-03, GR-07) ─────────────────────────────────────────

/** Çok satırlı metin kutusunu listeye çevirir: satırlar kırpılır, boş satırlar atılır. */
export function splitLines(text: string): string[] {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

const lines = (label: string) =>
  z.string().max(4000, `${label} en çok 4000 karakter olabilir.`).transform(splitLines)
    .refine((list) => list.every((line) => line.length <= 300), `${label}: her satır en çok 300 karakter olabilir.`);

export const infoStepSchema = z.object({
  stepId: z.string().min(1),
  tag: z.string().trim().min(1, "Etiket yaz.").max(40, "Etiket en çok 40 karakter olabilir."),
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(150, "Başlık en çok 150 karakter olabilir."),
  description: z.string().trim().min(10, "Açıklama en az 10 karakter olmalı.").max(1000, "Açıklama en çok 1000 karakter olabilir."),
  actions: lines("Yapılacaklar"),
  warnings: lines("Uyarılar"),
  statuses: z.array(z.enum(Object.values(InternshipStatus) as [InternshipStatus, ...InternshipStatus[]])),
});

export const announcementSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(150, "Başlık en çok 150 karakter olabilir."),
  body: z.string().trim().min(3, "Metin en az 3 karakter olmalı.").max(2000, "Metin en çok 2000 karakter olabilir."),
});

/** "MM-DD": takvimde gerçekten olan bir gün (29 Şubat artık yıla göre değişmesin diye kabul edilmez). */
const monthDay = z.string().trim().refine((value) => {
  const match = /^(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Date.UTC(2025, Number(match[1]) - 1, Number(match[2])));
  return date.getUTCMonth() === Number(match[1]) - 1 && date.getUTCDate() === Number(match[2]);
}, "Ay-gün AA-GG biçiminde ve takvimde var olan bir gün olmalı (ör. 06-01).");

/** Kaynak adresleri yalnızca üniversitenin alan adından (sayfaya gömüldükleri için dışarıdan bir sayfa gösterilmesin). */
export const RESOURCE_HOST = "balikesir.edu.tr";

function isUniversityUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === RESOURCE_HOST || url.hostname.endsWith(`.${RESOURCE_HOST}`));
  } catch {
    return false;
  }
}

const httpsUrl = z.string().trim().url("Geçerli bir adres yaz.").refine(isUniversityUrl, `Adres https:// ile başlamalı ve ${RESOURCE_HOST} alan adında olmalı.`);

export const infoSettingsSchema = z
  .object({
    summerStart: monthDay,
    summerEnd: monthDay,
    termLastDay: z.coerce.number().int("Tam sayı yaz.").min(1, "1 ile 28 arasında olmalı.").max(28, "1 ile 28 arasında olmalı (her ayda olan bir gün)."),
    yonerge: httpsUrl,
    elKitabi: httpsUrl,
    logbookDeadline: z.string().trim().default("").refine((v) => v === "" || isIsoDate(v), "Geçerli bir tarih gir ya da boş bırak."),
  })
  .refine((data) => data.summerStart <= data.summerEnd, { path: ["summerEnd"], message: "Yaz başvuru dönemi başlangıçtan sonra bitmeli." });

// ── Staj başvurusu (GR-11, GR-12) ─────────────────────────────────────────────

/** Takvimde var olan YYYY-MM-DD (ör. 2026-06-31 reddedilir). */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const isoDate = (label: string) => z.string().trim().refine(isIsoDate, `${label} geçerli bir tarih olmalı.`);
const checkbox = z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean());
const text = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `${label} en az ${min} karakter olmalı.`).max(max, `${label} en çok ${max} karakter olabilir.`);

export const applicationSchema = z
  .object({
    kind: z.enum(["SUMMER", "TERM"], { message: "Staj türünü seç." }),
    abroad: checkbox,
    paid: checkbox,
    saturdayWork: checkbox,
    companyName: text("Firma adı", 2, 200),
    companyCity: z.string().trim().max(100, "Şehir en çok 100 karakter olabilir.").transform((value) => value || null),
    companyPhone: z.string().trim().refine((value) => value.replace(/\D/g, "").length >= 10 && value.replace(/\D/g, "").length <= 15,
      "Firma telefonu alan koduyla birlikte en az 10 haneli olmalı."),
    companyEmail: z.string().trim().max(200).email("Geçerli bir firma e-postası yaz.").transform(normalizeEmail),
    engineerName: text("Sorumlu mühendisin adı", 3, 100),
    engineerTitle: text("Sorumlu mühendisin unvanı", 2, 100),
    startDate: isoDate("Başlangıç tarihi"),
    endDate: isoDate("Bitiş tarihi"),
  })
  .refine((data) => data.startDate <= data.endDate, { path: ["endDate"], message: "Bitiş tarihi başlangıçtan önce olamaz." });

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
