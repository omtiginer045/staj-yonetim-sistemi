// Belge görüntüleme (FO-03, FO-04). Öğrenci yalnızca kendi belgesini (sicil fişi hariç: rapor 12, karar 5),
// komisyon kendi biriminin belgelerini görür;
// her görüntüleme denetim kaydına yazılır. Dosya adresi tahmin edilemez kimlikle ve yalnızca bu uçtan sunulur.
import { prisma } from "@/lib/db";
import { getFile } from "@/lib/depolama";
import { audit } from "@/lib/kayit-defteri";
import { getCurrentUser } from "@/lib/yetki";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Giriş yapın.", { status: 401 });
  const { id } = await params;
  const doc = await prisma.document.findUnique({
    where: { id },
    select: { id: true, kind: true, storageKey: true, fileName: true, internship: { select: { studentId: true, unitId: true } } },
  });
  const allowed =
    doc &&
    ((user.role === "STUDENT" && doc.internship.studentId === user.id && doc.kind !== "RECORD_SHEET") ||
      (user.role === "COMMISSION" && doc.internship.unitId === user.unitId));
  if (!doc || !allowed) return new Response("Belge bulunamadı.", { status: 404 });
  const file = await getFile(doc.storageKey);
  if (!file) return new Response("Belge bulunamadı.", { status: 404 });
  await audit(user.id, "belge.goruntulendi", { type: "document", id: doc.id });
  return new Response(Buffer.from(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
