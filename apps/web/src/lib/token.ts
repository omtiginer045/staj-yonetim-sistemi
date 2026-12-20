// Tek kullanımlık bağlantı token'ları (e-posta doğrulama, şifre belirleme, Telegram bağlama).
// Token'ın kendisi yalnızca e-postadaki bağlantıda bulunur; veritabanında SHA-256 özeti tutulur.
import { createHash, randomBytes } from "node:crypto";

export const TOKEN_LIFETIME_HOURS = { EMAIL_VERIFY: 24, SET_PASSWORD: 48, TELEGRAM_LINK: 0.25 } as const; // Telegram: 15 dakika
export type TokenPurposeName = keyof typeof TOKEN_LIFETIME_HOURS;

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function expiresAt(purpose: TokenPurposeName, now = new Date()): Date {
  return new Date(now.getTime() + TOKEN_LIFETIME_HOURS[purpose] * 3600_000);
}

export type TokenState = "gecerli" | "kullanilmis" | "suresi-dolmus";

export function tokenState(record: { expiresAt: Date; usedAt: Date | null }, now = new Date()): TokenState {
  if (record.usedAt) return "kullanilmis";
  if (record.expiresAt.getTime() <= now.getTime()) return "suresi-dolmus";
  return "gecerli";
}

export function tokenLink(appUrl: string, path: "/dogrula" | "/sifre-belirle", token: string): string {
  return `${appUrl.replace(/\/$/, "")}${path}?token=${encodeURIComponent(token)}`;
}
