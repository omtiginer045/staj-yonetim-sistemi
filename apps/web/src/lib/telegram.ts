// Telegram Bot API (GR-72, CLAUDE.md "Bildirimler"). Yeni bağımlılık yok: istekler düz fetch ile gider.
// Bağlama: öğrenci profilinde tek kullanımlık kodlu bağlantı (t.me/<bot>?start=<kod>, 15 dakika) → bot /start <kod>
// mesajını alır → chat_id hesaba yazılır. Kod veritabanında yalnızca SHA-256 özetiyle durur.
// Güncellemeler yayında webhook'la (/api/telegram), yerelde `npm run telegram:dinle` ile (long polling) gelir.
import { timingSafeEqual } from "node:crypto";
import { prisma } from "./db.ts";
import { audit } from "./kayit-defteri.ts";
import { hashToken, tokenState } from "./token.ts";

export type BotConfig = { token: string; username: string; secret: string | null };

/** Bot ayarlı değilse null: Telegram kanalı gönderimi atlar, profilde bağlama düğmesi görünmez. */
export function botConfig(): BotConfig | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const username = process.env.TELEGRAM_BOT_USERNAME;
  if (!token || !username) return null;
  return { token, username: username.replace(/^@/, ""), secret: process.env.TELEGRAM_WEBHOOK_SECRET || null };
}

export function telegramLinkUrl(username: string, code: string): string {
  return `https://t.me/${username}?start=${encodeURIComponent(code)}`;
}

/** Webhook isteğindeki X-Telegram-Bot-Api-Secret-Token başlığı (sabit zamanlı karşılaştırma). */
export function isValidWebhookSecret(expected: string | null, received: string | null): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type ParsedUpdate = { chatId: string; command: "start" | "stop" | "other"; argument: string | null };

/** Bot'a gelen güncellemeden özel sohbet mesajını ayıklar. Grup mesajları ve başka türler yok sayılır. */
export function parseUpdate(update: unknown): ParsedUpdate | null {
  if (!update || typeof update !== "object") return null;
  const message = (update as { message?: unknown }).message;
  if (!message || typeof message !== "object") return null;
  const chat = (message as { chat?: { id?: unknown; type?: unknown } }).chat;
  if (!chat || chat.type !== "private" || (typeof chat.id !== "number" && typeof chat.id !== "string")) return null;
  const text = (message as { text?: unknown }).text;
  const chatId = String(chat.id);
  if (typeof text !== "string") return { chatId, command: "other", argument: null };
  const match = /^\/(start|stop)(?:@\w+)?(?:\s+(\S+))?\s*$/.exec(text.trim());
  if (!match) return { chatId, command: "other", argument: null };
  return { chatId, command: match[1] as "start" | "stop", argument: match[2] ?? null };
}

export type SendResult = { ok: true } | { ok: false; status: number; description: string };

export async function sendTelegramMessage(config: BotConfig, chatId: string, text: string): Promise<SendResult> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4000), link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return { ok: true };
    const data = (await response.json().catch(() => ({}))) as { description?: string };
    return { ok: false, status: response.status, description: data.description ?? response.statusText };
  } catch (error) {
    return { ok: false, status: 0, description: error instanceof Error ? error.message : "istek başarısız" };
  }
}

/** Sohbetin bağlantısını kaldırır (öğrenci /stop yazdı ya da botu engelledi). */
export async function unlinkChat(chatId: string, reason: string): Promise<void> {
  const users = await prisma.user.findMany({ where: { telegramChatId: chatId }, select: { id: true } });
  if (!users.length) return;
  await prisma.user.updateMany({ where: { telegramChatId: chatId }, data: { telegramChatId: null, telegramNotifications: false } });
  for (const u of users) await audit(u.id, "telegram.baglanti_kaldirildi", { type: "user", id: u.id }, { reason });
}

const REPLIES = {
  linked: (name: string) => `Merhaba ${name}, Staj Yönetim Sistemi hesabınız bağlandı. Başvurunuzla ilgili bildirimler artık buraya da gelecek. Kapatmak için /stop yazın.`,
  invalid: "Bu bağlantı geçersiz ya da süresi dolmuş (15 dakika). Profil sayfanızdan yeni bir bağlantı alın.",
  hello: "Bu bot Staj Yönetim Sistemi bildirimlerini gönderir. Hesabınızı bağlamak için sitede Profil → Telegram'ı bağla düğmesini kullanın.",
  stopped: "Telegram bildirimleri kapatıldı ve hesabınızın bağlantısı kaldırıldı.",
};

/** Bir güncellemeyi işler ve gerekirse sohbete cevap yazar. Webhook ve yerel dinleyici bunu çağırır. */
export async function handleUpdate(config: BotConfig, update: unknown): Promise<void> {
  const parsed = parseUpdate(update);
  if (!parsed) return;
  const reply = (text: string) => sendTelegramMessage(config, parsed.chatId, text);

  if (parsed.command === "stop") {
    await unlinkChat(parsed.chatId, "öğrenci /stop yazdı");
    await reply(REPLIES.stopped);
    return;
  }
  if (parsed.command !== "start" || !parsed.argument) {
    await reply(REPLIES.hello);
    return;
  }

  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash: hashToken(parsed.argument) },
    include: { user: { select: { id: true, name: true, role: true, isActive: true } } },
  });
  if (!record || record.purpose !== "TELEGRAM_LINK" || tokenState(record) !== "gecerli" || !record.user.isActive || record.user.role !== "STUDENT") {
    await reply(REPLIES.invalid);
    return;
  }
  const used = await prisma.$transaction(async (tx) => {
    const { count } = await tx.verificationToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
    if (count !== 1) return false;
    // Bir sohbet tek hesaba bağlıdır: başka bir hesaba bağlıysa oradan alınır.
    await tx.user.updateMany({ where: { telegramChatId: parsed.chatId, id: { not: record.userId } }, data: { telegramChatId: null, telegramNotifications: false } });
    await tx.user.update({ where: { id: record.userId }, data: { telegramChatId: parsed.chatId, telegramNotifications: true } });
    return true;
  });
  if (!used) {
    await reply(REPLIES.invalid);
    return;
  }
  await audit(record.userId, "telegram.baglandi", { type: "user", id: record.userId });
  await reply(REPLIES.linked(record.user.name));
}
