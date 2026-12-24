"use client";
// Sohbet paneli (GR-60…GR-67). Geniş ekranda sağ altta kart, telefonda tam ekran. Panel ilk açılışta son soruları
// getirir ve denetim servisini uyandırır; soru sunucu eylemiyle gider, cevap gelene kadar "yazıyor…" görünür.
import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { sohbetGecmisi, soruSor, type ChatMessage } from "@/app/eylemler/sohbet";

const MAX = 500;

const REVIEW_NOTES: Record<string, string> = {
  VERIFIED: "Komisyon bu cevabı doğruladı.",
  CORRECTED: "Komisyon bu cevabı düzeltti:",
  ANSWERED: "Komisyonun cevabı:",
};

function ChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
      <path d="M8.5 10.5h7M8.5 13.5h4.5" />
    </svg>
  );
}

function Answer({ m }: { m: ChatMessage }) {
  const note = REVIEW_NOTES[m.review];
  return (
    <div className="max-w-[90%] space-y-2 rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-ink-800 ring-1 ring-ink-200">
      <p className="whitespace-pre-line">{m.answer}</p>
      {note && (
        <div className="rounded-lg bg-ok-50 px-2.5 py-2 text-ok-900">
          <p className="font-medium">{note}</p>
          {m.review !== "VERIFIED" && m.reviewedAnswer && <p className="mt-1 whitespace-pre-line">{m.reviewedAnswer}</p>}
        </div>
      )}
      {m.sources.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Kaynaklar">
          {m.sources.map((s) => (
            <li key={s.id}>
              {s.href ? (
                s.href.startsWith("/") ? (
                  <Link href={s.href} className="inline-block rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-900 ring-1 ring-brand-200 hover:bg-brand-100">
                    {s.label}
                  </Link>
                ) : (
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-900 ring-1 ring-brand-200 hover:bg-brand-100">
                    {s.label} <span aria-hidden="true">↗</span>
                    <span className="sr-only"> (yeni sekmede açılır)</span>
                  </a>
                )
              ) : (
                <span className="inline-block rounded-full bg-ink-100 px-2.5 py-1 text-xs text-ink-700">{s.label}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ChatPanel({ signedIn, isStudent }: { signedIn: boolean; isStudent: boolean }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const loadedRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function openPanel() {
    setOpen(true);
    if (signedIn && !loadedRef.current) {
      loadedRef.current = true; // geçmiş bir kez getirilir; servis de bu sırada uyanır
      sohbetGecmisi().then((list) => setMessages((current) => [...list, ...current.filter((m) => !list.some((l) => l.id === m.id))])).catch(() => undefined);
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, pendingQuestion, open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function send(event?: FormEvent) {
    event?.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;
    setError(null);
    setPendingQuestion(question);
    setDraft("");
    startTransition(async () => {
      try {
        const result = await soruSor(question);
        if (result.ok) setMessages((list) => [...list, result.message]);
        else {
          setError(result.error);
          setDraft(question);
        }
      } catch {
        setError("Soru gönderilemedi; bağlantını kontrol edip yeniden dene.");
        setDraft(question);
      } finally {
        setPendingQuestion(null);
      }
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) send(event);
  }

  return (
    <>
      {!open && (
        <button
          ref={buttonRef}
          type="button"
          onClick={openPanel}
          className="fixed right-4 bottom-[calc(1rem+var(--bottom-nav,0px))] z-20 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-700 p-3.5 text-sm font-semibold text-white shadow-lg sm:px-4 sm:py-3 hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        >
          <ChatIcon />
          <span className="sr-only sm:not-sr-only">Staj asistanı</span>
        </button>
      )}
      {open && (
        <section
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="fixed inset-0 z-50 flex flex-col bg-ground sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(620px,calc(100dvh-2rem))] sm:w-[400px] sm:rounded-2xl sm:shadow-2xl sm:ring-1 sm:ring-ink-200"
        >
          <header className="flex items-center justify-between gap-2 border-b border-ink-200 bg-white px-4 py-3 sm:rounded-t-2xl">
            <div>
              <h2 id={titleId} className="font-semibold text-ink-900">Staj asistanı</h2>
              <p className="text-xs text-ink-600">Yönerge, el kitabı, Bilgi Merkezi ve akademik takvimden cevaplar</p>
            </div>
            <button type="button" onClick={close} className="inline-flex size-11 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100" aria-label="Sohbeti kapat">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {!signedIn ? (
              <div className="rounded-xl bg-white p-4 text-sm text-ink-800 ring-1 ring-ink-200">
                <p>Soru sormak için giriş yap. Demo öğrenci hesabıyla da deneyebilirsin.</p>
                <Link href="/giris" className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800">Giriş yap</Link>
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-white p-3 text-sm text-ink-700 ring-1 ring-ink-200">
                  <p>Staj süreciyle ilgili sorularını cevaplarım: başvuru, evraklar, tarihler, SGK, defter… Staj dışı soruları cevaplamam.</p>
                  {isStudent && <p className="mt-1">Cevabını bulamadığım soruyu komisyona iletirim. &quot;Başvurum ne durumda?&quot; diye de sorabilirsin.</p>}
                </div>
                {messages.map((m) => (
                  <div key={m.id} className="space-y-2">
                    <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand-700 px-3.5 py-2.5 text-sm whitespace-pre-line text-white">{m.question}</p>
                    <Answer m={m} />
                  </div>
                ))}
                {pendingQuestion && (
                  <div className="space-y-2">
                    <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand-700 px-3.5 py-2.5 text-sm whitespace-pre-line text-white">{pendingQuestion}</p>
                    <p className="w-fit rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-ink-600 ring-1 ring-ink-200">Yazıyor…</p>
                  </div>
                )}
                {error && <p role="alert" className="rounded-lg border border-fix-200 bg-fix-50 px-3 py-2 text-sm text-fix-900">{error}</p>}
              </>
            )}
            <div ref={endRef} />
          </div>

          {signedIn && (
            <form onSubmit={send} className="space-y-2 border-t border-ink-200 bg-white px-4 py-3 sm:rounded-b-2xl">
              <div className="flex items-end gap-2">
                <label htmlFor={`${titleId}-soru`} className="sr-only">Soru</label>
                <textarea
                  id={`${titleId}-soru`}
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
                  onKeyDown={onKeyDown}
                  rows={2}
                  maxLength={MAX}
                  placeholder="Soru yaz…"
                  className="min-h-11 flex-1 resize-none rounded-lg border border-ink-300 px-3 py-2 text-base sm:text-sm focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                />
                <button type="submit" disabled={pending || !draft.trim()} className="inline-flex min-h-11 items-center rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
                  Gönder
                </button>
              </div>
              <p className="text-xs text-ink-500">
                Kişisel bilgi (TC, telefon…) yazma. Cevaplar yapay zekâ ile kaynaklardan üretilir, komisyon inceleyebilir.
                {isStudent && <> Soruların: <Link href="/ogrenci/sorularim" className="underline">Sorularım</Link>.</>}
              </p>
            </form>
          )}
        </section>
      )}
    </>
  );
}
