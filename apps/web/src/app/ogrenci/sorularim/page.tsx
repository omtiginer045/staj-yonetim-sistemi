// Öğrencinin chatbot soruları ve durumu (GR-64, GR-65): cevaplanamayan soruya komisyonun cevabı, doğrulanan ya da
// düzeltilen cevaplar. Bildirimlerin bağlantısı buraya gelir.
import { Suspense } from "react";
import { Card, Loading, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";

const STATES: Record<string, { label: string; tone: string }> = {
  WAITING: { label: "Komisyonun cevabı bekleniyor", tone: "bg-amber-50 text-amber-900" },
  VERIFIED: { label: "Komisyon doğruladı", tone: "bg-emerald-50 text-emerald-900" },
  CORRECTED: { label: "Komisyon düzeltti", tone: "bg-emerald-50 text-emerald-900" },
  ANSWERED: { label: "Komisyon cevapladı", tone: "bg-emerald-50 text-emerald-900" },
};

async function Questions() {
  const user = await requireUser(["STUDENT"]);
  const rows = await prisma.chatQuestion.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  if (!rows.length) {
    return <Card><p className="text-slate-600">Henüz soru sormadınız. Sağ alttaki &quot;Staj asistanı&quot; düğmesiyle sorabilirsiniz.</p></Card>;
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
                  <p className="font-medium text-slate-900">{q.question}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(q.createdAt)}</p>
                </div>
                <p className="whitespace-pre-line text-slate-700">{q.answer}</p>
                {state && <p className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${state.tone}`}>{state.label}</p>}
                {q.reviewedAnswer && q.review !== "VERIFIED" && (
                  <div className="rounded-lg bg-emerald-50 p-3 text-emerald-950">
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
      <PageTitle subtitle="Chatbot'a sorduğunuz sorular. Cevaplanamayan sorular komisyona iletilir; komisyon cevaplayınca, bir cevabı doğrulayınca ya da düzeltince bildirim alırsınız.">
        Sorularım
      </PageTitle>
      <Suspense fallback={<Loading />}>
        <Questions />
      </Suspense>
    </>
  );
}
