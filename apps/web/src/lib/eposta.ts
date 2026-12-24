// E-posta gönderimi (Nodemailer, SMTP). Yerelde Mailpit (docker compose), yayında SMTP_URL.
// Hesap e-postaları ve bildirim e-postaları (EmailChannel, src/lib/bildirim/kanallar.ts) buradan gider.
import nodemailer from "nodemailer";

export type Mail = {
  to: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

let transport: nodemailer.Transporter | null = null;

function getTransport(): nodemailer.Transporter | null {
  const url = process.env.SMTP_URL;
  if (!url) return null;
  transport ??= nodemailer.createTransport(url);
  return transport;
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_URL);
}

/** E-postayı gönderir; SMTP tanımlı değilse ya da gönderim başarısızsa false döner ve hata loglanır. */
export async function sendMail(mail: Mail): Promise<boolean> {
  const transporter = getTransport();
  if (!transporter) {
    console.warn(`[eposta] SMTP_URL tanımlı değil; "${mail.subject}" gönderilmedi.`);
    return false;
  }
  try {
    await transporter.sendMail({ from: process.env.MAIL_FROM ?? "Staj Yönetim Sistemi <noreply@localhost>", ...mail });
    return true;
  } catch (error) {
    console.error(`[eposta] "${mail.subject}" gönderilemedi:`, error instanceof Error ? error.message : error);
    return false;
  }
}

export function verifyEmailMail(to: string, name: string, link: string): Mail {
  return {
    to,
    subject: "Staj Yönetim Sistemi: e-posta adresini doğrula",
    text: `Merhaba ${name},\n\nKaydını tamamlamak için aşağıdaki bağlantıyı aç (24 saat geçerlidir):\n\n${link}\n\nBu kaydı sen yapmadıysan bu e-postayı dikkate alma.\n`,
  };
}

export function setPasswordMail(to: string, name: string, link: string, invited: boolean): Mail {
  const intro = invited
    ? "Staj Yönetim Sistemi'nde senin için bir hesap açıldı. Şifreni belirlemek için"
    : "Şifreni yenilemek için";
  return {
    to,
    subject: invited ? "Staj Yönetim Sistemi: hesabın açıldı" : "Staj Yönetim Sistemi: şifre yenileme",
    text: `Merhaba ${name},\n\n${intro} aşağıdaki bağlantıyı aç (48 saat geçerlidir):\n\n${link}\n\nBu isteği sen yapmadıysan bu e-postayı dikkate alma.\n`,
  };
}

/** Bildirim e-postası (GR-70). Demoda gönderilmez ama aynı metin /bildirimler'de önizlenir. */
export function notificationMail(
  to: string,
  name: string,
  notification: { title: string; body: string; link: string | null },
  appUrl: string,
): Mail {
  const base = appUrl.replace(/\/$/, "");
  const link = notification.link ? `\n\nAyrıntılar: ${base}${notification.link}` : "";
  return {
    to,
    subject: `Staj Yönetim Sistemi: ${notification.title}`,
    text: `Merhaba ${name},\n\n${notification.body}${link}\n\nBildirim tercihlerini ${base}/bildirimler sayfasından değiştirebilirsin.\n`,
  };
}
