// GR-20, GR-23: komisyonun başvuru listesi. Filtreler URL'de (paylaşılabilir); onaylı ve gönderilmemiş
// başvurular seçilip tek Excel ekiyle staj bürosuna gönderilir.
import Link from "next/link";
import { Suspense } from "react";
import { Card, Loading, Notice, PageTitle, STATUS_NAMES, statusTone } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { formatDay } from "@/lib/bildirim/sablonlar";
import { prisma } from "@/lib/db";
import { DISPATCH_METHODS, filterCondition, parseListQuery, REVIEW_FILTERS, type ListQuery } from "@/lib/komisyon";
import { loadOfficeSettings } from "@/lib/komisyon-veri";
import { todayIsoInTurkey } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";
import { DemoRebuild, DispatchTable, type ListRow } from "./formlar";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

function Filters({ query }: { query: ListQuery }) {
  const input = "min-h-10 rounded-lg border border-ink-300 bg-white px-3 text-sm";
  return (
    <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
      <label className="space-y-1 text-sm">
        <span className="block font-medium text-ink-800">Durum</span>
        <select name="durum" defaultValue={query.filter} className={`${input} w-full`}>
          {Object.entries(REVIEW_FILTERS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-sm">
        <span className="block font-medium text-ink-800">Staj türü</span>
        <select name="tur" defaultValue={query.kind ?? ""} className={`${input} w-full`}>
          <option value="">Hepsi</option>
          <option value="SUMMER">Yaz</option>
          <option value="TERM">Dönem içi</option>
        </select>
      </label>
      <label className="space-y-1 text-sm">
        <span className="block font-medium text-ink-800">Başlangıç (en erken)</span>
        <input type="date" name="baslangic" defaultValue={query.from ?? ""} className={`${input} w-full`} />
      </label>
      <label className="space-y-1 text-sm">
        <span className="block font-medium text-ink-800">Başlangıç (en geç)</span>
        <input type="date" name="bitis" defaultValue={query.to ?? ""} className={`${input} w-full`} />
      </label>
      <label className="space-y-1 text-sm sm:col-span-2 lg:col-span-4">
        <span className="block font-medium text-ink-800">Ad ya da öğrenci no</span>
        <input type="search" name="ara" defaultValue={query.search} className={`${input} w-full`} />
      </label>
      <div className="flex items-end">
        <button type="submit" className="min-h-10 w-full rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800">
          Filtrele
        </button>
      </div>
    </form>
  );
}

async function Applications({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser(["COMMISSION"]);
  const query = parseListQuery(await searchParams);
  const where: Prisma.InternshipWhereInput = {
    unitId: user.unitId,
    ...filterCondition(query.filter),
    ...(query.kind ? { kind: query.kind } : {}),
    ...(query.from || query.to
      ? { startDate: { ...(query.from ? { gte: new Date(`${query.from}T00:00:00Z`) } : {}), ...(query.to ? { lte: new Date(`${query.to}T00:00:00Z`) } : {}) } }
      : {}),
    ...(query.search
      ? { student: { OR: [{ name: { contains: query.search, mode: "insensitive" } }, { studentNumber: { contains: query.search } }] } }
      : {}),
  };
  const [internships, settings] = await Promise.all([
    prisma.internship.findMany({
      where,
      orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
      take: 300,
      include: { student: { select: { name: true, studentNumber: true, advisorId: true } } },
    }),
    loadOfficeSettings(user.unitId),
  ]);
  const today = todayIsoInTurkey();
  const transferMode = query.filter === "aktarilacak";
  const rows: ListRow[] = internships.map((i) => {
    const start = iso(i.startDate);
    const sgkLate = i.status === "SGK_CHECK" && !i.sgkConfirmedAt && start !== null && start <= today;
    return {
      id: i.id,
      studentName: i.student.name,
      studentNumber: i.student.studentNumber,
      company: i.companyName,
      period: `${formatDay(start)} – ${formatDay(iso(i.endDate))}`,
      statusName: STATUS_NAMES[i.status],
      tone: statusTone(i.status),
      approved: Boolean(i.approvedAt) && i.status === "COMMISSION_REVIEW",
      objection: i.hasObjection,
      selectable: transferMode ? i.status === "APPROVED" : i.status === "COMMISSION_REVIEW" && Boolean(i.approvedAt),
      warning: sgkLate ? "SGK girişi işaretlenmedi" : transferMode && !i.student.advisorId ? "danışman seçilmemiş" : null,
    };
  });
  const recipient =
    settings.method === "indir"
      ? `Yöntem: ${DISPATCH_METHODS.indir}.`
      : settings.email
        ? `Alıcı: ${settings.email}${user.unitIsDemo ? " (demo: e-posta gönderilmez)" : ""}`
        : "Staj bürosu adresi ayarlanmamış.";

  return (
    <div className="space-y-6">
      <Card>
        <Filters query={query} />
      </Card>
      <Card title={`${REVIEW_FILTERS[query.filter]} (${rows.length})`}>
        {/* Liste boş olsa da tablo bileşeni kalır: gönderimden sonra sonuç mesajı ve Excel bağlantısı kaybolmasın. */}
        <DispatchTable
          rows={rows}
          mode={transferMode ? "aktarim" : "buro"}
          recipient={transferMode ? "Seçilen stajlar öğrencilerin danışmanlarına aktarılır; danışmana ve öğrenciye bildirim gider." : recipient}
        />
        {settings.method === "eposta" && !settings.email && (
          <div className="mt-4">
            <Notice tone="warning">
              Staj bürosunun e-posta adresi ayarlanmamış. <Link href="/komisyon/ayarlar" className="font-semibold underline">Ayarlar</Link>
            </Notice>
          </div>
        )}
      </Card>
      {user.unitIsDemo && (
        <Card title="Demo">
          <p className="mb-3 text-sm text-ink-600">
            Demo komisyon hesabı ortak kullanılır. Onaylanan, reddedilen ya da gönderilen sahte başvuruları ve gönderim geçmişini baştan kurabilirsin.
          </p>
          <DemoRebuild />
        </Card>
      )}
    </div>
  );
}

export default function ApplicationsPage({ searchParams }: PageProps<"/komisyon/basvurular">) {
  return (
    <>
      <PageTitle subtitle="Başvuruları filtrele, incele; onaylıları tek Excel'le staj bürosuna gönder.">Başvurular</PageTitle>
      <Suspense fallback={<Loading />}>
        <Applications searchParams={searchParams} />
      </Suspense>
    </>
  );
}
