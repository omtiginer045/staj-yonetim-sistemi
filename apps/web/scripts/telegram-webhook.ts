// Telegram webhook'unu kurar: Telegram güncellemeleri APP_URL/api/telegram adresine gönderir.
// Yayın botu için bir kez, yayın ortam değişkenleriyle çalıştırılır (rapor 10). Gizli değerler yazdırılmaz.
//   npm run telegram:webhook          → kur
//   npm run telegram:webhook -- --sil → kaldır (yerelde aynı botla dinlemek gerekirse)
import { botConfig } from "../src/lib/telegram.ts";

const config = botConfig();
if (!config) throw new Error("TELEGRAM_BOT_TOKEN ve TELEGRAM_BOT_USERNAME tanımlı olmalı.");
const api = (method: string) => `https://api.telegram.org/bot${config.token}/${method}`;

async function call(method: string, body: Record<string, unknown> = {}) {
  const response = await fetch(api(method), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json()) as { ok: boolean; description?: string; result?: unknown };
  if (!data.ok) throw new Error(`${method}: ${data.description ?? response.status}`);
  return data.result;
}

if (process.argv.includes("--sil")) {
  await call("deleteWebhook");
  console.log(`@${config.username}: webhook kaldırıldı.`);
} else {
  if (!config.secret) throw new Error("TELEGRAM_WEBHOOK_SECRET tanımlı olmalı.");
  const base = process.env.APP_URL;
  if (!base?.startsWith("https://")) throw new Error("APP_URL https ile başlayan yayın adresi olmalı (Telegram yalnızca https'e gönderir).");
  const url = `${base.replace(/\/$/, "")}/api/telegram`;
  await call("setWebhook", { url, secret_token: config.secret, allowed_updates: ["message"], drop_pending_updates: true });
  const info = (await call("getWebhookInfo")) as { url: string; pending_update_count: number; last_error_message?: string };
  console.log(`@${config.username}: webhook ${info.url} (bekleyen ${info.pending_update_count})${info.last_error_message ? `, son hata: ${info.last_error_message}` : ""}`);
}
