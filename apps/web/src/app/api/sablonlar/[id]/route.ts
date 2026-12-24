// GR-81: boş form indirme. Şablonlar kişisel veri içermez; yürürlükteki sürüm herkese açıktır (Bilgi Merkezi gibi),
// yürürlükten kaldırılmış sürümü yalnızca birimin komisyonu açar.
import { prisma } from "@/lib/db";
import { getFile } from "@/lib/depolama";
import { getCurrentUser } from "@/lib/yetki";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const version = await prisma.formVersion.findUnique({ where: { id }, select: { isActive: true, storageKey: true, fileName: true, document: { select: { unitId: true } } } });
  const notFound = () => new Response("Dosya bulunamadı.", { status: 404 });
  if (!version?.storageKey) return notFound();
  if (!version.isActive) {
    const user = await getCurrentUser();
    if (user?.role !== "COMMISSION" || user.unitId !== version.document.unitId) return notFound();
  }
  const file = await getFile(version.storageKey);
  if (!file) return notFound();
  return new Response(Buffer.from(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(version.fileName ?? "form")}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
