// Bildirim kanalları (CLAUDE.md "Bildirimler"): her kanal ayrı bir bağdaştırıcıdır. Site içi bildirim
// (InAppChannel) her zaman yazılır; e-posta ve Telegram kullanıcının tercihine ve ortama göre gönderilir.
// Bir kanalın hatası ötekini etkilemez: deliverAll her kanalı ayrı dener, sonucu ayrı kaydeder.
import type { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db.ts";
import { isSmtpConfigured, notificationMail, sendMail } from "../eposta.ts";
import { appUrl } from "../ortam.ts";
import { botConfig, sendTelegramMessage, unlinkChat, type BotConfig } from "../telegram.ts";
import type { BuiltNotification, Recipient } from "./sablonlar.ts";

export type ChannelName = "EMAIL" | "TELEGRAM";
export type DeliveryOutcome = { status: "SENT" | "FAILED" | "SKIPPED"; detail: string | null };
export type OutgoingMessage = { recipient: Recipient; title: string; body: string; link: string | null };

export interface ExternalChannel {
  readonly name: ChannelName;
  /** null: bu kanal bu alıcı için geçerli değil (kayıt yazılmaz). */
  deliver(message: OutgoingMessage): Promise<DeliveryOutcome | null>;
}

export const SKIP_REASONS = {
  demoEmail: "Demo ortamı: e-posta gönderilmez.",
  emailOff: "E-posta bildirimleri kapalı.",
  smtpMissing: "SMTP ayarlanmamış (SMTP_URL).",
  telegramOff: "Telegram bildirimleri kapalı.",
  botMissing: "Telegram botu ayarlanmamış.",
} as const;

/** E-posta gönderilecek mi? null: gönder. Demo birimi e-posta almaz (CLAUDE.md "Giriş"). */
export function emailSkipReason(r: Recipient, smtpConfigured: boolean): string | null {
  if (r.unitIsDemo) return SKIP_REASONS.demoEmail;
  if (!r.emailNotifications) return SKIP_REASONS.emailOff;
  if (!smtpConfigured) return SKIP_REASONS.smtpMissing;
  return null;
}

/** "n/a": kanal bu alıcı için yok (öğrenci değil ya da bağlı değil). Demoda Telegram açıktır (rapor 10, karar 4). */
export function telegramDecision(r: Recipient, botConfigured: boolean): "n/a" | "send" | string {
  if (r.role !== "STUDENT" || !r.telegramChatId) return "n/a";
  if (!r.telegramNotifications) return SKIP_REASONS.telegramOff;
  if (!botConfigured) return SKIP_REASONS.botMissing;
  return "send";
}

export function telegramText(m: { title: string; body: string; link: string | null }, base: string): string {
  return `${m.title}\n\n${m.body}${m.link ? `\n\n${base.replace(/\/$/, "")}${m.link}` : ""}`;
}

export class EmailChannel implements ExternalChannel {
  readonly name = "EMAIL" as const;
  async deliver(m: OutgoingMessage): Promise<DeliveryOutcome> {
    const skip = emailSkipReason(m.recipient, isSmtpConfigured());
    if (skip) return { status: "SKIPPED", detail: skip };
    const sent = await sendMail(notificationMail(m.recipient.email, m.recipient.name, m, appUrl()));
    return sent ? { status: "SENT", detail: null } : { status: "FAILED", detail: "SMTP gönderimi başarısız (ayrıntı sunucu logunda)." };
  }
}

export class TelegramChannel implements ExternalChannel {
  readonly name = "TELEGRAM" as const;
  private readonly config: BotConfig | null;
  constructor(config: BotConfig | null = botConfig()) {
    this.config = config; // parametre özelliği değil: Node'un tür ayıklaması desteklemez
  }
  async deliver(m: OutgoingMessage): Promise<DeliveryOutcome | null> {
    const decision = telegramDecision(m.recipient, Boolean(this.config));
    if (decision === "n/a") return null;
    if (decision !== "send") return { status: "SKIPPED", detail: decision };
    const chatId = m.recipient.telegramChatId!;
    const result = await sendTelegramMessage(this.config!, chatId, telegramText(m, appUrl()));
    if (result.ok) return { status: "SENT", detail: null };
    console.error(`[bildirim] Telegram gönderilemedi (${result.status}): ${result.description}`);
    if (result.status === 403) {
      await unlinkChat(chatId, "bot engellendi");
      return { status: "FAILED", detail: "Bot engellenmiş; Telegram bağlantısı kaldırıldı." };
    }
    return { status: "FAILED", detail: `Telegram hatası (${result.status}).` };
  }
}

export function defaultChannels(): ExternalChannel[] {
  return [new EmailChannel(), new TelegramChannel()];
}

/** InAppChannel: site içi bildirim. Aynı olay iki kez işlenirse ikinci kayıt açılmaz (eventId + userId benzersiz). */
export const InAppChannel = {
  async store(eventId: string, internshipId: string | null, n: BuiltNotification) {
    return prisma.notification.upsert({
      where: { eventId_userId: { eventId, userId: n.recipient.id } },
      create: { eventId, internshipId, userId: n.recipient.id, title: n.title, body: n.body, link: n.link },
      update: {},
      select: { id: true, deliveries: { select: { channel: true } } },
    });
  },
};

type DeliveryRow = { notificationId: string; channel: ChannelName } & DeliveryOutcome;

/**
 * Bildirimi dış kanallara gönderir. Kanallar birbirini beklemez ve birinin hatası (istisna dahil) ötekini
 * etkilemez. Daha önce kaydı olan kanal atlanır (olay yeniden işlenirse ikinci gönderim olmaz).
 */
export async function deliverAll(
  notificationId: string,
  message: OutgoingMessage,
  channels: ExternalChannel[],
  alreadyDone: ChannelName[],
  save: (row: DeliveryRow) => Promise<unknown> = saveDelivery,
): Promise<DeliveryRow[]> {
  const pending = channels.filter((c) => !alreadyDone.includes(c.name));
  const settled = await Promise.allSettled(
    pending.map(async (channel) => {
      let outcome: DeliveryOutcome | null;
      try {
        outcome = await channel.deliver(message);
      } catch (error) {
        console.error(`[bildirim] ${channel.name} kanalı hata verdi:`, error instanceof Error ? error.message : error);
        outcome = { status: "FAILED", detail: "Kanal hata verdi (ayrıntı sunucu logunda)." };
      }
      if (!outcome) return null;
      const row: DeliveryRow = { notificationId, channel: channel.name, ...outcome };
      await save(row);
      return row;
    }),
  );
  const rows: DeliveryRow[] = [];
  for (const s of settled) {
    if (s.status === "fulfilled" && s.value) rows.push(s.value);
    if (s.status === "rejected") console.error("[bildirim] gönderim kaydı yazılamadı:", s.reason);
  }
  return rows;
}

async function saveDelivery(row: DeliveryRow) {
  const data: Prisma.NotificationDeliveryUncheckedCreateInput = row;
  await prisma.notificationDelivery.upsert({
    where: { notificationId_channel: { notificationId: row.notificationId, channel: row.channel } },
    create: data,
    update: {},
  });
}
