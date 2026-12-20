// Staj bürosu gönderiminin Excel dosyası (GR-23). Yalnızca aynı birimin komisyonu indirir; indirme loglanır (FO-04).
import { prisma } from "@/lib/db";
import { getFile } from "@/lib/depolama";
import { audit } from "@/lib/kayit-defteri";
import { getCurrentUser } from "@/lib/yetki";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Giriş yapın.", { status: 401 });
  const { id } = await params;
  const dispatch = await prisma.officeDispatch.findUnique({ where: { id }, select: { id: true, unitId: true, storageKey: true, fileName: true } });
  if (!dispatch || user.role !== "COMMISSION" || dispatch.unitId !== user.unitId) return new Response("Dosya bulunamadı.", { status: 404 });
  const file = await getFile(dispatch.storageKey);
  if (!file) return new Response("Dosya bulunamadı.", { status: 404 });
  await audit(user.id, "buro.excel_indirildi", { type: "office_dispatch", id: dispatch.id });
  return new Response(Buffer.from(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(dispatch.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
