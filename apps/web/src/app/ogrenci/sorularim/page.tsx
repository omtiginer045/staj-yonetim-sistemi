// Öğrencinin chatbot soruları ve durumu (GR-64, GR-65): cevaplanamayan soruya komisyonun cevabı, doğrulanan ya da
// düzeltilen cevaplar. Bildirimlerin bağlantısı buraya gelir.
import { Suspense } from "react";
import { Card, Loading, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";

const STATES: Record<string, { label: string; tone: string }> = {
  WAITING: { label: "Komisyonun cevabı bekleniyor", tone: "bg-wait-50 text-wait-900" },
  VERIFIED: { label: "Komisyon doğruladı", tone: "bg-ok-50 text-ok-900" },
  CORRECTED: { label: "Komisyon düzeltti", tone: "bg-ok-50 text-ok-900" },
  ANSWERED: { label: "Komisyon cevapladı", tone: "bg-ok-50 text-ok-900" },
};

async function Questions() {
  const user = await requireUser(["STUDENT"]);
  const rows = await prisma.chatQuestion.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  if (!rows.length) {
    return <Card><p className="text-ink-600">Henüz soru sormadın. Sağ alttaki &quot;Staj asistanı&quot; düğmesiyle sorabilirsin.</p></Card>;
  }
  return (
    <ul className="space-y-4">
      {rows.map((q) => {
        const state = q.outcome === "UNKNOWN" && q.review === "PENDING" ? STATES.WAITING : STATES[q.review];
        return (
          <li key={q.id}>
            <Card>
              <div className="space-y-2 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-medium text-ink-900">{q.question}</p>
                  <p className="text-xs text-ink-500">{formatDateTime(q.createdAt)}</p>
                </div>
                <p className="whitespace-pre-line text-ink-700">{q.answer}</p>
                {state && <p className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${state.tone}`}>{state.label}</p>}
                {q.reviewedAnswer && q.review !== "VERIFIED" && (
                  <div className="rounded-lg bg-ok-50 p-3 text-ok-950">
                    <p className="text-xs font-medium">Komisyonun cevabı</p>
                    <p className="mt-1 whitespace-pre-line">{q.reviewedAnswer}</p>
                  </div>
                )}
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

export default function MyQuestionsPage() {
  return (
    <>
      <PageTitle subtitle="Chatbot'a sorduğun sorular. Cevaplanamayan sorular komisyona iletilir; komisyon cevaplayınca, bir cevabı doğrulayınca ya da düzeltince bildirim alırsın.">
        Sorularım
      </PageTitle>
      <Suspense fallback={<Loading />}>
        <Questions />
      </Suspense>
    </>
  );
}
