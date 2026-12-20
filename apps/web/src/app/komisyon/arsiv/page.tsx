// GR-46: defter ve sicil fişi arşivi. Yıl (staj başlangıcı), öğrenci adı, numara ve firmaya göre aranır.
// Belgeler yalnızca bu birimin komisyonuna açılır; her görüntüleme denetim kaydına yazılır (/api/belgeler).
import Link from "next/link";
import { Suspense } from "react";
import { Card, formatDate, Loading, PageTitle, STATUS_NAMES } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

async function Archive({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser(["COMMISSION"]);
  const params = await searchParams;
  const year = /^\d{4}$/.test(one(params.yil)) ? Number(one(params.yil)) : null;
  const search = one(params.ara).slice(0, 80);
  const where: Prisma.InternshipWhereInput = {
    unitId: user.unitId,
    documents: { some: { kind: { in: ["LOGBOOK", "RECORD_SHEET"] } } },
    ...(year ? { startDate: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } } : {}),
    ...(search
      ? {
          OR: [
            { student: { name: { contains: search, mode: "insensitive" } } },
            { student: { studentNumber: { contains: search } } },
            { companyName: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const rows = await prisma.internship.findMany({
    where,
    orderBy: [{ startDate: "desc" }],
    take: 200,
    include: {
      student: { select: { name: true, studentNumber: true } },
      documents: { where: { kind: { in: ["LOGBOOK", "RECORD_SHEET"] } }, orderBy: { createdAt: "desc" }, select: { id: true, kind: true, fileName: true } },
    },
  });
  const input = "min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm";
  return (
    <div className="space-y-6">
      <Card>
        <form method="get" className="grid gap-3 sm:grid-cols-[8rem_1fr_auto]">
          <label className="space-y-1 text-sm">
            <span className="block font-medium text-slate-800">Yıl</span>
            <input name="yil" inputMode="numeric" defaultValue={year ?? ""} placeholder="2026" className={`${input} w-full`} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block font-medium text-slate-800">Ad, öğrenci no ya da firma</span>
            <input type="search" name="ara" defaultValue={search} className={`${input} w-full`} />
          </label>
          <div className="flex items-end">
            <button type="submit" className="min-h-10 w-full rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800">Ara</button>
          </div>
        </form>
      </Card>
      <Card title={`Defter ve sicil fişleri (${rows.length})`}>
        {rows.length === 0 ? (
          <p className="text-slate-600">Bu aramaya uyan kayıt yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Öğrenci</th>
                  <th className="py-2 pr-3 font-medium">Firma ve tarihler</th>
                  <th className="py-2 pr-3 font-medium">Defter</th>
                  <th className="py-2 font-medium">Sicil fişi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const logbook = r.documents.find((d) => d.kind === "LOGBOOK");
                  const record = r.documents.find((d) => d.kind === "RECORD_SHEET");
                  return (
                    <tr key={r.id} className="align-top">
                      <td className="py-2 pr-3">
                        <Link href={`/komisyon/basvurular/${r.id}`} className="font-medium text-teal-800 underline-offset-2 hover:underline">{r.student.name}</Link>
                        <p className="text-xs text-slate-500">{r.student.studentNumber ?? "—"} · {STATUS_NAMES[r.status]}</p>
                      </td>
                      <td className="py-2 pr-3">
                        <p>{r.companyName ?? "—"}</p>
                        <p className="text-xs text-slate-500">{formatDate(r.startDate)} – {formatDate(r.endDate)}</p>
                      </td>
                      <td className="py-2 pr-3">
                        {logbook ? <a href={`/api/belgeler/${logbook.id}`} target="_blank" rel="noopener" className="text-teal-800 underline-offset-2 hover:underline">{logbook.fileName}</a> : "—"}
                      </td>
                      <td className="py-2">
                        {record ? <a href={`/api/belgeler/${record.id}`} target="_blank" rel="noopener" className="text-teal-800 underline-offset-2 hover:underline">{record.fileName}</a> : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ArchivePage({ searchParams }: PageProps<"/komisyon/arsiv">) {
  return (
    <>
      <PageTitle subtitle="Bütün defterler ve sicil fişleri: yıl, öğrenci ve firmaya göre arayın (GR-46).">Arşiv</PageTitle>
      <Suspense fallback={<Loading />}>
        <Archive searchParams={searchParams} />
      </Suspense>
    </>
  );
}
