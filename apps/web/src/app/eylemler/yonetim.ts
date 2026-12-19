"use server";
// Komisyonun hesap işlemleri. Her eylem kullanıcıyı yeniden doğrular ve yalnızca kendi birimine dokunur.
import { refresh } from "next/cache";
import { prisma } from "@/lib/db";
import { fieldErrors, staffSchema } from "@/lib/dogrulama";
import { sendSetPasswordEmail } from "@/lib/hesap";
import { audit } from "@/lib/kayit-defteri";
import { requireActionUser } from "@/lib/yetki";
import { formValues, type ActionState } from "./durum";

export async function personelEkle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const values = formValues(formData, ["name", "email", "role"]);
  const parsed = staffSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  if (await prisma.user.findUnique({ where: { email: parsed.data.email } })) {
    return { errors: { email: "Bu e-posta adresiyle zaten bir hesap var." }, values };
  }
  const user = await prisma.user.create({ data: { ...parsed.data, unitId: actor.unitId } });
  await audit(actor.id, "hesap.olusturuldu", { type: "user", id: user.id }, { role: user.role });
  // Demo biriminde e-posta gönderilmez (adresler uydurma).
  const sent = actor.unitIsDemo ? false : await sendSetPasswordEmail(user, true);
  refresh();
  return {
    ok: true,
    message: sent
      ? `${user.name} için hesap açıldı; şifre belirleme bağlantısı ${user.email} adresine gönderildi.`
      : `${user.name} için hesap açıldı. Davet e-postası gönderilmedi${actor.unitIsDemo ? " (demo ortamı)" : ""}.`,
  };
}

async function sameUnitUser(actorUnitId: string, userId: string) {
  return prisma.user.findFirst({ where: { id: userId, unitId: actorUnitId } });
}

export async function hesapDurumuDegistir(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const target = await sameUnitUser(actor.unitId, String(formData.get("userId")));
  if (!target) return { message: "Kullanıcı bulunamadı." };
  if (target.id === actor.id) return { message: "Kendi hesabınızı devre dışı bırakamazsınız." };
  const isActive = formData.get("active") === "true";
  await prisma.user.update({ where: { id: target.id }, data: { isActive } });
  await audit(actor.id, isActive ? "hesap.etkinlestirildi" : "hesap.devre_disi", { type: "user", id: target.id });
  refresh();
  return { ok: true, message: `${target.name}: hesap ${isActive ? "etkinleştirildi" : "devre dışı bırakıldı"}.` };
}

export async function davetTekrarGonder(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const target = await sameUnitUser(actor.unitId, String(formData.get("userId")));
  if (!target || target.role === "STUDENT" || target.passwordHash) return { message: "Bu hesaba davet gönderilemez." };
  if (actor.unitIsDemo) return { message: "Demo ortamında e-posta gönderilmez." };
  const sent = await sendSetPasswordEmail(target, true);
  await audit(actor.id, "hesap.davet_tekrar", { type: "user", id: target.id });
  return sent ? { ok: true, message: `Davet ${target.email} adresine yeniden gönderildi.` } : { message: "E-posta gönderilemedi." };
}

/** CLAUDE.md: komisyon bir öğrencinin danışmanını değiştirebilir; değişiklik loglanır. */
export async function danismanDegistir(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const student = await sameUnitUser(actor.unitId, String(formData.get("studentId")));
  const advisorId = String(formData.get("advisorId") ?? "");
  const advisor = advisorId
    ? await prisma.user.findFirst({ where: { id: advisorId, unitId: actor.unitId, role: "ADVISOR", isActive: true } })
    : null;
  if (!student || student.role !== "STUDENT") return { message: "Öğrenci bulunamadı." };
  if (!advisor) return { message: "Danışman listeden seçilmeli." };
  if (student.advisorId === advisor.id) return { message: "Öğrencinin danışmanı zaten bu kişi." };
  await prisma.$transaction([
    prisma.user.update({ where: { id: student.id }, data: { advisorId: advisor.id } }),
    prisma.advisorChange.create({
      data: { studentId: student.id, oldAdvisorId: student.advisorId, newAdvisorId: advisor.id, changedById: actor.id },
    }),
  ]);
  await audit(actor.id, "danisman.degistirildi", { type: "user", id: student.id }, { from: student.advisorId, to: advisor.id });
  refresh();
  return { ok: true, message: `${student.name}: danışman ${advisor.name} olarak değiştirildi.` };
}
