// Hesap token'ları: oluşturma, e-postayla gönderme, kullanma.
import type { TokenPurpose } from "../generated/prisma/enums.ts";
import { prisma } from "./db.ts";
import { sendMail, setPasswordMail, verifyEmailMail } from "./eposta.ts";
import { appUrl } from "./ortam.ts";
import { expiresAt, hashToken, newToken, tokenLink, tokenState, type TokenState } from "./token.ts";

/** Kullanıcının bu amaçla açık token'larını geçersiz kılar ve yenisini oluşturur; düz token'ı döndürür. */
export async function issueToken(userId: string, purpose: TokenPurpose): Promise<string> {
  const token = newToken();
  await prisma.$transaction([
    prisma.verificationToken.updateMany({ where: { userId, purpose, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.verificationToken.create({
      data: { userId, purpose, tokenHash: hashToken(token), expiresAt: expiresAt(purpose) },
    }),
  ]);
  return token;
}

export async function sendVerificationEmail(user: { id: string; name: string; email: string }): Promise<boolean> {
  const token = await issueToken(user.id, "EMAIL_VERIFY");
  return sendMail(verifyEmailMail(user.email, user.name, tokenLink(appUrl(), "/dogrula", token)));
}

export async function sendSetPasswordEmail(
  user: { id: string; name: string; email: string },
  invited: boolean,
): Promise<boolean> {
  const token = await issueToken(user.id, "SET_PASSWORD");
  return sendMail(setPasswordMail(user.email, user.name, tokenLink(appUrl(), "/sifre-belirle", token), invited));
}

export type TokenLookup =
  | { state: "gecerli"; id: string; userId: string; userName: string }
  | { state: Exclude<TokenState, "gecerli"> | "yok" };

export async function findToken(token: string, purpose: TokenPurpose): Promise<TokenLookup> {
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { name: true, isActive: true } } },
  });
  if (!record || record.purpose !== purpose || !record.user.isActive) return { state: "yok" };
  const state = tokenState(record);
  return state === "gecerli" ? { state, id: record.id, userId: record.userId, userName: record.user.name } : { state };
}

export function tokenProblem(state: TokenLookup["state"]): string {
  switch (state) {
    case "kullanilmis":
      return "Bu bağlantı daha önce kullanılmış.";
    case "suresi-dolmus":
      return "Bu bağlantının süresi dolmuş. Yeni bir bağlantı isteyin.";
    default:
      return "Bağlantı geçersiz.";
  }
}
