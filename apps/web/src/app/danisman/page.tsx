// Danışman yalnızca kendi öğrencilerinin aktarılmış stajlarını görür (CLAUDE.md, "Giriş"; GR-51). Notu OBS'ye
// girdikten sonra "Not girildi" der; durum değişmez, öğrenciye bildirim gider (rapor 12, karar 7). GR-53: Excel.
import { Suspense } from "react";
import { Card, Chip, formatDate, LINK_BUTTON, Loading, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { formatInstant } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";
import { GradedButton } from "./formlar";

async function AdvisorHome() {
  const user = await requireUser(["ADVISOR"]);
  const internships = await prisma.internship.findMany({
    where: { status: { in: ["TRANSFERRED", "GRADE_PENDING"] }, student: { advisorId: user.id } },
    select: {
      id: true, companyName: true, startDate: true, endDate: true, gradedAt: true,
      student: { select: { name: true, studentNumber: true } },
    },
    orderBy: [{ gradedAt: { sort: "asc", nulls: "first" } }, { startDate: "asc" }],
  });
  const waiting = internships.filter((i) => !i.gradedAt);
  const graded = internships.filter((i) => i.gradedAt);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6">
        <PageTitle subtitle="Notu OBS'ye girdikten sonra &quot;Not girildi&quot; de; öğrencine bildirim gider.">
          {waiting.length ? `${waiting.length} öğrencin not bekliyor` : "Not bekleyen öğrencin yok"}
        </PageTitle>
        {internships.length > 0 && <a href="/api/danisman/excel" className={`mb-6 ${LINK_BUTTON.secondary}`}>Excel olarak indir</a>}
      </div>
      {internships.length === 0 ? (
        <Card><p className="text-ink-600">Komisyon bir stajı onaylayıp sana aktarınca burada görünür.</p></Card>
      ) : (
        <div className="space-y-6">
          {waiting.length > 0 && <Card title="Not bekleyenler"><Students rows={waiting} /></Card>}
          {graded.length > 0 && <Card title="Notu girilenler"><Students rows={graded} /></Card>}
        </div>
      )}
    </>
  );
}

type Row = { id: string; companyName: string | null; startDate: Date | null; endDate: Date | null; gradedAt: Date | null; student: { name: string; studentNumber: string | null } };

function Students({ rows }: { rows: Row[] }) {
  return (
    <ul className="divide-y divide-ink-100">
      {rows.map((i) => (
        <li key={i.id} className="grid gap-x-4 gap-y-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_1.2fr_11rem] sm:items-center">
          <div>
            <p className="text-lg font-semibold">{i.student.name}</p>
            <p className="text-sm text-ink-500">{i.student.studentNumber}</p>
          </div>
          <div>
            <p>{i.companyName}</p>
            <p className="text-sm text-ink-500">{formatDate(i.startDate)} – {formatDate(i.endDate)}</p>
          </div>
          <div className="sm:justify-self-end">{i.gradedAt ? <Chip tone="ok">{formatInstant(i.gradedAt)}</Chip> : <GradedButton internshipId={i.id} />}</div>
        </li>
      ))}
    </ul>
  );
}

export default function AdvisorPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AdvisorHome />
    </Suspense>
  );
}
