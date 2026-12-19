"use server";
// Öğrencinin kendi profil işlemleri.
import { refresh } from "next/cache";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/kayit-defteri";
import { requireActionUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

/** Öğrenci danışmanını komisyonun listesinden seçer (CLAUDE.md, "Giriş"). */
export async function danismanSec(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const advisorId = String(formData.get("advisorId") ?? "");
  const advisor = advisorId
    ? await prisma.user.findFirst({ where: { id: advisorId, unitId: user.unitId, role: "ADVISOR", isActive: true } })
    : null;
  if (!advisor) return { message: "Danışmanınızı listeden seçin." };
  const current = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { advisorId: true } });
  if (current.advisorId === advisor.id) return { message: "Danışmanınız zaten bu kişi." };
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { advisorId: advisor.id } }),
    prisma.advisorChange.create({
      data: { studentId: user.id, oldAdvisorId: current.advisorId, newAdvisorId: advisor.id, changedById: user.id },
    }),
  ]);
  await audit(user.id, "danisman.secildi", { type: "user", id: user.id }, { from: current.advisorId, to: advisor.id });
  refresh();
  return { ok: true, message: `Danışmanınız ${advisor.name} olarak kaydedildi.` };
}
