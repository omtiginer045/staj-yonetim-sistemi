// Olay üretimi (CLAUDE.md "Bildirimler": durum değişikliği bir olay üretir; bildirim kodu durum değiştiren
// kodun içine yazılmaz). Olay, değişikliği yapan transaction'da giden kutusuna yazılır: transaction geri
// alınırsa olay da yoktur. İşleme yanıt döndükten sonra başlar (after); istek dışında (betik) çağrılırsa
// olay bekler ve bir sonraki işlemede (ör. bir sonraki sayfa açılışında, ust-bar.tsx) gönderilir.
// next/server içe aktarıldığı için bu dosya yalnızca Next içinde yüklenir (düz Node betiği değil).
import { after } from "next/server";
import type { Prisma } from "../../generated/prisma/client.ts";
import type { NotificationEventType } from "../../generated/prisma/enums.ts";
import { processEvents } from "./servis.ts";

export type EventInput = {
  type: NotificationEventType;
  internshipId?: string | null;
  actorId?: string | null;
  payload: Prisma.InputJsonObject;
};

export async function emitEvent(tx: Prisma.TransactionClient, event: EventInput): Promise<void> {
  await tx.notificationEvent.create({
    data: { type: event.type, internshipId: event.internshipId ?? null, actorId: event.actorId ?? null, payload: event.payload },
  });
  scheduleProcessing();
}

/** Bekleyen olayların işlenmesini yanıt sonrasına bırakır. */
export function scheduleProcessing(): void {
  try {
    after(() => processEvents());
  } catch {
    // İstek kapsamı yok: olay bekler, bir sonraki işlemede gönderilir.
  }
}
