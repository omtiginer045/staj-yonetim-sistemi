"use server";
// Giriş, kayıt, e-posta doğrulama ve şifre eylemleri.
import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";
import type { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { fieldErrors, loginSchema, normalizeEmail, registerSchema, setPasswordSchema } from "@/lib/dogrulama";
import { findToken, sendSetPasswordEmail, sendVerificationEmail, tokenProblem } from "@/lib/hesap";
import { audit } from "@/lib/kayit-defteri";
import { DEMO_UNIT, isDemoMode, isRegistrationEnabled, MAIN_UNIT } from "@/lib/ortam";
import { hashPassword } from "@/lib/sifre";
import { HOME_BY_ROLE } from "@/lib/yetki";
import { formValues, type ActionState } from "./durum";

export async function girisYap(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["email"]);
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  try {
    await signIn("credentials", { ...parsed.data, redirectTo: "/panel" });
    return {};
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === "dogrulanmamis") {
      return {
        message: "E-posta adresiniz henüz doğrulanmadı. Gelen kutunuzdaki bağlantıyı açın ya da yeni bağlantı isteyin.",
        unverifiedEmail: parsed.data.email,
        values,
      };
    }
    if (error instanceof AuthError) return { message: "E-posta ya da şifre yanlış.", values };
    throw error; // başarılı girişte yönlendirme (NEXT_REDIRECT) buradan geçer
  }
}

export async function demoGiris(formData: FormData): Promise<void> {
  if (!isDemoMode()) return;
  const role = String(formData.get("role")) as Role;
  if (!(role in HOME_BY_ROLE)) return;
  await signIn("demo", { role, redirectTo: HOME_BY_ROLE[role] });
}

export async function cikisYap(): Promise<void> {
  await signOut({ redirectTo: "/" });
}

export async function kayitOl(_: ActionState, formData: FormData): Promise<ActionState> {
  if (!isRegistrationEnabled()) return { message: "Öğrenci kaydı şu an kapalı. Demo hesaplarıyla deneyebilirsiniz." };
  const values = formValues(formData, ["name", "email", "studentNumber", "advisorId"]);
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const data = parsed.data;

  const unit = await prisma.unit.findUnique({ where: { shortName: MAIN_UNIT } });
  const advisor = unit
    ? await prisma.user.findFirst({ where: { id: data.advisorId, unitId: unit.id, role: "ADVISOR", isActive: true } })
    : null;
  if (!unit || !advisor) return { errors: { advisorId: "Danışman listeden seçilmeli." }, values };

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: data.email }, { studentNumber: data.studentNumber }] },
    select: { email: true },
  });
  if (existing) {
    const field = existing.email === data.email ? "email" : "studentNumber";
    const message = field === "email" ? "Bu e-posta adresiyle zaten bir hesap var." : "Bu öğrenci numarasıyla zaten bir hesap var.";
    return { errors: { [field]: message }, values };
  }

  const user = await prisma.user.create({
    data: {
      unitId: unit.id, role: "STUDENT", name: data.name, email: data.email, studentNumber: data.studentNumber,
      advisorId: advisor.id, passwordHash: await hashPassword(data.password),
    },
  });
  await prisma.advisorChange.create({ data: { studentId: user.id, newAdvisorId: advisor.id, changedById: user.id } });
  await audit(user.id, "kayit", { type: "user", id: user.id });
  const sent = await sendVerificationEmail(user);
  return {
    ok: true,
    message: sent
      ? `Kaydınız alındı. ${data.email} adresine gönderilen bağlantıyla e-postanızı doğrulayın.`
      : "Kaydınız alındı, ama doğrulama e-postası gönderilemedi. Giriş sayfasından yeni bağlantı isteyebilirsiniz.",
  };
}

/** Hesabın var olup olmadığını belli etmez: her durumda aynı cevap. */
export async function dogrulamaTekrarGonder(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive && !user.emailVerifiedAt && user.passwordHash) await sendVerificationEmail(user);
  return { ok: true, message: "Hesap doğrulanmamışsa yeni bir doğrulama bağlantısı gönderildi." };
}

export async function epostaDogrula(_: ActionState, formData: FormData): Promise<ActionState> {
  const token = String(formData.get("token") ?? "");
  const found = await findToken(token, "EMAIL_VERIFY");
  if (found.state !== "gecerli") return { message: tokenProblem(found.state) };
  await prisma.$transaction([
    prisma.verificationToken.update({ where: { id: found.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: found.userId }, data: { emailVerifiedAt: new Date() } }),
  ]);
  await audit(found.userId, "eposta.dogrulandi", { type: "user", id: found.userId });
  return { ok: true, message: "E-posta adresiniz doğrulandı. Artık giriş yapabilirsiniz." };
}

export async function sifreBelirle(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = setPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const found = await findToken(parsed.data.token, "SET_PASSWORD");
  if (found.state !== "gecerli") return { message: tokenProblem(found.state) };
  const now = new Date();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: found.userId }, select: { emailVerifiedAt: true } });
  await prisma.$transaction([
    prisma.verificationToken.update({ where: { id: found.id }, data: { usedAt: now } }),
    // Bağlantı e-postaya gittiği için adresin sahibi doğrulanmış olur.
    prisma.user.update({
      where: { id: found.userId },
      data: { passwordHash: await hashPassword(parsed.data.password), emailVerifiedAt: user.emailVerifiedAt ?? now },
    }),
  ]);
  await audit(found.userId, "sifre.belirlendi", { type: "user", id: found.userId });
  return { ok: true, message: "Şifreniz kaydedildi. Artık giriş yapabilirsiniz." };
}

/** Hesabın var olup olmadığını belli etmez. Demo hesaplarına bağlantı gönderilmez. */
export async function sifremiUnuttum(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const user = await prisma.user.findUnique({ where: { email }, include: { unit: { select: { shortName: true } } } });
  if (user && user.isActive && user.unit.shortName !== DEMO_UNIT) {
    await sendSetPasswordEmail(user, !user.passwordHash);
    await audit(user.id, "sifre.yenileme_istendi", { type: "user", id: user.id });
  }
  return { ok: true, message: "Bu adresle bir hesap varsa şifre belirleme bağlantısı gönderildi." };
}
