import Link from "next/link";
import { Suspense } from "react";
import { Card, Loading, PageTitle, ROLE_NAMES, STATUS_NAMES } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";

async function CommissionHome() {
  const user = await requireUser(["COMMISSION"]);
  const [roles, statuses] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], where: { unitId: user.unitId, isActive: true }, _count: true }),
    prisma.internship.groupBy({ by: ["status"], where: { unitId: user.unitId }, _count: true }),
  ]);
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Card title="Kullanıcılar">
        <ul className="space-y-1">
          {roles.map((r) => (
            <li key={r.role} className="flex justify-between">
              <span>{ROLE_NAMES[r.role]}</span>
              <span className="font-semibold">{r._count}</span>
            </li>
          ))}
        </ul>
        <Link href="/komisyon/kullanicilar" className="mt-4 inline-block text-sm font-medium text-teal-800 underline-offset-2 hover:underline">
          Kullanıcıları yönet
        </Link>
      </Card>
      <Card title="Stajlar (duruma göre)">
        {statuses.length === 0 ? (
          <p className="text-slate-600">Henüz staj kaydı yok.</p>
        ) : (
          <ul className="space-y-1">
            {statuses.map((s) => (
              <li key={s.status} className="flex justify-between">
                <span>{STATUS_NAMES[s.status]}</span>
                <span className="font-semibold">{s._count}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function CommissionPage() {
  return (
    <>
      <PageTitle subtitle="Başvuru listesi ve onay işlemleri 11. adımda eklenecek.">Komisyon paneli</PageTitle>
      <Suspense fallback={<Loading />}>
        <CommissionHome />
      </Suspense>
    </>
  );
}
