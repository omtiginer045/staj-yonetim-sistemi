"use server";
// Öğrencinin staj başvurusu (GR-10…GR-17). Her eylem öğrenciyi yeniden doğrular ve yalnızca kendi stajına dokunur.
// Denetim, yanıt döndükten sonra arka planda çalışır (after); sayfa AI_CHECK'teyken kendini yeniler.
import { refresh } from "next/cache";
import { after } from "next/server";
import type { DocumentKind, InternshipStatus } from "@/generated/prisma/enums";
import {
  applicationWindow,
  hasActiveApplication,
  lockedFieldsProblem,
  mainFormKind,
  MAX_UPLOAD_BYTES,
  missingDocuments,
  objectionProblem,
  prefillFromSample,
  requiredDocuments,
  resubmitRoute,
  reuploadableDocuments,
  type InternshipKind,
} from "@/lib/basvuru";
import { loadInfoSettings } from "@/lib/bilgi-merkezi-veri";
import { prisma } from "@/lib/db";
import { canRetryCheck, runCheck } from "@/lib/denetim";
import { copyFile, deleteFiles, putFile } from "@/lib/depolama";
import { applicationSchema, fieldErrors } from "@/lib/dogrulama";
import { countWorkdays } from "@/lib/is-gunu";
import { audit } from "@/lib/kayit-defteri";
import { KVKK_TEXT_VERSION } from "@/lib/kvkk";
import { applyDailySteps } from "@/lib/gunluk";
import { changeStatus } from "@/lib/staj-durumu";
import { SGK_MARK_STATUSES } from "@/lib/takip";
import { loadCalendar } from "@/lib/takvim";
import { todayIsoInTurkey } from "@/lib/tarih";
import { requireActionUser, type CurrentUser } from "@/lib/yetki";
import type { ActionState } from "./durum";

const OPEN_STATUSES: InternshipStatus[] = ["DRAFT", "AI_CHECK", "NEEDS_FIX"];
const UPLOAD_KINDS: DocumentKind[] = ["EK1", "EK1A", "EK2", "EK3"];

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

async function ownInternship(user: CurrentUser, id: unknown) {
  return prisma.internship.findFirst({ where: { id: String(id ?? ""), studentId: user.id } });
}

async function activeApplicationExists(studentId: string): Promise<boolean> {
  const rows = await prisma.internship.findMany({ where: { studentId }, select: { status: true } });
  return hasActiveApplication(rows.map((r) => r.status));
}

async function windowProblem(user: CurrentUser, kind: InternshipKind): Promise<string | null> {
  if (user.unitIsDemo) return null; // demo: 2026 yazı geçti; dönem denetimi atlanır (sayfada not)
  const settings = await loadInfoSettings(user.unitId);
  const window = applicationWindow(settings, kind, todayIsoInTurkey());
  return window.open ? null : `Başvuru dönemi kapalı. ${window.text}`;
}

async function recordConsent(user: CurrentUser) {
  const existing = await prisma.consentRecord.findFirst({ where: { userId: user.id, textVersion: KVKK_TEXT_VERSION } });
  if (existing) return;
  await prisma.consentRecord.create({ data: { userId: user.id, textVersion: KVKK_TEXT_VERSION } });
  await audit(user.id, "kvkk.riza", { type: "user", id: user.id }, { textVersion: KVKK_TEXT_VERSION });
}

function enteredValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const key of new Set(formData.keys())) if (!key.startsWith("$")) values[key] = String(formData.get(key) ?? "");
  return values;
}

function invalid(errors: Record<string, string>, formData: FormData): ActionState {
  return { errors, values: enteredValues(formData), message: Object.values(errors)[0] };
}

/** Alana bağlı olmayan hata: ileti gösterilir, girilen değerler form yeniden kurulunca kaybolmaz. */
function failed(message: string, formData: FormData): ActionState {
  return { message, values: enteredValues(formData) };
}

async function workdaysFor(start: string, end: string, saturdayWork: boolean) {
  return countWorkdays(start, end, await loadCalendar(), saturdayWork);
}

/** Başvuru formu (GR-11, GR-12): yeni taslak açar ya da taslağı günceller. */
export async function basvuruKaydet(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const parsed = applicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(fieldErrors(parsed.error), formData);
  const data = parsed.data;
  if (user.unitIsDemo && data.paid) return invalid({ paid: "Demoda yalnızca ücretsiz staj denenebilir (EK-2 ve EK-3 örneği yok)." }, formData);
  const fields = {
    kind: data.kind, abroad: data.abroad, paid: data.paid, saturdayWork: data.saturdayWork,
    companyName: data.companyName, companyCity: data.companyCity, companyPhone: data.companyPhone, companyEmail: data.companyEmail,
    engineerName: data.engineerName, engineerTitle: data.engineerTitle,
    startDate: day(data.startDate), endDate: day(data.endDate),
    workdays: await workdaysFor(data.startDate, data.endDate, data.saturdayWork),
  };

  const id = formData.get("internshipId");
  if (id) {
    const internship = await ownInternship(user, id);
    if (!internship || internship.status !== "DRAFT") return failed("Yalnızca taslak başvuru düzenlenebilir.", formData);
    const locked = lockedFieldsProblem(internship, data);
    if (locked) return failed(locked, formData);
    await prisma.internship.update({ where: { id: internship.id }, data: fields });
    await audit(user.id, "basvuru.guncellendi", { type: "internship", id: internship.id });
    refresh();
    return { ok: true, message: "Başvuru bilgileri kaydedildi." };
  }

  const me = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { advisorId: true } });
  if (!me.advisorId) return failed("Danışman seçmeden başvuru yapılamaz. Profilinizden danışmanınızı seçin.", formData);
  if (await activeApplicationExists(user.id)) return failed("Açık bir başvurunuz var; önce onu tamamlayın.", formData);
  const closed = await windowProblem(user, data.kind);
  if (closed) return failed(closed, formData);
  const created = await prisma.$transaction(async (tx) => {
    const internship = await tx.internship.create({ data: { ...fields, studentId: user.id, unitId: user.unitId } });
    await tx.statusHistory.create({ data: { internshipId: internship.id, toStatus: "DRAFT", changedById: user.id, note: "Başvuru açıldı." } });
    return internship;
  });
  await audit(user.id, "basvuru.olusturuldu", { type: "internship", id: created.id });
  refresh();
  return { ok: true, message: "Başvuru açıldı. Şimdi evraklarınızı yükleyin." };
}

/** Aynı türden henüz denetlenmemiş eski yükleme silinir; denetlenmiş sürümler geçmiş olarak kalır. */
async function replaceUnchecked(internshipId: string, kind: DocumentKind) {
  const old = await prisma.document.findMany({ where: { internshipId, kind, checkResults: { none: {} } }, select: { id: true, storageKey: true } });
  if (!old.length) return;
  await prisma.document.deleteMany({ where: { id: { in: old.map((d) => d.id) } } });
  await deleteFiles(old.map((d) => d.storageKey));
}

/** GR-17: düzeltmede yalnızca hatalı evrak yeniden yüklenir: yapay zekâ reddinde ana form, komisyon reddinde
 * komisyonun seçtikleri (rapor 11, karar 2). */
function uploadProblem(
  internship: { status: InternshipStatus; submittedAt: Date | null; rejectedAt: Date | null; fixDocuments: string[]; kind: InternshipKind; paid: boolean },
  kind: DocumentKind,
) {
  if (internship.status !== "DRAFT") return "Evrak yalnızca taslak başvuruya yüklenebilir.";
  if (!(requiredDocuments(internship.kind, internship.paid) as string[]).includes(kind)) return "Bu evrak bu staj türü için istenmiyor.";
  if (!(reuploadableDocuments(internship) as string[]).includes(kind)) {
    return internship.rejectedAt
      ? "Düzeltmede yalnızca komisyonun istediği evraklar yeniden yüklenebilir."
      : "Düzeltmede yalnızca hatalı bulunan staj kabul formu yeniden yüklenebilir.";
  }
  return null;
}

const safeName = (name: string) => name.split(/[\\/]/).pop()!.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "belge.pdf";

/** GR-13, GR-14: evrak yükleme (KVKK rızasıyla). Demo biriminde kapalıdır: yayına gerçek belge girmesin. */
export async function belgeYukle(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  if (user.unitIsDemo) return { message: "Demo ortamında dosya yüklenmez; örnek belgelerden birini seçin." };
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship) return { message: "Başvuru bulunamadı." };
  const kind = String(formData.get("kind")) as DocumentKind;
  if (!UPLOAD_KINDS.includes(kind)) return { message: "Evrak türü geçersiz." };
  const problem = uploadProblem(internship, kind);
  if (problem) return { message: problem };
  if (formData.get("consent") !== "on") return { errors: { consent: "Yüklemeden önce aydınlatma metnini onaylayın." }, message: "Yüklemeden önce aydınlatma metnini onaylayın." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { message: "Bir PDF dosyası seçin." };
  if (file.size > MAX_UPLOAD_BYTES) return { message: "Dosya en çok 4 MB olabilir. Belgeyi daha düşük çözünürlükte tarayın." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return { message: "Yalnızca PDF dosyası yüklenebilir." };

  await recordConsent(user);
  await replaceUnchecked(internship.id, kind);
  const storageKey = await putFile(bytes, "application/pdf");
  const doc = await prisma.document.create({
    data: { internshipId: internship.id, kind, storageKey, fileName: safeName(file.name), uploadedById: user.id },
  });
  await audit(user.id, "belge.yuklendi", { type: "document", id: doc.id }, { kind });
  refresh();
  return { ok: true, message: "Belge yüklendi." };
}

/** Demo: sahte test setinden örnek belge seçilir. Başvuru yoksa örneğin bilgileriyle taslak açılır. */
export async function ornekSec(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  if (!user.unitIsDemo) return { message: "Örnek belgeler yalnızca demo ortamındadır." };
  if (formData.get("consent") !== "on") return { errors: { consent: "Önce aydınlatma metnini onaylayın." }, message: "Önce aydınlatma metnini onaylayın." };
  const sample = await prisma.demoSample.findFirst({ where: { id: String(formData.get("sampleId") ?? ""), unitId: user.unitId, kind: "EK1" } });
  if (!sample) return { message: "Örnek belge bulunamadı." };

  let internship = await prisma.internship.findFirst({ where: { studentId: user.id, status: { in: OPEN_STATUSES } }, orderBy: { createdAt: "desc" } });
  if (!internship && (await activeApplicationExists(user.id))) return { message: "Açık bir başvurunuz var; önce onu tamamlayın." };
  if (!internship) {
    const me = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { advisorId: true } });
    if (!me.advisorId) return { message: "Danışman seçmeden başvuru yapılamaz. Profilinizden danışmanınızı seçin." };
    const prefill = prefillFromSample(sample.fields as Record<string, unknown>);
    const workdays = prefill.startDate && prefill.endDate ? await workdaysFor(prefill.startDate, prefill.endDate, prefill.saturdayWork) : null;
    internship = await prisma.$transaction(async (tx) => {
      const created = await tx.internship.create({
        data: {
          studentId: user.id, unitId: user.unitId, kind: "SUMMER", paid: false, abroad: prefill.abroad, saturdayWork: prefill.saturdayWork,
          companyName: prefill.companyName, companyPhone: prefill.companyPhone, companyEmail: prefill.companyEmail,
          engineerName: prefill.engineerName, engineerTitle: prefill.engineerTitle,
          startDate: prefill.startDate ? day(prefill.startDate) : null, endDate: prefill.endDate ? day(prefill.endDate) : null, workdays,
        },
      });
      await tx.statusHistory.create({ data: { internshipId: created.id, toStatus: "DRAFT", changedById: user.id, note: `Demo: ${sample.fileName} örneğiyle açıldı.` } });
      return created;
    });
  }
  const kind = mainFormKind(internship.kind as InternshipKind);
  const problem = uploadProblem(internship, kind);
  if (problem) return { message: problem };

  await recordConsent(user);
  await replaceUnchecked(internship.id, kind);
  const storageKey = await copyFile(sample.storageKey);
  if (!storageKey) return { message: "Örnek belgenin dosyası bulunamadı." };
  const doc = await prisma.document.create({
    data: {
      internshipId: internship.id, kind, storageKey, fileName: sample.fileName, uploadedById: user.id,
      uploadedAt: sample.uploadedAt, sampleName: sample.fileName, // madde 21: örneğin yükleme zamanı
    },
  });
  await audit(user.id, "belge.yuklendi", { type: "document", id: doc.id }, { kind, sample: sample.fileName });
  refresh();
  return { ok: true, message: `${sample.fileName} seçildi. Formu kontrol edip başvuruyu gönderin.` };
}

async function latestDocuments(internshipId: string) {
  const docs = await prisma.document.findMany({ where: { internshipId }, orderBy: { createdAt: "desc" } });
  const latest = new Map<DocumentKind, (typeof docs)[number]>();
  for (const doc of docs) if (!latest.has(doc.kind)) latest.set(doc.kind, doc);
  return latest;
}

/** GR-13, GR-15: eksiksiz başvuru denetime gönderilir. */
export async function basvuruGonder(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship || internship.status !== "DRAFT") return { message: "Yalnızca taslak başvuru gönderilebilir." };
  const check = applicationSchema.safeParse({
    kind: internship.kind, abroad: internship.abroad, paid: internship.paid, saturdayWork: internship.saturdayWork,
    companyName: internship.companyName ?? "", companyCity: internship.companyCity ?? "", companyPhone: internship.companyPhone ?? "",
    companyEmail: internship.companyEmail ?? "", engineerName: internship.engineerName ?? "", engineerTitle: internship.engineerTitle ?? "",
    startDate: internship.startDate?.toISOString().slice(0, 10) ?? "", endDate: internship.endDate?.toISOString().slice(0, 10) ?? "",
  });
  if (!check.success) return { message: `Formu tamamlayın: ${Object.values(fieldErrors(check.error))[0]}` };
  const kind = internship.kind as InternshipKind;
  const latest = await latestDocuments(internship.id);
  const missing = missingDocuments(requiredDocuments(kind, internship.paid), [...latest.keys()]);
  if (missing.length) return { message: `Eksik evrak: ${missing.join(", ")}. Eksik evrakla başvuru gönderilemez.` };
  if (!internship.submittedAt) {
    const closed = await windowProblem(user, kind);
    if (closed) return { message: closed };
  }
  const main = latest.get(mainFormKind(kind))!;
  const checkedIds = new Set(
    (await prisma.checkResult.findMany({ where: { documentId: { in: [...latest.values()].map((d) => d.id) } }, select: { documentId: true } })).map((r) => r.documentId),
  );
  const decision = resubmitRoute(
    internship,
    [...latest.values()].map((d) => ({ kind: d.kind, createdAt: d.createdAt, checked: checkedIds.has(d.id) })),
  );
  if ("problem" in decision) return { message: decision.problem };

  // Komisyon reddinden sonra ana form yeniden yüklenmediyse başvuru doğrudan komisyona döner (rapor 11, karar 2).
  if (decision.route === "COMMISSION_REVIEW") {
    const back = await prisma.$transaction(async (tx) => {
      const ok = await changeStatus(tx, internship.id, ["DRAFT"], "COMMISSION_REVIEW", user.id, "Komisyonun istediği evraklar yeniden yüklendi.");
      if (ok) await tx.internship.update({ where: { id: internship.id }, data: { rejectedAt: null, fixDocuments: [] } });
      return ok;
    });
    if (!back) return { message: "Başvuru zaten gönderilmiş." };
    await audit(user.id, "basvuru.yeniden_gonderildi", { type: "internship", id: internship.id });
    refresh();
    return { ok: true, message: "Düzeltilen başvurunuz komisyona iletildi." };
  }

  const moved = await prisma.$transaction(async (tx) => {
    const ok = await changeStatus(tx, internship.id, ["DRAFT"], "AI_CHECK", user.id, "Başvuru denetime gönderildi.");
    if (ok) {
      await tx.internship.update({
        where: { id: internship.id },
        data: { submittedAt: internship.submittedAt ?? new Date(), hasObjection: false, rejectedAt: null, fixDocuments: [] },
      });
      // Denetim başlamış sayılır: "yeniden denet" düğmesi hemen görünmesin, ikinci istek gitmesin.
      await tx.document.update({ where: { id: main.id }, data: { checkStartedAt: new Date(), checkError: null } });
    }
    return ok;
  });
  if (!moved) return { message: "Başvuru zaten gönderilmiş." };
  await audit(user.id, "basvuru.gonderildi", { type: "internship", id: internship.id });
  after(() => runCheck(main.id, { claimed: true }));
  refresh();
  return { ok: true, message: "Başvurunuz gönderildi; yapay zekâ denetimi başladı." };
}

/** Denetim hata verdiyse ya da takıldıysa yeniden başlatır. */
export async function yenidenDenet(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship || internship.status !== "AI_CHECK") return { message: "Başvuru denetimde değil." };
  const main = (await latestDocuments(internship.id)).get(mainFormKind(internship.kind as InternshipKind));
  if (!main || !canRetryCheck(main)) return { message: "Denetim sürüyor; biraz bekleyin." };
  after(() => runCheck(main.id));
  refresh();
  return { ok: true, message: "Denetim yeniden başlatıldı." };
}

/** GR-17: düzeltmeye başla → taslak; yalnızca ana form yeniden yüklenir. */
export async function duzeltmeyeBasla(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship) return { message: "Başvuru bulunamadı." };
  const moved = await prisma.$transaction((tx) => changeStatus(tx, internship.id, ["NEEDS_FIX"], "DRAFT", user.id, "Öğrenci düzeltmeye başladı."));
  if (!moved) return { message: "Başvuru düzeltme beklemiyor." };
  refresh();
  return { ok: true, message: "Hatalı belgeyi yeniden yükleyip başvuruyu tekrar gönderin." };
}

/** GR-16: yanlış bulunan maddelere gerekçeli itiraz; başvuru "itirazlı" işaretiyle komisyona gider. */
export async function itirazlaGonder(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship || internship.status !== "NEEDS_FIX") return { message: "Başvuru düzeltme beklemiyor." };
  if (internship.rejectedAt) return { message: "Komisyonun düzeltme isteğine itiraz edilmez; istenen evrakları yeniden yükleyin." };
  const main = (await latestDocuments(internship.id)).get(mainFormKind(internship.kind as InternshipKind));
  const result = main
    ? await prisma.checkResult.findFirst({ where: { documentId: main.id }, orderBy: { createdAt: "desc" }, include: { items: true } })
    : null;
  if (!result) return { message: "Bu başvurunun denetim sonucu yok; belgeyi yeniden yükleyin." };
  const wrong = result.items.filter((i) => !i.passed).map((i) => i.item);
  const reasons: Record<number, string> = {};
  for (const item of wrong) reasons[item] = String(formData.get(`reason-${item}`) ?? "").trim();
  const problem = objectionProblem(wrong, reasons);
  if (problem) return invalid({ _: problem }, formData);

  const moved = await prisma.$transaction(async (tx) => {
    const ok = await changeStatus(tx, internship.id, ["NEEDS_FIX"], "COMMISSION_REVIEW", user.id, `İtirazlı gönderildi (madde ${wrong.join(", ")}).`);
    if (ok) {
      await tx.objection.createMany({ data: wrong.map((item) => ({ internshipId: internship.id, checkResultId: result.id, item, reason: reasons[item].slice(0, 1000) })) });
      await tx.internship.update({ where: { id: internship.id }, data: { hasObjection: true } });
    }
    return ok;
  });
  if (!moved) return { message: "Başvuru zaten gönderilmiş." };
  await audit(user.id, "basvuru.itiraz", { type: "internship", id: internship.id }, { items: wrong });
  refresh();
  return { ok: true, message: "Başvurunuz itirazınızla birlikte komisyona gönderildi." };
}

/**
 * Yalnızca demo: yayındaki demo öğrenci hesabı herkesin ortak hesabıdır. Bir ziyaretçi başvuru gönderdiğinde
 * hesap o başvuruda kalmasın diye öğrenci kendi demo başvurularını (belgeler, denetim sonuçları, itirazlar,
 * bildirimler, dosyalar), chatbot sorularını, rıza kaydını ve Telegram bağlantısını silip baştan başlayabilir. Gerçek birimlerde bu eylem çalışmaz.
 */
export async function demoBasvurusunuSifirla(): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  if (!user.unitIsDemo) return { message: "Bu işlem yalnızca demo ortamında yapılabilir." };
  const internships = await prisma.internship.findMany({ where: { studentId: user.id, unitId: user.unitId }, select: { id: true } });
  const ids = internships.map((i) => i.id);
  const documents = await prisma.document.findMany({ where: { internshipId: { in: ids } }, select: { storageKey: true } });
  await prisma.$transaction([
    prisma.internship.deleteMany({ where: { id: { in: ids } } }), // belgeler, sonuçlar, itirazlar, geçmiş: cascade
    prisma.consentRecord.deleteMany({ where: { userId: user.id } }), // KVKK adımı da yeniden görünsün
    // Ziyaretçinin chatbot soruları (13. adım); seed örnekleri (provider "demo") komisyon ekranı için kalır.
    prisma.chatQuestion.deleteMany({ where: { userId: user.id, OR: [{ provider: null }, { provider: { not: "demo" } }] } }),
    // Ortak demo hesabına bağlanmış Telegram sohbeti kalmasın (rapor 10, karar 4). Bildirimler stajla silinir.
    prisma.user.update({ where: { id: user.id }, data: { telegramChatId: null, telegramNotifications: false } }),
  ]);
  await deleteFiles(documents.map((d) => d.storageKey));
  await audit(user.id, "demo.basvuru_sifirlandi", { type: "user", id: user.id }, { internships: ids.length });
  refresh();
  return { ok: true, message: "Demo başvurusu silindi; baştan başlayabilirsiniz." };
}

/** GR-31: öğrenci SGK işe girişini kontrol ettiğini ve OBS'ye girdiğini işaretler. Staj başlangıcı geldiyse ve SGK
 * işaretlendiyse başvuru hemen "Stajda"ya geçer (günlük cronu beklemez). */
export async function sgkObsIsaretle(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireActionUser(["STUDENT"]);
  const internship = await ownInternship(user, formData.get("internshipId"));
  if (!internship || !SGK_MARK_STATUSES.includes(internship.status)) return { message: "Bu aşamada SGK ve OBS işaretlenmez." };
  const sgk = formData.get("sgk") === "on";
  const obs = formData.get("obs") === "on";
  const now = new Date();
  const updated = await prisma.internship.update({
    where: { id: internship.id },
    data: {
      sgkConfirmedAt: sgk ? (internship.sgkConfirmedAt ?? now) : null,
      obsConfirmedAt: obs ? (internship.obsConfirmedAt ?? now) : null,
    },
    select: { id: true, status: true, abroad: true, startDate: true, endDate: true, sgkConfirmedAt: true },
  });
  await audit(user.id, "basvuru.sgk_obs", { type: "internship", id: internship.id }, { sgk, obs });
  const moved = await applyDailySteps(updated, todayIsoInTurkey(), user.id);
  refresh();
  return { ok: true, message: moved ? "İşaretleriniz kaydedildi; stajınız başladı olarak işaretlendi." : "İşaretleriniz kaydedildi." };
}
