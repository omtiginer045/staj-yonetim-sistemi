// Yerel geliştirme: Telegram güncellemelerini long polling ile alır ve webhook'la aynı işleyiciye verir
// (localhost'a webhook gelemez). Geliştirme botuyla kullanılır; webhook'u kurulu bot (yayın botu) burada çalışmaz.
//   npm run telegram:dinle   (Ctrl+C ile durur)
import { botConfig, handleUpdate } from "../src/lib/telegram.ts";

const config = botConfig();
if (!config) throw new Error("TELEGRAM_BOT_TOKEN ve TELEGRAM_BOT_USERNAME tanımlı olmalı (.env.local).");

let offset = 0;
console.log(`@${config.username} dinleniyor… (Ctrl+C ile durdurun)`);
for (;;) {
  const response = await fetch(`https://api.telegram.org/bot${config.token}/getUpdates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offset, timeout: 30, allowed_updates: ["message"] }),
    signal: AbortSignal.timeout(40_000),
  }).catch((error: unknown) => {
    console.error("[telegram] istek başarısız:", error instanceof Error ? error.message : error);
    return null;
  });
  if (!response) {
    await new Promise((r) => setTimeout(r, 3000));
    continue;
  }
  const data = (await response.json()) as { ok: boolean; description?: string; result?: { update_id: number }[] };
  if (!data.ok) {
    if (response.status === 409) throw new Error("Bu botun webhook'u kurulu (yayın botu). Yerelde geliştirme botunu kullanın ya da `npm run telegram:webhook -- --sil`.");
    throw new Error(`getUpdates: ${data.description ?? response.status}`);
  }
  for (const update of data.result ?? []) {
    offset = update.update_id + 1;
    try {
      await handleUpdate(config, update);
      console.log(`[telegram] güncelleme ${update.update_id} işlendi`);
    } catch (error) {
      console.error(`[telegram] güncelleme ${update.update_id} işlenemedi:`, error instanceof Error ? error.message : error);
    }
  }
}
