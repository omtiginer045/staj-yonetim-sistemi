"use server";
// Komisyon: başvuru onayı ve reddi (GR-22), staj bürosuna toplu gönderim (GR-23), büro ayarları (GR-24),
// onay belgesi (GR-25), demo başvurularını yeniden kurma. Her eylem komisyonu yeniden doğrular ve yalnızca kendi
// biriminin başvurularına dokunur; kararlar denetim kaydına yazılır (FO-04).
import { refresh } from "next/cache";
import { seedDemoApplications } from "../../../prisma/demo-basvurulari";
import { DOCUMENT_NAMES, MAX_UPLOAD_BYTES, requiredDocuments, type InternshipKind } from "@/lib/basvuru";
import { emitEvent } from "@/lib/bildirim/olay";
import { formatDay } from "@/lib/bildirim/sablonlar";
import { prisma } from "@/lib/db";
import { putFile } from "@/lib/depolama";
import { isSmtpConfigured, sendMail } from "@/lib/eposta";
import { audit } from "@/lib/kayit-defteri";
import {
  approveProblem,
  DISPATCH_METHODS,
  dispatchFileName,
  dispatchMail,
  dispatchProblem,
  officeSheet,
  OFFICE_COLUMNS,
  rejectProblem,
  type DispatchMethod,
} from "@/lib/komisyon";
import { loadOfficeSettings, OFFICE_SETTING_KEYS } from "@/lib/komisyon-veri";
import { demoApprovalLetter } from "@/lib/sahte-pdf";
import { changeStatus } from "@/lib/staj-durumu";
import { todayIsoInTurkey } from "@/lib/tarih";
import { buildXlsx, XLSX_CONTENT_TYPE } from "@/lib/xlsx";
import { resetRules } from "@/lib/kurallar-veri";
import { MAIN_UNIT } from "@/lib/ortam";
import { loadPublishedCalendar, replaceCalendar } from "@/lib/takvim";
import { requireActionUser, type CurrentUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

async function unitInternship(actor: CurrentUser, id: unknown) {
  return prisma.internship.findFirst({ where: { id: String(id ?? ""), unitId: actor.unitId } });
}

/** GR-22: onay. Durum değişmez (rapor 11, karar 1); öğrenciye "onaylandı" bildirimi gider. */
export async function basvuruOnayla(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship) return { message: "Başvuru bulunamadı." };
  const problem = approveProblem(internship);
  if (problem) return { message: problem };
  const approved = await prisma.$transaction(async (tx) => {
    const { count } = await tx.internship.updateMany({
      where: { id: internship.id, status: "COMMISSION_REVIEW", approvedAt: null },
      data: { approvedAt: new Date(), approvedById: actor.id },
    });
    if (count === 1) await emitEvent(tx, { type: "COMMISSION_APPROVED", internshipId: internship.id, actorId: actor.id, payload: {} });
    return count === 1;
  });
  if (!approved) return { message: "Başvuru bu arada değişti; sayfayı yenile." };
  await audit(actor.id, "basvuru.onaylandi", { type: "internship", id: internship.id });
  refresh();
  return { ok: true, message: "Başvuru onaylandı. Staj bürosuna toplu gönderimle iletebilirsin." };
}

/** GR-22, GR-17: gerekçeli ret; öğrenci yalnızca seçilen evrakları yeniden yükler. Onay da geri alınır. */
export async function basvuruReddet(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship) return { message: "Başvuru bulunamadı." };
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 1000);
  const fix = formData.getAll("fix").map(String);
  const required = requiredDocuments(internship.kind as InternshipKind, internship.paid);
  const problem = rejectProblem(internship, reason, fix, required);
  if (problem) return { message: problem, errors: { reason: problem }, values: { reason } };
  const moved = await prisma.$transaction(async (tx) => {
    const ok = await changeStatus(tx, internship.id, ["COMMISSION_REVIEW"], "NEEDS_FIX", actor.id, reason, { fixDocuments: fix });
    if (ok) {
      await tx.internship.update({
        where: { id: internship.id },
        data: { rejectedAt: new Date(), fixDocuments: fix as never, approvedAt: null, approvedById: null },
      });
    }
    return ok;
  });
  if (!moved) return { message: "Başvuru bu arada değişti; sayfayı yenile." };
  await audit(actor.id, "basvuru.reddedildi", { type: "internship", id: internship.id }, { fix });
  refresh();
  return { ok: true, message: `Başvuru düzeltmeye gönderildi. Öğrenci şunları yeniden yükleyecek: ${fix.map((k) => DOCUMENT_NAMES[k as keyof typeof DOCUMENT_NAMES] ?? k).join(", ")}.` };
}

/**
 * GR-23: seçilen onaylı başvurular tek Excel ekiyle staj bürosuna. E-posta gönderilemezse durumlar değişmez;
 * demoda ve "yalnızca Excel indir" yönteminde e-posta gitmez, gönderim yine geçerlidir (rapor 11, karar 6).
 */
export async function buroyaGonder(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const ids = [...new Set(formData.getAll("ids").map(String))];
  const settings = await loadOfficeSettings(actor.unitId);
  const found = await prisma.internship.findMany({
    where: { id: { in: ids }, unitId: actor.unitId },
    include: { student: { select: { name: true, email: true, studentNumber: true } } },
  });
  const problem = dispatchProblem(ids, found, settings);
  if (problem) return { message: problem };

  const today = todayIsoInTurkey();
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
  const sheet = officeSheet(
    found.map((i) => ({
      studentNumber: i.student.studentNumber, studentName: i.student.name, studentEmail: i.student.email,
      kind: i.kind, abroad: i.abroad, paid: i.paid, companyName: i.companyName, companyCity: i.companyCity,
      companyPhone: i.companyPhone, companyEmail: i.companyEmail, engineerName: i.engineerName, engineerTitle: i.engineerTitle,
      startDate: iso(i.startDate), endDate: iso(i.endDate), workdays: i.workdays, saturdayWork: i.saturdayWork, approvedAt: i.approvedAt,
    })),
  );
  const bytes = buildXlsx("Staj listesi", sheet, OFFICE_COLUMNS.map(([, width]) => width));
  const fileName = dispatchFileName(today, found.length);
  const storageKey = await putFile(bytes, XLSX_CONTENT_TYPE);

  let status: "SENT" | "NOT_SENT" | "FAILED";
  let detail: string | null = null;
  if (settings.method === "indir") {
    status = "NOT_SENT";
    detail = "Yöntem: yalnızca Excel indir. Dosyayı staj bürosuna sen ilet.";
  } else if (actor.unitIsDemo) {
    status = "NOT_SENT";
    detail = "Demo ortamı: e-posta gönderilmez.";
  } else if (!isSmtpConfigured()) {
    status = "FAILED";
    detail = "SMTP ayarlanmamış (SMTP_URL); e-posta gönderilemedi.";
  } else {
    const unit = await prisma.unit.findUniqueOrThrow({ where: { id: actor.unitId }, select: { name: true } });
    const sent = await sendMail({
      ...dispatchMail(settings.email!, unit.name, found.length, today),
      attachments: [{ filename: fileName, content: Buffer.from(bytes), contentType: XLSX_CONTENT_TYPE }],
    });
    status = sent ? "SENT" : "FAILED";
    detail = sent ? null : "E-posta gönderilemedi (ayrıntı sunucu logunda).";
  }

  const dispatch = await prisma.officeDispatch.create({
    data: {
      unitId: actor.unitId, sentById: actor.id, recipient: settings.method === "eposta" ? settings.email : null, method: settings.method,
      status, detail, fileName, storageKey,
      internships: status === "FAILED" ? undefined : { connect: found.map((i) => ({ id: i.id })) },
    },
  });
  await audit(actor.id, "buro.gonderim", { type: "office_dispatch", id: dispatch.id }, { count: found.length, status });
  if (status === "FAILED") {
    refresh();
    return { message: `${detail} Başvuruların durumu değişmedi; Excel dosyasını gönderim geçmişinden indirebilirsin.` };
  }

  await prisma.$transaction(async (tx) => {
    for (const i of found) {
      await changeStatus(tx, i.id, ["COMMISSION_REVIEW"], "SENT_TO_OFFICE", actor.id, "Staj bürosuna gönderildi.");
    }
  });
  refresh();
  const how = status === "SENT" ? `${settings.email} adresine e-postayla gönderildi` : detail;
  return { ok: true, message: `${found.length} başvuru staj bürosuna gönderildi olarak işaretlendi. ${how}`, url: `/api/gonderimler/${dispatch.id}` };
}

/** GR-24: staj bürosunun adresi ve gönderim yöntemi. */
export async function buroAyarlariniKaydet(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  const email = String(formData.get("email") ?? "").trim().toLocaleLowerCase("tr-TR");
  const method = String(formData.get("method") ?? "") as DispatchMethod;
  const values = { email, method };
  if (!(method in DISPATCH_METHODS)) return { message: "Gönderim yöntemini seç.", values };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: "Geçerli bir e-posta adresi yaz.", errors: { email: "Geçerli bir e-posta adresi yaz." }, values };
  if (method === "eposta" && !email) return { message: "E-postayla gönderim için adres gerekli.", errors: { email: "Adres gerekli." }, values };
  const upsert = (key: string, value: unknown) =>
    prisma.setting.upsert({
      where: { unitId_key: { unitId: actor.unitId, key } },
      update: { value: value as never },
      create: { unitId: actor.unitId, key, value: value as never },
    });
  await prisma.$transaction([upsert(OFFICE_SETTING_KEYS.email, email || null), upsert(OFFICE_SETTING_KEYS.method, method)]);
  await audit(actor.id, "buro.ayarlar", { type: "unit", id: actor.unitId }, values);
  refresh();
  return { ok: true, message: "Staj bürosu ayarları kaydedildi." };
}

async function saveApprovalLetter(actor: CurrentUser, internshipId: string, bytes: Uint8Array, fileName: string) {
  const storageKey = await putFile(bytes, "application/pdf");
  const doc = await prisma.$transaction(async (tx) => {
    const created = await tx.document.create({ data: { internshipId, kind: "APPROVAL_LETTER", storageKey, fileName, uploadedById: actor.id } });
    await emitEvent(tx, { type: "APPROVAL_LETTER", internshipId, actorId: actor.id, payload: {} });
    return created;
  });
  await audit(actor.id, "onay_belgesi.yuklendi", { type: "document", id: doc.id });
}

function approvalLetterProblem(internship: { status: string; approvedAt: Date | null }): string | null {
  const approvedOrLater = internship.approvedAt || !["DRAFT", "AI_CHECK", "NEEDS_FIX", "COMMISSION_REVIEW"].includes(internship.status);
  return approvedOrLater ? null : "Onay belgesi yalnızca onaylanmış başvuruya eklenir.";
}

/** GR-25: komisyonun imzalı onay belgesi (PDF). Demoda kapalı: yayına gerçek belge girmesin. */
export async function onayBelgesiYukle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (actor.unitIsDemo) return { message: "Demo ortamında dosya yüklenmez; örnek onay belgesini ekle." };
  const internship = await unitInternship(actor, formData.get("internshipId"));
  if (!internship) return { message: "Başvuru bulunamadı." };
  const problem = approvalLetterProblem(internship);
  if (problem) return { message: problem };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { message: "Bir PDF dosyası seç." };
  if (file.size > MAX_UPLOAD_BYTES) return { message: "Dosya en çok 4 MB olabilir." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return { message: "Yalnızca PDF dosyası yüklenebilir." };
  await saveApprovalLetter(actor, internship.id, bytes, "onay-belgesi.pdf");
  refresh();
  return { ok: true, message: "Onay belgesi eklendi; öğrenciye bildirildi." };
}

/** Demo: GR-25'i göstermek için "DEMO - SAHTE" yazan küçük bir onay belgesi üretilir. */
export async function demoOnayBelgesiEkle(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (!actor.unitIsDemo) return { message: "Bu işlem yalnızca demo ortamında yapılabilir." };
  const internship = await prisma.internship.findFirst({
    where: { id: String(formData.get("internshipId") ?? ""), unitId: actor.unitId },
    include: { student: { select: { name: true, studentNumber: true } } },
  });
  if (!internship) return { message: "Başvuru bulunamadı." };
  const problem = approvalLetterProblem(internship);
  if (problem) return { message: problem };
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
  const pdf = demoApprovalLetter({
    studentName: internship.student.name,
    studentNumber: internship.student.studentNumber,
    companyName: internship.companyName,
    period: `${formatDay(iso(internship.startDate))} - ${formatDay(iso(internship.endDate))}`,
    date: formatDay(todayIsoInTurkey()),
  });
  await saveApprovalLetter(actor, internship.id, pdf, "demo-onay-belgesi.pdf");
  refresh();
  return { ok: true, message: "Örnek (sahte) onay belgesi eklendi; öğrenciye bildirildi." };
}

/** Demo: ortak komisyon hesabında ziyaretçilerin tükettiği sahte başvurular ve gönderimler baştan kurulur. */
export async function demoBasvurulariniYenidenKur(): Promise<ActionState> {
  const actor = await requireActionUser(["COMMISSION"]);
  if (!actor.unitIsDemo) return { message: "Bu işlem yalnızca demo ortamında yapılabilir." };
  const count = await seedDemoApplications(prisma, actor.unitId);
  await resetRules(prisma, actor.unitId);
  // Takvim de sıfırlanır (GR-80): yayında data/ dosyası olmadığı için ana birimin yayımdaki takvimi kopyalanır.
  const main = await prisma.unit.findUnique({ where: { shortName: MAIN_UNIT }, select: { id: true } });
  if (main) {
    const calendar = await loadPublishedCalendar(main.id);
    await prisma.$transaction(async (tx) => {
      await tx.calendarDraft.deleteMany({ where: { unitId: actor.unitId } });
      if (calendar.years.length) await replaceCalendar(tx, actor.unitId, calendar);
    });
  }
  await audit(actor.id, "demo.basvurular_yeniden_kuruldu", { type: "unit", id: actor.unitId }, { count });
  refresh();
  return { ok: true, message: `${count} demo başvurusu, gönderim geçmişi, takvim, form sürümleri ve maddeler baştan kuruldu.` };
}
