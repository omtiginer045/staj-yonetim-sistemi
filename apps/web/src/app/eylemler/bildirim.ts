"use server";
// Bildirim tercihleri, okundu işareti ve Telegram bağlama (GR-70, GR-72; CLAUDE.md "Bildirimler").
import { refresh } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/kayit-defteri";
import { botConfig, telegramLinkUrl } from "@/lib/telegram";
import { expiresAt, hashToken, newToken } from "@/lib/token";
import { requireActionUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

/** E-posta (bütün roller) ve Telegram (yalnızca bağlı öğrenci) açık/kapalı. Site içi bildirim kapatılamaz. */
export async function bildirimTercihleriniKaydet(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT", "COMMISSION", "ADVISOR"]);
  const me = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { telegramChatId: true } });
  const email = formData.get("email") === "on";
  const telegram = user.role === "STUDENT" && Boolean(me.telegramChatId) && formData.get("telegram") === "on";
  await prisma.user.update({ where: { id: user.id }, data: { emailNotifications: email, telegramNotifications: telegram } });
  await audit(user.id, "bildirim.tercih", { type: "user", id: user.id }, { email, telegram });
  refresh();
  return { ok: true, message: "Bildirim tercihleriniz kaydedildi." };
}

export async function tumunuOkunduSay(): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT", "COMMISSION", "ADVISOR"]);
  await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  refresh();
  return { ok: true };
}

/** Telegram bağlama bağlantısı: 15 dakika geçerli, tek kullanımlık; önceki kullanılmamış kodlar silinir. */
export async function telegramBaglantisiAl(): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const config = botConfig();
  if (!config) return { message: "Telegram botu bu ortamda ayarlanmamış." };
  const code = newToken();
  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { userId: user.id, purpose: "TELEGRAM_LINK", usedAt: null } }),
    prisma.verificationToken.create({ data: { userId: user.id, purpose: "TELEGRAM_LINK", tokenHash: hashToken(code), expiresAt: expiresAt("TELEGRAM_LINK") } }),
  ]);
  await audit(user.id, "telegram.kod_uretildi", { type: "user", id: user.id });
  return { ok: true, url: telegramLinkUrl(config.username, code), message: "Bağlantı 15 dakika geçerli. Telegram'da açıp Başlat'a (Start) basın." };
}

export async function telegramBaglantisiniKaldir(): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  await prisma.user.update({ where: { id: user.id }, data: { telegramChatId: null, telegramNotifications: false } });
  await audit(user.id, "telegram.baglanti_kaldirildi", { type: "user", id: user.id }, { reason: "profil" });
  refresh();
  return { ok: true, message: "Telegram bağlantısı kaldırıldı." };
}
