// Takvim ekranının veritabanı okumaları (yalnızca sunucu; GR-80).
import { prisma } from "./db.ts";
import { waitsForCalendar, type CalendarData } from "./takvim-taslagi.ts";

/** Yalnızca takvim eksik olduğu için düzeltmeye dönmüş, takvim artık tamam olan başvurular. */
export async function applicationsWaitingForCalendar(unitId: string, published: CalendarData) {
  const rows = await prisma.internship.findMany({
    where: { unitId, status: "NEEDS_FIX", rejectedAt: null, kind: "SUMMER" },
    orderBy: { startDate: "asc" },
    select: {
      id: true,
      companyName: true,
      startDate: true,
      student: { select: { name: true, studentNumber: true } },
      documents: {
        where: { kind: "EK1" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, checkResults: { orderBy: { createdAt: "desc" }, take: 1, select: { items: { where: { passed: false }, select: { item: true, reason: true } } } } },
      },
    },
  });
  return rows.flatMap((r) => {
    const doc = r.documents[0];
    const start = r.startDate?.toISOString().slice(0, 10) ?? null;
    if (!doc || !waitsForCalendar(doc.checkResults[0]?.items ?? [], start, published)) return [];
    return [{ id: r.id, documentId: doc.id, name: r.student.name, studentNumber: r.student.studentNumber, companyName: r.companyName }];
  });
}
