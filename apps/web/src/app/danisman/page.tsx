// Danışman yalnızca kendi öğrencilerinin aktarılmış stajlarını görür (CLAUDE.md, "Giriş"; GR-51).
import { Suspense } from "react";
import { Card, formatDate, Loading, PageTitle, STATUS_NAMES } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";

async function AdvisorHome() {
  const user = await requireUser(["ADVISOR"]);
  const internships = await prisma.internship.findMany({
    where: { status: { in: ["TRANSFERRED", "GRADE_PENDING"] }, student: { advisorId: user.id } },
    select: {
      id: true, companyName: true, startDate: true, endDate: true, status: true,
      student: { select: { name: true, studentNumber: true } },
    },
    orderBy: { startDate: "asc" },
  });
  return (
    <Card title="Aktarılan stajlar">
      {internships.length === 0 ? (
        <p className="text-slate-600">Size aktarılmış staj yok.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Öğrenci</th>
                <th className="py-2 pr-3 font-medium">Numara</th>
                <th className="py-2 pr-3 font-medium">Başlangıç – bitiş</th>
                <th className="py-2 pr-3 font-medium">Firma</th>
                <th className="py-2 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {internships.map((i) => (
                <tr key={i.id}>
                  <td className="py-2 pr-3">{i.student.name}</td>
                  <td className="py-2 pr-3 tabular-nums">{i.student.studentNumber}</td>
                  <td className="py-2 pr-3 tabular-nums">{formatDate(i.startDate)} – {formatDate(i.endDate)}</td>
                  <td className="py-2 pr-3">{i.companyName}</td>
                  <td className="py-2">{STATUS_NAMES[i.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function AdvisorPage() {
  return (
    <>
      <PageTitle subtitle="Not girişi OBS'den yapılır; &quot;not girildi&quot; işareti 12. adımda eklenecek.">Öğrencilerim</PageTitle>
      <Suspense fallback={<Loading />}>
        <AdvisorHome />
      </Suspense>
    </>
  );
}
