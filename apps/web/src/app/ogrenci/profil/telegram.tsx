"use client";
// Profil: Telegram bağlama ve bağlantıyı kaldırma (GR-72).
import { useState } from "react";
import { telegramBaglantisiAl, telegramBaglantisiniKaldir } from "@/app/eylemler/bildirim";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

/** Bağlantıdaki bot adı ve kod: bağlantı Telegram'da doğru sohbeti açmazsa elle gönderilecek mesaj için. */
function manualStart(url: string): { bot: string; command: string } | null {
  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get("start");
    return code ? { bot: parsed.pathname.replace(/^\//, ""), command: `/start ${code}` } : null;
  } catch {
    return null;
  }
}

function ManualStart({ bot, command }: { bot: string; command: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
      <p>
        Bağlantı Telegram&apos;da botun sohbetini açmazsa: Telegram&apos;da <span className="font-semibold">@{bot}</span>&apos;u arayın ve şu
        mesajı gönderin.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code className="break-all rounded bg-white px-2 py-1 font-mono text-xs text-slate-900 select-all">{command}</code>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(command).then(() => setCopied(true))}
          className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
      </div>
    </div>
  );
}

/** Profil: "Telegram'ı bağla" → t.me/<bot>?start=<kod> bağlantısı (15 dakika). */
export function TelegramLink() {
  const [state, action, key] = useFormAction(telegramBaglantisiAl);
  const manual = state.url ? manualStart(state.url) : null;
  return (
    <form key={key} action={action} className="space-y-3">
      {state.url ? (
        <a
          href={state.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700"
        >
          Telegram&apos;da aç
        </a>
      ) : (
        <SubmitButton>Telegram&apos;ı bağla</SubmitButton>
      )}
      <ResultMessage state={state} />
      {manual && <ManualStart {...manual} />}
    </form>
  );
}

export function TelegramUnlink() {
  const [state, action, key] = useFormAction(telegramBaglantisiniKaldir);
  return (
    <form key={key} action={action} className="space-y-3">
      <SubmitButton variant="danger">Bağlantıyı kaldır</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
