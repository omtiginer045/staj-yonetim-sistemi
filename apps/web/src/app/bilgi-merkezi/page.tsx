// Staj Bilgi Merkezi (GR-01…GR-08): stajla ilgili her şey tek sayfada. Girişsiz açıktır; giriş yapmış öğrenci
// süreçte hangi adımda olduğunu görür. İçerik birim bazındadır ve komisyon panelinden düzenlenir.
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Card, Loading, Notice, PageTitle } from "@/components/ui";
import { parseDocumentFilter, stepForStatus } from "@/lib/bilgi-merkezi";
import { loadInfoCenter, viewerUnitId } from "@/lib/bilgi-merkezi-veri";
import { prisma } from "@/lib/db";
import { faqItems } from "@/lib/sohbet/parcalar";
import { loadCalendar } from "@/lib/takvim";
import { getCurrentUser } from "@/lib/yetki";
import { Announcements } from "./duyurular";
import { Documents } from "./evraklar";
import { DateCalculator } from "./hesaplayici";
import { Resources } from "./kaynaklar";
import { ProcessSteps } from "./surec";

export const metadata: Metadata = { title: "Staj Bilgi Merkezi" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const SECTIONS = [
  ["surec", "Süreç"],
  ["duyurular", "Dönemler ve duyurular"],
  ["evraklar", "Evraklar"],
  ["hesaplayici", "Tarih hesaplayıcı"],
  ["kaynaklar", "Yönerge ve el kitabı"],
  ["sss", "Sık sorulan sorular"],
] as const;

function Section({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-4">
      {children}
    </div>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function InfoCenter({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  const unitId = await viewerUnitId(user);
  if (!unitId) return <Notice tone="warning">Bilgi Merkezi içeriği henüz yüklenmedi.</Notice>;

  const isStudent = user?.role === "STUDENT";
  const [data, calendar, internship, params, reviewed, knowledge] = await Promise.all([
    loadInfoCenter(unitId),
    loadCalendar(unitId),
    isStudent ? prisma.internship.findFirst({ where: { studentId: user.id }, orderBy: { updatedAt: "desc" }, select: { status: true } }) : null,
    searchParams,
    // GR-09: komisyonun doğrulayıp "SSS'de göster" dediği chatbot cevapları (13. adım).
    prisma.chatQuestion.findMany({
      where: { unitId, inKnowledgeBase: true, showInFaq: true, reviewedAnswer: { not: null } },
      orderBy: { reviewedAt: "desc" },
      take: 50,
      select: { id: true, question: true, kbQuestion: true, reviewedAnswer: true },
    }),
    prisma.knowledgeChunk.findMany({ where: { unitId, source: "KOMISYON_SAYFASI" } }),
  ]);
  const faq = [...reviewed.map((q) => ({ id: q.id, question: q.kbQuestion ?? q.question, answer: q.reviewedAnswer! })), ...faqItems(knowledge)];
  const filter = parseDocumentFilter({ tur: first(params.tur), ucret: first(params.ucret) });

  return (
    <div className="space-y-10">
      <Section id="surec">
        <ProcessSteps
          steps={data.steps}
          current={stepForStatus(data.steps, internship?.status ?? null)}
          status={internship?.status ?? null}
          isStudent={isStudent}
        />
      </Section>
      <Section id="duyurular">
        <Announcements settings={data.settings} announcements={data.announcements} />
      </Section>
      <Section id="evraklar">
        <Documents documents={data.documents} filter={filter} />
      </Section>
      <Section id="hesaplayici">
        <Card title="Tarih hesaplayıcı">
          <DateCalculator calendar={calendar} defaultWorkdays={data.settings.workdays} />
        </Card>
      </Section>
      <Section id="kaynaklar">
        <Resources yonerge={data.settings.yonerge} elKitabi={data.settings.elKitabi} />
      </Section>
      <Section id="sss">
        <Card title="Sık sorulan sorular">
          {faq.length === 0 ? (
            <p className="text-ink-600">Henüz soru eklenmedi. Aklındakini sağ alttaki &quot;Staj asistanı&quot;na sorabilirsin.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {faq.map((f) => (
                <details key={f.id} className="py-3">
                  <summary className="cursor-pointer font-medium text-ink-900">{f.question}</summary>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink-700">{f.answer}</p>
                </details>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-ink-500">Cevaplar staj komisyonundan; staj asistanı da bunları kullanır.
            {data.settings.komisyonSayfasi && (
              <>
                {" "}
                <a href={data.settings.komisyonSayfasi} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-800 underline-offset-2 hover:underline">
                  Komisyonun sayfası
                </a>
              </>
            )}
          </p>
        </Card>
      </Section>
    </div>
  );
}

export default function InfoCenterPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageTitle subtitle="Staj süreci, evraklar, tarihler ve yönetmelikler tek sayfada.">Staj Bilgi Merkezi</PageTitle>
      <nav aria-label="Sayfa bölümleri" className="-mt-2 mb-6 flex flex-wrap gap-2">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-10 items-center rounded-lg bg-white px-3.5 text-[0.95rem] font-semibold text-brand-800 hover:bg-brand-50">
            {label}
          </a>
        ))}
      </nav>
      <Suspense fallback={<Loading />}>
        <InfoCenter searchParams={searchParams} />
      </Suspense>
    </>
  );
}
