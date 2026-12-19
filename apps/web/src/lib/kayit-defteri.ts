// FO-04: denetim kaydı (kim, ne yaptı, neye). Şifre ya da token gibi gizli değerler yazılmaz.
import type { Prisma } from "../generated/prisma/client.ts";
import { prisma } from "./db.ts";

export async function audit(
  actorId: string | null,
  action: string,
  target?: { type: string; id: string },
  details?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: { actorId, action, targetType: target?.type, targetId: target?.id, details },
    });
  } catch (error) {
    console.error("[audit] yazılamadı:", action, error instanceof Error ? error.message : error);
  }
}
