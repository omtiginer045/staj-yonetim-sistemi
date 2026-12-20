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
    subject: "Staj Yönetim Sistemi: e-posta adresinizi doğrulayın",
    text: `Merhaba ${name},\n\nKaydınızı tamamlamak için aşağıdaki bağlantıyı açın (24 saat geçerlidir):\n\n${link}\n\nBu kaydı siz yapmadıysanız bu e-postayı dikkate almayın.\n`,
  };
}

export function setPasswordMail(to: string, name: string, link: string, invited: boolean): Mail {
  const intro = invited
    ? "Staj Yönetim Sistemi'nde sizin için bir hesap açıldı. Şifrenizi belirlemek için"
    : "Şifrenizi yenilemek için";
  return {
    to,
    subject: invited ? "Staj Yönetim Sistemi: hesabınız açıldı" : "Staj Yönetim Sistemi: şifre yenileme",
    text: `Merhaba ${name},\n\n${intro} aşağıdaki bağlantıyı açın (48 saat geçerlidir):\n\n${link}\n\nBu isteği siz yapmadıysanız bu e-postayı dikkate almayın.\n`,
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
    text: `Merhaba ${name},\n\n${notification.body}${link}\n\nBildirim tercihlerinizi ${base}/bildirimler sayfasından değiştirebilirsiniz.\n`,
  };
}
