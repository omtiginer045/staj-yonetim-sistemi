"use server";
// GR-81: evrak şablonlarının sürümleri. GR-82: kontrol maddeleri. Kurallar src/lib/form-surumleri.ts ve
// src/lib/kural-seti.ts'te (saf). Her değişiklik audit_logs'a yazılır.
import { refresh } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { MAX_UPLOAD_BYTES } from "@/lib/basvuru";
import { prisma } from "@/lib/db";
import { deleteFiles, putFile } from "@/lib/depolama";
import { deactivateProblem, fileKind, parseVersion, VERSION_FIELDS, type VersionInput } from "@/lib/form-surumleri";
import { audit } from "@/lib/kayit-defteri";
import { nextRulesetVersion, planRuleset } from "@/lib/kural-seti";
import { loadRuleset } from "@/lib/kurallar-veri";
import { requireActionUser, type CurrentUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

const DEMO_ONLY_TOGGLE = "Demo ortamında sürüm ve dosya eklenmez; sürümleri yürürlüğe alıp kaldırabilirsin.";
const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

function entered(formData: FormData): Record<string, string> {
  return Object.fromEntries([...formData.entries()].filter(([k, v]) => !k.startsWith("$") && typeof v === "string") as [string, string][]);
}

async function readForm(formData: FormData): Promise<{ bytes: Uint8Array; contentType: string; name: string } | { problem: string }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { problem: "Boş formun dosyasını seç." };
  if (file.size > MAX_UPLOAD_BYTES) return { problem: "Dosya en çok 4 MB olabilir." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = fileKind(bytes, file.name);
  return kind ? { bytes, contentType: kind.contentType, name: file.name.slice(-150) } : { problem: "Yalnızca PDF, DOCX ya da XLSX yüklenebilir." };
}

const unitVersion = (actor: CurrentUser, formData: FormData) =>
  prisma.formVersion.findFirst({
    where: { id: text(formData, "versionId"), document: { unitId: actor.unitId } },
    include: { document: { select: { shortName: true, versions: { select: { id: true, isActive: true } } } } },
  });

export async function surumEkle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (actor.unitIsDemo) return { message: DEMO_ONLY_TOGGLE };
  const document = await prisma.infoDocument.findFirst({ where: { id: text(formData, "documentId"), unitId: actor.unitId }, include: { versions: { select: { label: true } } } });
  if (!document) return { message: "Evrak bulunamadı; sayfayı yenile." };
  const input = Object.fromEntries(VERSION_FIELDS.map((f) => [f, text(formData, f)])) as VersionInput;
  const parsed = parseVersion(document.shortName, input, document.versions);
  if (!parsed.ok) return { errors: parsed.errors, values: entered(formData), message: Object.values(parsed.errors)[0] };
  const file = await readForm(formData);
  if ("problem" in file) return { errors: { file: file.problem }, values: entered(formData), message: file.problem };
  const { label, publishedOn, header } = parsed.version;
  const storageKey = await putFile(file.bytes, file.contentType);
  // Aynı sürümü iki üye birden eklerse ikincisi eklenmez.
  const { count } = await prisma.formVersion.createMany({
    data: [{
      documentId: document.id, label, publishedOn: publishedOn ? new Date(`${publishedOn}T00:00:00Z`) : null, storageKey, fileName: file.name,
      ...(header ? { header: header as unknown as Prisma.InputJsonValue } : {}),
    }],
    skipDuplicates: true,
  });
  if (count !== 1) {
    await deleteFiles([storageKey]);
    return { values: entered(formData), message: `${label} bu arada eklendi; sayfayı yenile.` };
  }
  await audit(actor.id, "sablon.surum_eklendi", { type: "info_document", id: document.id }, { evrak: document.shortName, surum: label });
  refresh();
  return { ok: true, message: `${document.shortName} ${label} eklendi ve yürürlüğe girdi.` };
}

export async function surumDosyasiYukle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (actor.unitIsDemo) return { message: DEMO_ONLY_TOGGLE };
  const version = await unitVersion(actor, formData);
  if (!version) return { message: "Sürüm bulunamadı; sayfayı yenile." };
  const file = await readForm(formData);
  if ("problem" in file) return { message: file.problem };
  const storageKey = await putFile(file.bytes, file.contentType);
  await prisma.formVersion.update({ where: { id: version.id }, data: { storageKey, fileName: file.name } });
  if (version.storageKey) await deleteFiles([version.storageKey]);
  await audit(actor.id, "sablon.dosya_yuklendi", { type: "form_version", id: version.id }, { evrak: version.document.shortName, surum: version.label });
  refresh();
  return { ok: true, message: "Dosya yüklendi." };
}

export async function surumDurumu(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const version = await unitVersion(actor, formData);
  if (!version) return { message: "Sürüm bulunamadı; sayfayı yenile." };
  const isActive = formData.get("isActive") === "true";
  const problem = isActive ? null : deactivateProblem(version.document.shortName, version.id, version.document.versions);
  if (problem) return { message: problem };
  await prisma.formVersion.update({ where: { id: version.id }, data: { isActive } });
  await audit(actor.id, isActive ? "sablon.yururluge_alindi" : "sablon.yururlukten_kaldirildi", { type: "form_version", id: version.id }, { evrak: version.document.shortName, surum: version.label });
  refresh();
  return { ok: true, message: `${version.label} ${isActive ? "yürürlüğe alındı" : "yürürlükten kaldırıldı"}.` };
}

/** Yanlış girilmiş bir sürüm için; yalnızca yürürlükte olmayan sürüm silinir. */
export async function surumSil(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (actor.unitIsDemo) return { message: DEMO_ONLY_TOGGLE };
  const version = await unitVersion(actor, formData);
  if (!version) return { message: "Sürüm bulunamadı; sayfayı yenile." };
  const { count } = await prisma.formVersion.deleteMany({ where: { id: version.id, isActive: false } });
  if (count !== 1) return { message: "Önce sürümü yürürlükten kaldır." };
  if (version.storageKey) await deleteFiles([version.storageKey]);
  await audit(actor.id, "sablon.surum_silindi", { type: "form_version", id: version.id }, { evrak: version.document.shortName, surum: version.label });
  refresh();
  return { ok: true, message: `${version.label} silindi.` };
}

/** Yeni kural seti sürümü. Eski denetim sonuçları kendi sürümüyle kalır (FO-09). */
export async function maddeleriYayimla(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const { unitId } = actor;
  const { version, items } = await loadRuleset(unitId);
  if (version !== text(formData, "version")) return { message: "Maddeler bu arada değişti; sayfayı yenileyip yeniden dene." };
  const active = new Set(items.map((i) => i.number).filter((n) => formData.get(`active-${n}`) === "on"));
  const plan = planRuleset(items, active, new Map(items.map((i) => [i.number, text(formData, `title-${i.number}`)])));
  if (!plan.ok) return { message: plan.message, values: entered(formData) };
  const published = await prisma.$transaction(async (tx) => {
    const versions = await tx.checkItem.findMany({ where: { unitId }, distinct: ["rulesetVersion"], select: { rulesetVersion: true } });
    const next = nextRulesetVersion(versions.map((v) => v.rulesetVersion));
    const { count } = await tx.unit.updateMany({ where: { id: unitId, rulesetVersion: version }, data: { rulesetVersion: next } });
    if (count !== 1) return null;
    await tx.checkItem.createMany({
      data: plan.items.map(({ number, title, decisionType, isActive }) => ({ unitId, rulesetVersion: next, number, title, decisionType, isActive })),
    });
    return next;
  });
  if (!published) return { message: "Maddeler bu arada değişti; sayfayı yenileyip yeniden dene." };
  await audit(actor.id, "maddeler.yayimlandi", { type: "unit", id: unitId }, { surum: published, changes: plan.changes });
  refresh();
  return { ok: true, message: `Sürüm ${published} yayımlandı: ${plan.changes.join("; ")}. Yeni denetimler bunu kullanır.` };
}
