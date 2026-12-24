// Komisyon paneli: bütün stajların aşamaları tek şeritte, karar bekleyenler tek listede, toplu işler yanda.
import Link from "next/link";
import { Suspense } from "react";
import { toLogbookView } from "@/components/defter-sonucu";
import { Chip, formatDate, LINK_BUTTON, Loading, PageTitle } from "@/components/ui";
import { mainFormKind, type InternshipKind } from "@/lib/basvuru";
import { prisma } from "@/lib/db";
import { decisionBadge, pipelineStages, type PipelineStage, type StageTone } from "@/lib/komisyon";
import { todayIsoInTurkey } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";

const LIST_LIMIT = 8;
const STAGE: Record<StageTone, string> = {
  decide: "bg-wait-200 text-wait-950", act: "bg-brand-700 text-white", fix: "bg-fix-100 text-fix-900", done: "bg-ok-200 text-ok-950", idle: "bg-white text-ink-700",
};

function Pipeline({ stages }: { stages: PipelineStage[] }) {
  return (
    <ol aria-label="Stajların aşamalara dağılımı" className="grid grid-cols-3 gap-1 sm:grid-cols-6 xl:grid-cols-12">
      {stages.map((s) => (
        <li key={s.filter}>
          <Link href={`/komisyon/basvurular?durum=${s.filter}`} className={`flex h-full min-h-24 flex-col rounded-md px-2 py-3 hover:outline-2 hover:outline-offset-1 hover:outline-brand-700 ${STAGE[s.tone]}`}>
            <span className="text-3xl leading-none font-bold [font-stretch:118%]">{s.count}</span>
            <span className="mt-2 text-[0.82rem] leading-tight font-medium xl:text-[0.78rem] xl:[font-stretch:86%]">{s.label}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function SideTask({ title, text, href, action, className, buttonClass }: { title: string; text: string; href: string; action: string; className: string; buttonClass: string }) {
  return (
    <section className={`rounded-2xl p-5 ${className}`}>
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-1.5 mb-4 line-clamp-3">{text}</p>
      <Link href={href} className={`inline-flex min-h-11 items-center rounded-lg px-4 font-semibold ${buttonClass}`}>{action}</Link>
    </section>
  );
}

async function CommissionHome() {
  const user = await requireUser(["COMMISSION"]);
  const unitId = user.unitId;
  const today = new Date(`${todayIsoInTurkey()}T00:00:00Z`);
  const waitingWhere = { unitId, OR: [{ status: "COMMISSION_REVIEW" as const, approvedAt: null }, { status: "LOGBOOK_REVIEW" as const }] };
  const [byStatus, approved, sgkLate, questions, unanswered, queue] = await Promise.all([
    prisma.internship.groupBy({ by: ["status"], where: { unitId, status: { not: "DRAFT" } }, _count: true }),
    prisma.internship.count({ where: { unitId, status: "COMMISSION_REVIEW", approvedAt: { not: null } } }),
    prisma.internship.count({ where: { unitId, status: "SGK_CHECK", sgkConfirmedAt: null, startDate: { lte: today } } }),
    prisma.chatQuestion.findFirst({ where: { unitId, outcome: "UNKNOWN", review: "PENDING" }, orderBy: { createdAt: "desc" }, select: { question: true } }), // GR-64
    prisma.chatQuestion.count({ where: { unitId, outcome: "UNKNOWN", review: "PENDING" } }),
    prisma.internship.findMany({
      where: waitingWhere,
      orderBy: [{ hasObjection: "desc" }, { startDate: "asc" }],
      take: LIST_LIMIT,
      include: {
        student: { select: { name: true, studentNumber: true } },
        documents: {
          where: { kind: { in: ["EK1", "EK1A", "LOGBOOK"] } },
          orderBy: { createdAt: "desc" },
          select: {
            kind: true,
            checkResults: { orderBy: { createdAt: "desc" }, take: 1, select: { rulesetDefined: true, items: { select: { passed: true } } } },
            logbookChecks: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
      },
    }),
  ]);
  const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count])) as Partial<Record<(typeof byStatus)[number]["status"], number>>;
  const applications = (counts.COMMISSION_REVIEW ?? 0) - approved;
  const logbooks = counts.LOGBOOK_REVIEW ?? 0;
  const total = applications + logbooks;
  const parts = [applications && `${applications} başvuru`, logbooks && `${logbooks} staj defteri`].filter(Boolean).join(", ");

  return (
    <>
      <PageTitle subtitle={total ? parts : "Yeni bir başvuru ya da defter gelince burada görünür."}>
        {total ? `${total} karar seni bekliyor` : "Bekleyen karar yok"}
      </PageTitle>
      <div className="space-y-6">
        <Pipeline stages={pipelineStages(counts, { approved })} />
        {sgkLate > 0 && (
          <Link href="/komisyon/basvurular?durum=sgk" className="block rounded-lg bg-fix-100 px-4 py-3 font-medium text-fix-900 hover:underline">
            {sgkLate} öğrencinin stajı başladığı hâlde SGK girişi işaretlenmedi.
          </Link>
        )}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="rounded-2xl bg-white p-5 sm:p-7">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-bold">Karar bekleyenler</h2>
              <Link href="/komisyon/basvurular?durum=hepsi" className="font-semibold text-brand-800 hover:underline">Tüm başvurular</Link>
            </div>
            {queue.length === 0 ? (
              <p className="py-4 text-ink-600">Şu an karar bekleyen başvuru ya da defter yok.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {queue.map((i) => {
                  const main = i.documents.find((d) => d.kind === mainFormKind(i.kind as InternshipKind))?.checkResults[0];
                  const logbook = i.documents.find((d) => d.kind === "LOGBOOK")?.logbookChecks[0];
                  const badge = decisionBadge({
                    status: i.status,
                    hasObjection: i.hasObjection,
                    check: main ? { rulesetDefined: main.rulesetDefined, passed: main.items.filter((x) => x.passed).length, wrong: main.items.filter((x) => !x.passed).length } : null,
                    logbook: logbook ? { problems: toLogbookView(logbook).checks.filter((c) => c.sonuc === "yanlis").length } : null,
                  });
                  return (
                    <li key={i.id}>
                      <Link href={`/komisyon/basvurular/${i.id}`} className="group grid gap-x-4 gap-y-1 py-3.5 sm:grid-cols-[1fr_1.3fr_10.5rem] sm:items-center [&>:last-child]:sm:justify-self-end">
                        <span>
                          <span className="block font-semibold text-brand-800 group-hover:underline">{i.student.name}</span>
                          <span className="block text-sm text-ink-500">{i.student.studentNumber}</span>
                        </span>
                        <span>
                          <span className="block">{i.companyName ?? "Firma girilmedi"}</span>
                          <span className="block text-sm text-ink-500">{i.status === "LOGBOOK_REVIEW" ? "Staj defteri" : `Başvuru, staj ${formatDate(i.startDate)}`}</span>
                        </span>
                        <Chip tone={badge.tone}>{badge.text}</Chip>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {total > queue.length && <p className="mt-3 text-sm text-ink-600">İlk {queue.length} kayıt gösteriliyor; kalanı için yukarıdaki aşamalara tıkla.</p>}
          </section>
          <div className="space-y-4">
            {approved > 0 && (
              <SideTask title={`${approved} başvuru onaylı`} text="Tek Excel dosyasıyla staj bürosuna gönder." href="/komisyon/basvurular?durum=onayli" action="Seç ve gönder" className="bg-navy text-white [&_p]:text-navy-text" buttonClass="bg-white text-navy hover:bg-ink-100" />
            )}
            {(counts.APPROVED ?? 0) > 0 && (
              <SideTask title={`${counts.APPROVED} staj aktarılacak`} text="Onaylanan stajları danışmanlarına aktar." href="/komisyon/basvurular?durum=aktarilacak" action="Seç ve aktar" className="bg-white" buttonClass="bg-brand-700 text-white hover:bg-brand-800" />
            )}
            {questions && (
              <SideTask title={`Cevaplanmamış ${unanswered} soru`} text={`“${questions.question}”`} href="/komisyon/chatbot" action="Soruyu cevapla" className="bg-wait-200 text-wait-950" buttonClass="bg-wait-950 text-white hover:bg-wait-900" />
            )}
            <Link href="/komisyon/basvurular" className={`${LINK_BUTTON.secondary} w-full`}>Başvuru ara</Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CommissionPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CommissionHome />
    </Suspense>
  );
}
