import Link from "next/link";
import { Suspense } from "react";
import { Card, Loading, PageTitle, ROLE_NAMES } from "@/components/ui";
import { prisma } from "@/lib/db";
import { statusDistribution, type DistributionRow } from "@/lib/komisyon";
import { todayIsoInTurkey } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";

function Counter({ label, count, href, tone = "slate" }: { label: string; count: number; href: string; tone?: "slate" | "amber" | "teal" | "red" }) {
  const colors = { slate: "text-slate-900", amber: "text-amber-800", teal: "text-teal-800", red: "text-red-800" };
  return (
    <Link href={href} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-teal-300">
      <p className={`text-3xl font-bold ${colors[tone]}`}>{count}</p>
      <p className="mt-1 text-sm text-slate-600">{label}</p>
    </Link>
  );
}

/** Bütün stajların aşamalara dağılımı (14. adım); her satır süzülmüş listeye gider. */
function Distribution({ rows }: { rows: DistributionRow[] }) {
  return (
    <ul className="space-y-1">
      {rows.map((r) => (
        <li key={r.status}>
          <Link href={r.href} className="grid grid-cols-[minmax(0,11rem)_1fr_2.5rem] items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-teal-50 sm:grid-cols-[14rem_1fr_3rem]">
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-900">{r.name}</span>
              {r.detail && <span className="block text-xs text-slate-500">{r.detail}</span>}
            </span>
            <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <span className="block h-full rounded-full bg-teal-600" style={{ width: `${r.percent}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{r.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function CommissionHome() {
  const user = await requireUser(["COMMISSION"]);
  const unitId = user.unitId;
  const today = new Date(`${todayIsoInTurkey()}T00:00:00Z`);
  const [waiting, objections, approved, fixing, sgkLate, roles, logbooks, records, transfers, unanswered, byStatus, graded] = await Promise.all([
    prisma.internship.count({ where: { unitId, status: "COMMISSION_REVIEW", approvedAt: null } }),
    prisma.internship.count({ where: { unitId, status: "COMMISSION_REVIEW", hasObjection: true } }),
    prisma.internship.count({ where: { unitId, status: "COMMISSION_REVIEW", approvedAt: { not: null } } }),
    prisma.internship.count({ where: { unitId, status: "NEEDS_FIX" } }),
    prisma.internship.count({ where: { unitId, status: "SGK_CHECK", sgkConfirmedAt: null, startDate: { lte: today } } }),
    prisma.user.groupBy({ by: ["role"], where: { unitId, isActive: true }, _count: true }),
    prisma.internship.count({ where: { unitId, status: "LOGBOOK_REVIEW" } }),
    prisma.internship.count({ where: { unitId, status: "RECORD_PENDING" } }),
    prisma.internship.count({ where: { unitId, status: "APPROVED" } }),
    prisma.chatQuestion.count({ where: { unitId, outcome: "UNKNOWN", review: "PENDING" } }), // GR-64
    prisma.internship.groupBy({ by: ["status"], where: { unitId, status: { not: "DRAFT" } }, _count: true }),
    prisma.internship.count({ where: { unitId, status: { in: ["TRANSFERRED", "GRADE_PENDING"] }, gradedAt: { not: null } } }),
  ]);
  const distribution = statusDistribution(Object.fromEntries(byStatus.map((s) => [s.status, s._count])), { approved, graded });
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Counter label="Onay bekleyen" count={waiting} href="/komisyon/basvurular?durum=bekleyen" tone="teal" />
        <Counter label="İtirazlı" count={objections} href="/komisyon/basvurular?durum=itirazli" tone="amber" />
        <Counter label="Onaylı, büroya gönderilecek" count={approved} href="/komisyon/basvurular?durum=onayli" />
        <Counter label="Düzeltme bekleniyor" count={fixing} href="/komisyon/basvurular?durum=duzeltme" />
        <Counter label="Defter incelemede" count={logbooks} href="/komisyon/basvurular?durum=defter" tone="teal" />
        <Counter label="Sicil fişi bekleyen" count={records} href="/komisyon/basvurular?durum=sicil" />
        <Counter label="Danışmana aktarılacak" count={transfers} href="/komisyon/basvurular?durum=aktarilacak" />
        <Counter label="Chatbot: cevaplanamayan soru" count={unanswered} href="/komisyon/chatbot" tone="amber" />
      </div>
      {sgkLate > 0 && (
        <Link href="/komisyon/basvurular?durum=sgk" className="block rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {sgkLate} öğrencinin stajı başladığı hâlde SGK girişi işaretlenmedi.
        </Link>
      )}
      <Card title="Durum dağılımı">
        <Distribution rows={distribution} />
      </Card>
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
    </div>
  );
}

export default function CommissionPage() {
  return (
    <>
      <PageTitle subtitle="Başvuruları inceleyin, onaylayın ve staj bürosuna gönderin.">Komisyon paneli</PageTitle>
      <Suspense fallback={<Loading />}>
        <CommissionHome />
      </Suspense>
    </>
  );
}
