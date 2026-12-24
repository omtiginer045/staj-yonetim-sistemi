"use client";
// İncelemede belgeler sekmelerle sayfanın içinde açılır (geniş ekran). Yalnızca seçilen belge istenir; her
// görüntüleme sunucuda loglanır (/api/belgeler). Dar ekranda gömülü PDF yerine bağlantılar kullanılır.
import { useState } from "react";

export type ViewerDocument = { id: string; label: string; fileName: string };

export function DocumentViewer({ documents, initial }: { documents: ViewerDocument[]; initial: string }) {
  const [picked, setPicked] = useState(initial);
  const doc = documents.find((d) => d.id === picked) ?? documents[0];
  return (
    <section aria-label="Belgeler" className="flex flex-col gap-3 xl:sticky xl:top-4 xl:h-[calc(100dvh-2rem)]">
      <div className="hidden flex-wrap items-center gap-1.5 xl:flex">
        {documents.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === doc.id}
            onClick={() => setPicked(d.id)}
            className="min-h-10 rounded-lg px-3.5 font-semibold text-ink-700 hover:bg-white/70 aria-pressed:bg-white aria-pressed:text-ink-900"
          >
            {d.label}
          </button>
        ))}
        <a href={`/api/belgeler/${doc.id}`} target="_blank" rel="noopener" className="ml-auto px-2 font-semibold text-brand-800 hover:underline">Yeni sekmede aç</a>
      </div>
      <iframe key={doc.id} src={`/api/belgeler/${doc.id}#navpanes=0&view=FitH`} title={doc.fileName} loading="lazy" className="hidden w-full flex-1 rounded-md bg-white xl:block" />
      <ul className="grid gap-2 sm:grid-cols-2 xl:hidden">
        {documents.map((d) => (
          <li key={d.id}>
            <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="flex min-h-12 items-center justify-between gap-3 rounded-lg bg-white px-4 font-semibold">
              {d.label}
              <span className="text-brand-800">Aç</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
