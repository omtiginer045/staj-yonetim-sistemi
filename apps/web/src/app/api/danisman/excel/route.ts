// GR-53: danışmanın aktarılmış öğrenci listesi Excel olarak. Yalnızca danışmanın kendi öğrencileri.
import { formatDay } from "@/lib/bildirim/sablonlar";
import { prisma } from "@/lib/db";
import { ADVISOR_COLUMNS, advisorSheet } from "@/lib/defter-kurallari";
import { audit } from "@/lib/kayit-defteri";
import { todayIsoInTurkey } from "@/lib/tarih";
import { buildXlsx, XLSX_CONTENT_TYPE } from "@/lib/xlsx";
import { getCurrentUser } from "@/lib/yetki";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADVISOR") return new Response("Yetkisiz.", { status: 401 });
  const rows = await prisma.internship.findMany({
    where: { status: { in: ["TRANSFERRED", "GRADE_PENDING"] }, student: { advisorId: user.id } },
    select: { companyName: true, startDate: true, endDate: true, workdays: true, gradedAt: true, student: { select: { name: true, studentNumber: true } } },
  });
  const sheet = advisorSheet(
    rows.map((r) => ({
      studentNumber: r.student.studentNumber, studentName: r.student.name, company: r.companyName,
      start: formatDay(iso(r.startDate)), end: formatDay(iso(r.endDate)), workdays: r.workdays, graded: Boolean(r.gradedAt),
    })),
  );
  const bytes = buildXlsx("Öğrencilerim", sheet, ADVISOR_COLUMNS.map(([, w]) => w));
  await audit(user.id, "danisman.excel", { type: "user", id: user.id }, { count: rows.length });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(`ogrencilerim-${todayIsoInTurkey()}.xlsx`)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
