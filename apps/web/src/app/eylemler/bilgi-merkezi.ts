"use server";
// Komisyonun Bilgi Merkezi düzenlemeleri (GR-03, GR-07). Her eylem kullanıcıyı yeniden doğrular, yalnızca kendi
// birimine dokunur ve denetim kaydı yazar (FO-04).
import { refresh } from "next/cache";
import { STATUS_NAMES } from "@/components/ui";
import { prisma } from "@/lib/db";
import { announcementSchema, fieldErrors, infoSettingsSchema, infoStepSchema } from "@/lib/dogrulama";
import { audit } from "@/lib/kayit-defteri";
import { requireActionUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

/** Doğrulama hatası: ilk hata iletisi, alan hataları ve girilen değerler (form yeniden kurulunca değerler kaybolmasın). */
function invalid(errors: Record<string, string>, formData: FormData): ActionState {
  const values: Record<string, string> = {};
  for (const key of new Set(formData.keys())) {
    if (!key.startsWith("$")) values[key] = formData.getAll(key).map(String).join("\n");
  }
  return { errors, values, message: Object.values(errors)[0] };
}

export async function adimGuncelle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const parsed = infoStepSchema.safeParse({
    ...Object.fromEntries(formData),
    statuses: formData.getAll("statuses").map(String),
  });
  if (!parsed.success) return invalid(fieldErrors(parsed.error), formData);
  const { stepId, ...data } = parsed.data;
  const step = await prisma.infoStep.findFirst({ where: { id: stepId, unitId: actor.unitId } });
  if (!step) return { message: "Adım bulunamadı." };

  // Bir durum yalnızca bir adıma bağlanabilir; yoksa öğrenciye iki adım birden işaretlenir (GR-04).
  const others = await prisma.infoStep.findMany({
    where: { unitId: actor.unitId, id: { not: step.id }, statuses: { hasSome: data.statuses } },
    select: { number: true, statuses: true },
  });
  for (const other of others) {
    const clash = data.statuses.find((s) => other.statuses.includes(s));
    if (clash) {
      const message = `${STATUS_NAMES[clash]} zaten ${other.number}. adıma bağlı; önce oradan kaldır.`;
      return invalid({ statuses: message }, formData);
    }
  }

  await prisma.infoStep.update({ where: { id: step.id }, data });
  await audit(actor.id, "bilgi.adim_guncellendi", { type: "info_step", id: step.id }, { number: step.number });
  refresh();
  return { ok: true, message: `${step.number}. adım kaydedildi.` };
}

export async function duyuruKaydet(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const parsed = announcementSchema.safeParse({ ...Object.fromEntries(formData), id: formData.get("id") || undefined });
  if (!parsed.success) return invalid(fieldErrors(parsed.error), formData);
  const { id, ...data } = parsed.data;
  if (id) {
    const existing = await prisma.announcement.findFirst({ where: { id, unitId: actor.unitId } });
    if (!existing) return { message: "Duyuru bulunamadı." };
    await prisma.announcement.update({ where: { id }, data });
    await audit(actor.id, "bilgi.duyuru_kaydedildi", { type: "announcement", id });
    refresh();
    return { ok: true, message: "Duyuru güncellendi." };
  }
  const created = await prisma.announcement.create({ data: { ...data, unitId: actor.unitId } });
  await audit(actor.id, "bilgi.duyuru_kaydedildi", { type: "announcement", id: created.id }, { yeni: true });
  refresh();
  return { ok: true, message: "Duyuru yayımlandı." };
}

export async function duyuruYayinDurumu(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.announcement.findFirst({ where: { id, unitId: actor.unitId } });
  if (!existing) return { message: "Duyuru bulunamadı." };
  const isPublished = formData.get("publish") === "true";
  await prisma.announcement.update({ where: { id }, data: { isPublished } });
  await audit(actor.id, "bilgi.duyuru_yayin", { type: "announcement", id }, { isPublished });
  refresh();
  return { ok: true, message: isPublished ? "Duyuru yeniden yayında." : "Duyuru yayından kaldırıldı." };
}

export async function bilgiAyarlariGuncelle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const parsed = infoSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(fieldErrors(parsed.error), formData);
  const { summerStart, summerEnd, termLastDay, yonerge, elKitabi, logbookDeadline } = parsed.data;
  const values: Record<string, unknown> = {
    "basvuru.yaz": { start: summerStart, end: summerEnd },
    "basvuru.donem_ici_son_gun": termLastDay,
    "kaynak.yonerge": yonerge,
    "kaynak.el_kitabi": elKitabi,
    "staj.defter_son_teslim": logbookDeadline, // boş dizgi: tarih yok
  };
  await prisma.$transaction(
    Object.entries(values).map(([key, value]) =>
      prisma.setting.upsert({
        where: { unitId_key: { unitId: actor.unitId, key } },
        update: { value: value as never },
        create: { unitId: actor.unitId, key, value: value as never },
      }),
    ),
  );
  await audit(actor.id, "bilgi.ayarlar_guncellendi", { type: "unit", id: actor.unitId }, values as never);
  refresh();
  return { ok: true, message: "Dönemler ve kaynak adresleri kaydedildi." };
}
