import Link from "next/link";
import { Suspense } from "react";
import { Card, formatDate, Loading, Notice, PageTitle, STATUS_NAMES } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";

async function StudentHome() {
  const user = await requireUser(["STUDENT"]);
  const me = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      studentNumber: true,
      advisor: { select: { name: true } },
      internships: { orderBy: { createdAt: "desc" }, select: { id: true, companyName: true, startDate: true, endDate: true, status: true } },
    },
  });
  return (
    <>
      <PageTitle subtitle={`Öğrenci no: ${me.studentNumber ?? "—"}`}>Merhaba, {user.name}</PageTitle>
      <div className="space-y-6">
        {!me.advisor && (
          <Notice tone="warning">
            Danışman seçmeden başvuru yapılamaz. <Link href="/ogrenci/profil" className="font-semibold underline">Profilinizden danışmanınızı seçin.</Link>
          </Notice>
        )}
        <Card title="Stajlarım">
          {me.internships.length === 0 ? (
            <p className="text-slate-600">Henüz staj başvurunuz yok.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {me.internships.map((i) => (
                <li key={i.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span className="font-medium">{i.companyName ?? "Firma girilmedi"}</span>
                  <span className="text-sm text-slate-600">
                    {formatDate(i.startDate)} – {formatDate(i.endDate)} · {STATUS_NAMES[i.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Link
          href="/ogrenci/basvuru"
          className="inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-5 font-semibold text-white hover:bg-teal-800"
        >
          {me.internships.length ? "Başvurumu gör" : "Başvuru yap"}
        </Link>
        <Card title="Danışmanım">
          <p>{me.advisor?.name ?? "Seçilmedi"}</p>
        </Card>
      </div>
    </>
  );
}

export default function StudentPage() {
  return (
    <Suspense fallback={<Loading />}>
      <StudentHome />
    </Suspense>
  );
}
