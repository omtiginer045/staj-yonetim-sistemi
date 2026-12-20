"use server";
// Defter, sicil fişi, staj onayı ve danışmana aktarım (GR-40…GR-53; rapor 12). Öğrenci defterini ve video linkini
// yükler; yapay zekâ arka planda özetler ve kontrol eder (uyarı). Komisyon sayfa reddeder ya da defteri kabul eder,
// sicil fişini yükler, stajı onaylar ve toplu aktarır. Danışman "not girildi" der. Kararlar denetim kaydına yazılır.
import { refresh } from "next/cache";
import { after } from "next/server";
import { MAX_UPLOAD_BYTES } from "@/lib/basvuru";
import { emitEvent } from "@/lib/bildirim/olay";
import { formatDay } from "@/lib/bildirim/sablonlar";
import { prisma } from "@/lib/db";
import {
  approveInternshipProblem,
  gradeProblem,
  LOGBOOK_UPLOAD_STATUSES,
  pageRejectProblem,
  parsePageList,
  RECORD_UPLOAD_STATUSES,
  transferProblem,
  videoUrlProblem,
} from "@/lib/defter-kurallari";
import { runLogbookCheck } from "@/lib/defter-denetimi";
import { canRetryCheck } from "@/lib/denetim";
import { copyFile, putFile } from "@/lib/depolama";
import { audit } from "@/lib/kayit-defteri";
import { KVKK_TEXT_VERSION } from "@/lib/kvkk";
import { simplePdf } from "@/lib/sahte-pdf";
import { changeStatus } from "@/lib/staj-durumu";
import { todayIsoInTurkey } from "@/lib/tarih";
import { requireActionUser, type CurrentUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

async function ownInternship(user: CurrentUser, id: unknown) {
  return prisma.internship.findFirst({ where: { id: String(id ?? ""), studentId: user.id } });
}

async function unitInternship(user: CurrentUser, id: unknown) {
  return prisma.internship.findFirst({ where: { id: String(id ?? ""), unitId: user.unitId } });
}

async function readPdf(formData: FormData): Promise<{ bytes: Uint8Array; name: string } | { problem: string }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { problem: "Bir PDF dosyası seçin." };
  if (file.size > MAX_UPLOAD_BYTES) return { problem: "Dosya en çok 4 MB olabilir. Daha düşük çözünürlükte (150 dpi, gri tonlama) tarayın." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return { problem: "Yalnızca PDF dosyası yüklenebilir." };
  return { bytes, name: file.name.split(/[\\/]/).pop()!.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "defter.pdf" };
}

async function recordConsent(user: CurrentUser) {
  const existing = await prisma.consentRecord.findFirst({ where: { userId: user.id, textVersion: KVKK_TEXT_VERSION } });
  if (!existing) await prisma.consentRecord.create({ data: { userId: user.id, textVersion: KVKK_TEXT_VERSION } });
}

/** Defter kaydını yazar, gerekirse durumu incelemeye alır ve denetimi arka planda başlatır. */
async function saveLogbook(user: CurrentUser, internship: { id: string; status: string }, storageKey: string, fileName: string, extra: { sampleName?: string } = {}) {
  const doc = await prisma.$transaction(async (tx) => {
    const created = await tx.document.create({
      data: { internshipId: internship.id, kind: "LOGBOOK", storageKey, fileName, uploadedById: user.id, checkStartedAt: new Date(), sampleName: extra.sampleName },
    });
    if (internship.status === "LOGBOOK_PENDING") {
      await changeStatus(tx, internship.id, ["LOGBOOK_PENDING"], "LOGBOOK_REVIEW", user.id, "Staj defteri ve video linki yüklendi.");
      await tx.internship.update({ where: { id: internship.id }, data: { rejectedPages: [] } });
    }
    return created;
  });
  await audit(user.id, "defter.yuklendi", { type: "document", id: doc.id }, extra.sampleName ? { sample: extra.sampleName } : undefined);
  after(() => runLogbookCheck(doc.id, { claimed: true }));
}

function videoFrom(formData: FormData): { url: string } | { problem: string } {
  const url = String(formData.get("videoUrl") ?? "").trim();
  const problem = videoUrlProblem(url);
  return problem ? { problem } : { url };
}

/** GR-40, GR-44: defter (tek PDF) ve video linki. Demoda dosya yüklenmez. */
export async function defterYukle(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  if (user.unitIsDemo) return { message: "Demo ortamında dosya yüklenmez; örnek defterlerden birini seçin." };
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship || !LOGBOOK_UPLOAD_STATUSES.includes(internship.status)) return { message: "Bu aşamada defter yüklenmez." };
  if (formData.get("consent") !== "on") return { message: "Yüklemeden önce aydınlatma metnini onaylayın.", values: { videoUrl: String(formData.get("videoUrl") ?? "") } };
  const video = videoFrom(formData);
  if ("problem" in video) return { message: video.problem, errors: { videoUrl: video.problem }, values: { videoUrl: String(formData.get("videoUrl") ?? "") } };
  const pdf = await readPdf(formData);
  if ("problem" in pdf) return { message: pdf.problem, values: { videoUrl: video.url } };
  await recordConsent(user);
  await prisma.internship.update({ where: { id: internship.id }, data: { videoUrl: video.url } });
  await saveLogbook(user, internship, await putFile(pdf.bytes, "application/pdf"), pdf.name);
  refresh();
  return { ok: true, message: "Defteriniz yüklendi; yapay zekâ özeti ve kontrolü birkaç dakika içinde hazır olur." };
}

/** Demo: sahte defterlerden biri seçilir (yayına gerçek belge girmez). */
export async function demoDefterSec(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  if (!user.unitIsDemo) return { message: "Örnek defterler yalnızca demo ortamındadır." };
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship || !LOGBOOK_UPLOAD_STATUSES.includes(internship.status)) return { message: "Bu aşamada defter yüklenmez." };
  if (formData.get("consent") !== "on") return { message: "Önce aydınlatma metnini onaylayın.", values: { videoUrl: String(formData.get("videoUrl") ?? "") } };
  const video = videoFrom(formData);
  if ("problem" in video) return { message: video.problem, errors: { videoUrl: video.problem }, values: { videoUrl: String(formData.get("videoUrl") ?? "") } };
  const sample = await prisma.demoSample.findFirst({ where: { id: String(formData.get("sampleId") ?? ""), unitId: user.unitId, kind: "LOGBOOK" } });
  if (!sample) return { message: "Örnek defter bulunamadı.", values: { videoUrl: video.url } };
  const storageKey = await copyFile(sample.storageKey);
  if (!storageKey) return { message: "Örnek defterin dosyası bulunamadı." };
  await recordConsent(user);
  await prisma.internship.update({ where: { id: internship.id }, data: { videoUrl: video.url } });
  await saveLogbook(user, internship, storageKey, sample.fileName, { sampleName: sample.fileName });
  refresh();
  return { ok: true, message: `${sample.fileName} seçildi; yapay zekâ özeti ve kontrolü birkaç dakika içinde hazır olur.` };
}

/** Defter denetimi hata verdiyse ya da takıldıysa yeniden başlatır (öğrenci ya da komisyon). */
export async function defterYenidenDenet(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT", "COMMISSION"]);
  const internship = user.role === "STUDENT" ? await ownInternship(user, formData.get("internshipId")) : await unitInternship(user, formData.get("internshipId"));
  if (!internship) return { message: "Staj bulunamadı." };
  const doc = await prisma.document.findFirst({ where: { internshipId: internship.id, kind: "LOGBOOK" }, orderBy: { createdAt: "desc" } });
  if (!doc || !canRetryCheck(doc)) return { message: "Denetim sürüyor; biraz bekleyin." };
  after(() => runLogbookCheck(doc.id));
  refresh();
  return { ok: true, message: "Defter denetimi yeniden başlatıldı." };
}

/** GR-43: komisyon belirli sayfaları reddeder; öğrenci defterin tamamını yeniden yükler (rapor 12, karar 3). */
export async function sayfaReddet(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship) return { message: "Staj bulunamadı." };
  const values = { pages: String(formData.get("pages") ?? ""), reason: String(formData.get("reason") ?? "") };
  const reason = values.reason.trim().slice(0, 1000);
  const problem = pageRejectProblem(internship.status, reason);
  if (problem) return { message: problem, values };
  const parsed = parsePageList(values.pages);
  if ("problem" in parsed) return { message: parsed.problem, errors: { pages: parsed.problem }, values };
  const note = `Reddedilen sayfalar: ${parsed.pages.join(", ")}. ${reason}`;
  const moved = await prisma.$transaction(async (tx) => {
    const ok = await changeStatus(tx, internship.id, ["LOGBOOK_REVIEW"], "LOGBOOK_PENDING", actor.id, note);
    if (ok) await tx.internship.update({ where: { id: internship.id }, data: { rejectedPages: parsed.pages } });
    return ok;
  });
  if (!moved) return { message: "Staj bu arada değişti; sayfayı yenileyin." };
  await audit(actor.id, "defter.sayfa_reddi", { type: "internship", id: internship.id }, { pages: parsed.pages });
  refresh();
  return { ok: true, message: `Sayfa ${parsed.pages.join(", ")} reddedildi; öğrenci defteri yeniden yükleyecek.` };
}

export async function defterKabulEt(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship || internship.status !== "LOGBOOK_REVIEW") return { message: "Yalnızca incelemedeki defter kabul edilir." };
  if (!internship.videoUrl) return { message: "Öğrenci staj videosunun bağlantısını girmemiş." };
  const moved = await prisma.$transaction(async (tx) => {
    const ok = await changeStatus(tx, internship.id, ["LOGBOOK_REVIEW"], "RECORD_PENDING", actor.id, "Staj defteri ve video kabul edildi.");
    if (ok) await tx.internship.update({ where: { id: internship.id }, data: { logbookAcceptedAt: new Date(), rejectedPages: [] } });
    return ok;
  });
  if (!moved) return { message: "Staj bu arada değişti; sayfayı yenileyin." };
  await audit(actor.id, "defter.kabul", { type: "internship", id: internship.id });
  refresh();
  return { ok: true, message: "Defter kabul edildi. Sicil fişini yükleyip stajı onaylayabilirsiniz." };
}

async function saveRecordSheet(actor: CurrentUser, internshipId: string, bytes: Uint8Array, fileName: string) {
  const storageKey = await putFile(bytes, "application/pdf");
  const doc = await prisma.document.create({ data: { internshipId, kind: "RECORD_SHEET", storageKey, fileName, uploadedById: actor.id } });
  await audit(actor.id, "sicil_fisi.yuklendi", { type: "document", id: doc.id });
}

/** GR-45: komisyon elden aldığı sicil fişini yükler. Sicil fişini yalnızca komisyon görür (rapor 12, karar 5). */
export async function sicilFisiYukle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (actor.unitIsDemo) return { message: "Demo ortamında dosya yüklenmez; örnek sicil fişini ekleyin." };
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship || !RECORD_UPLOAD_STATUSES.includes(internship.status)) return { message: "Bu aşamada sicil fişi yüklenmez." };
  const pdf = await readPdf(formData);
  if ("problem" in pdf) return { message: pdf.problem };
  await saveRecordSheet(actor, internship.id, pdf.bytes, "sicil-fisi.pdf");
  refresh();
  return { ok: true, message: "Sicil fişi eklendi." };
}

export async function demoSicilFisiEkle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (!actor.unitIsDemo) return { message: "Bu işlem yalnızca demo ortamında yapılabilir." };
  const internship = await prisma.internship.findFirst({
    where: { id: String(formData.get("internshipId") ?? ""), unitId: actor.unitId },
    include: { student: { select: { name: true, studentNumber: true } } },
  });
  if (!internship || !RECORD_UPLOAD_STATUSES.includes(internship.status)) return { message: "Bu aşamada sicil fişi yüklenmez." };
  const pdf = simplePdf([
    "DEMO - SAHTE STAJ SICIL FISI",
    "Bu belge Staj Yonetim Sistemi demosu icin uretilmistir; resmi degildir.",
    "",
    `Ogrenci: ${internship.student.name} (${internship.student.studentNumber ?? "-"})`,
    `Isyeri: ${internship.companyName ?? "-"}`,
    "Devam: tam · Calisma: iyi · Degerlendirme: basarili",
    "",
    `Tarih: ${formatDay(todayIsoInTurkey())}`,
    "Isyeri yetkilisi (imza ve muhur yerine demo)",
  ]);
  await saveRecordSheet(actor, internship.id, pdf, "demo-sicil-fisi.pdf");
  refresh();
  return { ok: true, message: "Örnek (sahte) sicil fişi eklendi." };
}

/** GR-50: defter kabul edilmiş, video linki ve sicil fişi tamam → staj onaylanır (RECORD_PENDING → APPROVED). */
export async function stajiOnayla(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship) return { message: "Staj bulunamadı." };
  const hasRecordSheet = (await prisma.document.count({ where: { internshipId: internship.id, kind: "RECORD_SHEET" } })) > 0;
  const problem = approveInternshipProblem({ ...internship, hasRecordSheet });
  if (problem) return { message: problem };
  const moved = await prisma.$transaction((tx) => changeStatus(tx, internship.id, ["RECORD_PENDING"], "APPROVED", actor.id, "Staj komisyonca onaylandı."));
  if (!moved) return { message: "Staj bu arada değişti; sayfayı yenileyin." };
  await audit(actor.id, "staj.onaylandi", { type: "internship", id: internship.id });
  refresh();
  return { ok: true, message: "Staj onaylandı. Başvurular listesindeki \"Danışmana aktarılacak\" filtresinden toplu aktarabilirsiniz." };
}

/** GR-50, GR-52: seçilen onaylı stajlar danışmana aktarılır (APPROVED → TRANSFERRED); danışmana ve öğrenciye bildirim. */
export async function danismanaAktar(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const ids = [...new Set(formData.getAll("ids").map(String))];
  const found = await prisma.internship.findMany({
    where: { id: { in: ids }, unitId: actor.unitId },
    select: { id: true, status: true, student: { select: { name: true, advisorId: true } } },
  });
  const problem = transferProblem(ids, found.map((i) => ({ id: i.id, status: i.status, studentName: i.student.name, hasAdvisor: Boolean(i.student.advisorId) })));
  if (problem) return { message: problem };
  await prisma.$transaction(async (tx) => {
    for (const i of found) await changeStatus(tx, i.id, ["APPROVED"], "TRANSFERRED", actor.id, "Danışmana aktarıldı.");
  });
  await audit(actor.id, "staj.aktarildi", { type: "unit", id: actor.unitId }, { count: found.length, ids: found.map((i) => i.id) });
  refresh();
  return { ok: true, message: `${found.length} staj danışmanlara aktarıldı; danışmanlara ve öğrencilere bildirim gitti.` };
}

/** Danışman: not OBS'ye girildi (rapor 12, karar 7). Durum değişmez; öğrenciye bildirim gider. */
export async function notGirildi(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["ADVISOR"]);
  const internship = await prisma.internship.findFirst({
    where: { id: String(formData.get("internshipId") ?? ""), unitId: actor.unitId },
    select: { id: true, status: true, gradedAt: true, student: { select: { advisorId: true } } },
  });
  if (!internship) return { message: "Staj bulunamadı." };
  const problem = gradeProblem({ status: internship.status, gradedAt: internship.gradedAt, advisorId: internship.student.advisorId }, actor.id);
  if (problem) return { message: problem };
  const marked = await prisma.$transaction(async (tx) => {
    const { count } = await tx.internship.updateMany({ where: { id: internship.id, gradedAt: null }, data: { gradedAt: new Date(), gradedById: actor.id } });
    if (count === 1) await emitEvent(tx, { type: "GRADE_ENTERED", internshipId: internship.id, actorId: actor.id, payload: {} });
    return count === 1;
  });
  if (!marked) return { message: "Not zaten girildi olarak işaretlendi." };
  await audit(actor.id, "staj.not_girildi", { type: "internship", id: internship.id });
  refresh();
  return { ok: true, message: "Not girildi olarak işaretlendi; öğrenciye bildirildi." };
}
