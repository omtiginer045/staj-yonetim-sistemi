// Telegram webhook (GR-72). Telegram, setWebhook'ta verilen gizli değeri X-Telegram-Bot-Api-Secret-Token
// başlığıyla gönderir; başlığı tutmayan istek reddedilir. Kurulum: npm run telegram:webhook (yayın adresine).
import { botConfig, handleUpdate, isValidWebhookSecret } from "@/lib/telegram";

export async function POST(request: Request): Promise<Response> {
  const config = botConfig();
  if (!config?.secret) return new Response("Telegram ayarlanmamış", { status: 404 });
  if (!isValidWebhookSecret(config.secret, request.headers.get("x-telegram-bot-api-secret-token"))) {
    return new Response("Yetkisiz", { status: 401 });
  }
  let update: unknown;
  try {
    update = await request.json();
  } catch {
    return new Response("Geçersiz istek", { status: 400 });
  }
  try {
    await handleUpdate(config, update);
  } catch (error) {
    // 200 dönülür: Telegram aynı güncellemeyi tekrar tekrar göndermesin. Hata loglanır.
    console.error("[telegram] güncelleme işlenemedi:", error instanceof Error ? error.message : error);
  }
  return Response.json({ ok: true });
}
