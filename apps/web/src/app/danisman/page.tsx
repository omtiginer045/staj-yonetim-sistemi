// Danışman yalnızca kendi öğrencilerinin aktarılmış stajlarını görür (CLAUDE.md, "Giriş"; GR-51). Notu OBS'ye
// girdikten sonra "Not girildi" der; durum değişmez, öğrenciye bildirim gider (rapor 12, karar 7). GR-53: Excel.
import { Suspense } from "react";
import { Card, formatDate, Loading, PageTitle } from "@/components/ui";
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
  const waiting = internships.filter((i) => !i.gradedAt).length;
  return (
    <Card title={`Aktarılan stajlar (${internships.length}${waiting ? `, ${waiting} not bekliyor` : ""})`}>
      {internships.length === 0 ? (
        <p className="text-slate-600">Size aktarılmış staj yok.</p>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Öğrenci</th>
                  <th className="py-2 pr-3 font-medium">Numara</th>
                  <th className="py-2 pr-3 font-medium">Başlangıç – bitiş</th>
                  <th className="py-2 pr-3 font-medium">Firma</th>
                  <th className="py-2 font-medium">Not</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {internships.map((i) => (
                  <tr key={i.id} className="align-top">
                    <td className="py-2 pr-3">{i.student.name}</td>
                    <td className="py-2 pr-3 tabular-nums">{i.student.studentNumber}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatDate(i.startDate)} – {formatDate(i.endDate)}</td>
                    <td className="py-2 pr-3">{i.companyName}</td>
                    <td className="py-2">
                      {i.gradedAt ? <span className="text-emerald-800">girildi ({formatInstant(i.gradedAt)})</span> : <GradedButton internshipId={i.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href="/api/danisman/excel" className="inline-block text-sm font-semibold text-teal-800 underline-offset-2 hover:underline">
            Listeyi Excel olarak indir (GR-53)
          </a>
        </div>
      )}
    </Card>
  );
}

export default function AdvisorPage() {
  return (
    <>
      <PageTitle subtitle="Notu OBS'ye girdikten sonra &quot;Not girildi&quot; deyin; öğrencinize bildirim gider.">Öğrencilerim</PageTitle>
      <Suspense fallback={<Loading />}>
        <AdvisorHome />
      </Suspense>
    </>
  );
}
