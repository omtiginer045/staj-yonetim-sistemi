// Chatbot denetimi (GR-64, GR-65, GR-66; GR-09): cevaplanamayan sorular, incelenmemiş yapay zekâ cevapları, konu dışı
// sayılanlar ve bilgi tabanı. Yalnızca komisyon, yalnızca kendi biriminin soruları.
import Link from "next/link";
import { Suspense } from "react";
import { Card, Loading, PageTitle, ROLE_NAMES } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { ChatSource } from "@/lib/sohbet/sor";
import { formatDateTime } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";
import { ReviewForm } from "./formlar";

const LISTS = {
  "cevaplanamayan": { label: "Cevaplanamayan", where: { outcome: "UNKNOWN", review: "PENDING" } },
  "incelenmemis": { label: "İncelenmemiş cevaplar", where: { outcome: "ANSWERED", review: "PENDING" } },
  "konu-disi": { label: "Konu dışı", where: { outcome: "OFF_TOPIC", review: "PENDING" } },
  "bilgi-tabani": { label: "Bilgi tabanı", where: { inKnowledgeBase: true } },
  "tumu": { label: "Bütün sorular", where: {} },
} satisfies Record<string, { label: string; where: Prisma.ChatQuestionWhereInput }>;

type ListKey = keyof typeof LISTS;

const OUTCOMES: Record<string, string> = {
  ANSWERED: "Yapay zekâ cevapladı", OFF_TOPIC: "Konu dışı", UNKNOWN: "Cevaplanamadı",
  CALCULATION: "Tarih hesabı (kod)", STATUS: "Başvuru durumu (kod)", ERROR: "Servis hatası",
};
const REVIEWS: Record<string, string> = {
  PENDING: "İncelenmedi", VERIFIED: "Doğrulandı", CORRECTED: "Düzeltildi", ANSWERED: "Komisyon cevapladı", DISMISSED: "İnceleme gerekmedi",
};

async function ChatReview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser(["COMMISSION"]);
  const params = await searchParams;
  const raw = Array.isArray(params.liste) ? params.liste[0] : params.liste;
  const list: ListKey = raw && raw in LISTS ? (raw as ListKey) : "cevaplanamayan";
  const counts = await Promise.all(
    (Object.keys(LISTS) as ListKey[]).map((k) => prisma.chatQuestion.count({ where: { unitId: user.unitId, ...LISTS[k].where } })),
  );
  const rows = await prisma.chatQuestion.findMany({
    where: { unitId: user.unitId, ...LISTS[list].where },
    orderBy: list === "bilgi-tabani" ? { reviewedAt: "desc" } : { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true, role: true } }, reviewedBy: { select: { name: true } } },
  });
  return (
    <div className="space-y-6">
      <nav aria-label="Listeler" className="flex flex-wrap gap-2">
        {(Object.keys(LISTS) as ListKey[]).map((k, i) => (
          <Link
            key={k}
            href={`/komisyon/chatbot?liste=${k}`}
            aria-current={k === list ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ring-1 ${k === list ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"}`}
          >
            {LISTS[k].label}
            <span className={`rounded-full px-1.5 text-xs ${k === list ? "bg-white/20" : "bg-slate-100"}`}>{counts[i]}</span>
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Card><p className="text-slate-600">Bu listede soru yok.</p></Card>
      ) : (
        rows.map((q) => {
          const sources = Array.isArray(q.sources) ? (q.sources as ChatSource[]) : [];
          const mode = q.review === "PENDING"
            ? (q.outcome === "ANSWERED" ? "answered" : q.outcome === "UNKNOWN" || q.outcome === "OFF_TOPIC" ? "unknown" : null)
            : q.inKnowledgeBase ? "knowledge" : null;
          return (
            <Card key={q.id}>
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-medium text-slate-900">&ldquo;{q.question}&rdquo;</p>
                  <p className="text-xs text-slate-500">{q.user.name} ({ROLE_NAMES[q.user.role]}) · {formatDateTime(q.createdAt)}</p>
                </div>
                <p className="flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{OUTCOMES[q.outcome]}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{REVIEWS[q.review]}{q.reviewedBy ? ` · ${q.reviewedBy.name}` : ""}</span>
                  {q.inKnowledgeBase && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">Bilgi tabanında</span>}
                  {q.showInFaq && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">SSS</span>}
                </p>
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs font-medium text-slate-500">Öğrenciye gösterilen cevap</p>
                  <p className="mt-1 whitespace-pre-line text-slate-800">{q.answer}</p>
                  {sources.length > 0 && <p className="mt-2 text-xs text-slate-600">Kaynaklar: {sources.map((s) => s.label).join(" · ")}</p>}
                </div>
                {q.modelAnswer && q.modelAnswer !== q.answer && (
                  <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
                    <p className="text-xs font-medium">Modelin yazdığı (gösterilmedi)</p>
                    <p className="mt-1 whitespace-pre-line">{q.modelAnswer}</p>
                  </div>
                )}
                {q.note && <p className="text-xs text-slate-600">Kodun gerekçesi: {q.note}</p>}
                {q.reviewedAnswer && mode !== "knowledge" && (
                  <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
                    <p className="text-xs font-medium">Komisyonun cevabı</p>
                    <p className="mt-1 whitespace-pre-line">{q.reviewedAnswer}</p>
                  </div>
                )}
                <p className="text-xs text-slate-500">{[q.provider, q.model, q.promptVersion ? `talimat v${q.promptVersion}` : null, q.durationMs ? `${(q.durationMs / 1000).toFixed(1)} sn` : null].filter(Boolean).join(" · ")}</p>
                {mode && (
                  <details className="rounded-lg border border-slate-200 p-3" open={mode !== "knowledge"}>
                    <summary className="cursor-pointer text-sm font-medium text-teal-800">{mode === "knowledge" ? "Düzenle" : "İncele"}</summary>
                    <div className="mt-3">
                      <ReviewForm
                        id={q.id}
                        mode={mode}
                        question={q.question}
                        answer={mode === "knowledge" ? (q.reviewedAnswer ?? "") : mode === "answered" ? q.answer : ""}
                        kbQuestion={q.kbQuestion}
                        showInFaq={q.showInFaq}
                      />
                    </div>
                  </details>
                )}
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}

export default function ChatbotReviewPage({ searchParams }: PageProps<"/komisyon/chatbot">) {
  return (
    <>
      <PageTitle subtitle="Cevaplanamayan soruları cevaplayın, yapay zekânın cevaplarını doğrulayın ya da düzeltin. İncelenen cevaplar bilgi tabanına girer ve sonraki sorularda kullanılır (GR-64…GR-66).">
        Chatbot
      </PageTitle>
      <Suspense fallback={<Loading />}>
        <ChatReview searchParams={searchParams} />
      </Suspense>
    </>
  );
}
