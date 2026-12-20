// Staj durumunun değişmesi (CLAUDE.md "Durum akışı"). Her geçiş status_history'ye yazılır ve aynı
// transaction'da bir olay üretir; bildirimi olaydan bildirim servisi üretir (src/lib/bildirim). Geçiş koşulludur:
// kayıt beklenen durumlardan birinde değilse (ör. aynı başvuru iki kez gönderildiyse) hiçbir şey değişmez ve
// false döner.
import type { InternshipStatus, Prisma } from "../generated/prisma/client.ts";
import { emitEvent } from "./bildirim/olay.ts";

/** Olayın ek verisi: ör. denetim sonucundan çıkışta hangi sonucun bildirileceği. */
export type StatusEventData = { checkResultId?: string; fixDocuments?: string[] };

export async function changeStatus(
  tx: Prisma.TransactionClient,
  internshipId: string,
  from: InternshipStatus[],
  to: InternshipStatus,
  actorId: string | null,
  note?: string,
  eventData: StatusEventData = {},
): Promise<boolean> {
  const current = await tx.internship.findUnique({ where: { id: internshipId }, select: { status: true } });
  if (!current || !from.includes(current.status)) return false;
  const { count } = await tx.internship.updateMany({ where: { id: internshipId, status: current.status }, data: { status: to } });
  if (count !== 1) return false;
  await tx.statusHistory.create({ data: { internshipId, fromStatus: current.status, toStatus: to, changedById: actorId, note } });
  await emitEvent(tx, {
    type: "STATUS_CHANGED",
    internshipId,
    actorId,
    payload: { from: current.status, to, note: note ?? null, ...eventData },
  });
  return true;
}
