// Demo: komisyonun incelediği sahte başvurular (11. adım; rapor 11, karar 9). Kabul kriteri 4 en az 10 onaylı
// başvuruyu toplu göndermeyi istediği için 12 başvuru kurulur: 8 onaylı (gönderilmemiş), 2 onay bekleyen
// (biri itirazlı), 2 staj bürosuna gönderilmiş. Kişiler ve firmalar uydurmadır. Belgeler temiz sahte örneklerin
// kopyasıdır; denetim sonuçları sabittir ("demo verisi"), modele istek gitmez. Tarihler 2027 yazındadır: günlük
// cron demoyu hemen ilerletmesin. Demo komisyonu "Demo başvurularını yeniden kur" ile bunları baştan kurar.
import type { PrismaClient } from "../src/generated/prisma/client.ts";
import { copyFile, deleteFiles, putFile } from "../src/lib/depolama.ts";
import { simplePdf } from "../src/lib/sahte-pdf.ts";
import { demoLogbookCheck } from "./demo-defter-sonuclari.ts";

// 12. adım: defter aşamaları. logbook: defter incelemede; record: defter kabul, sicil fişi bekleniyor;
// record_ready: sicil fişi de var (onaylanabilir); done: staj onaylı, danışmana aktarılacak.
type State = "approved" | "review" | "objection" | "sent" | "logbook" | "record" | "record_ready" | "done";
const LOGBOOK_STATES: State[] = ["logbook", "record", "record_ready", "done"];

const APPLICANTS: { name: string; number: string; company: string; city: string; start: string; end: string; state: State; paid?: boolean; logbook?: string }[] = [
  { name: "Elif Kurgu", number: "202213709011", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2027-07-19", end: "2027-08-13", state: "approved" },
  { name: "Burak Örnekoğlu", number: "202213709012", company: "Hayal Elektronik Ltd. Şti.", city: "İzmir", start: "2027-08-02", end: "2027-08-27", state: "approved" },
  { name: "Zeynep Sahtedir", number: "202213709013", company: "Deneme Bilişim A.Ş.", city: "İstanbul", start: "2027-07-19", end: "2027-08-13", state: "approved" },
  { name: "Can Uydurma", number: "202213709014", company: "Örnek Otomasyon Ltd. Şti.", city: "Bursa", start: "2027-08-02", end: "2027-08-27", state: "approved" },
  { name: "Selin Kurmaca", number: "202213709015", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2027-07-19", end: "2027-08-13", state: "approved" },
  { name: "Mert Hayalî", number: "202213709016", company: "Sanal Ağ Teknolojileri A.Ş.", city: "Ankara", start: "2027-08-02", end: "2027-08-27", state: "approved", paid: true },
  { name: "Ece Deneme", number: "202213709017", company: "Deneme Bilişim A.Ş.", city: "İstanbul", start: "2027-07-19", end: "2027-08-13", state: "approved" },
  { name: "Arda Temsilî", number: "202213709018", company: "Hayal Elektronik Ltd. Şti.", city: "İzmir", start: "2027-08-02", end: "2027-08-27", state: "approved" },
  { name: "Derya Kurgusal", number: "202213709019", company: "Örnek Otomasyon Ltd. Şti.", city: "Bursa", start: "2027-07-19", end: "2027-08-13", state: "review" },
  { name: "Kaan Sahteoğlu", number: "202213709020", company: "Sanal Ağ Teknolojileri A.Ş.", city: "Ankara", start: "2027-08-02", end: "2027-08-27", state: "objection" },
  { name: "Ayla Örnektaş", number: "202213709021", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2027-07-19", end: "2027-08-13", state: "sent" },
  { name: "Onur Hayalci", number: "202213709022", company: "Deneme Bilişim A.Ş.", city: "İstanbul", start: "2027-08-02", end: "2027-08-27", state: "sent" },
  // Defter aşamaları (12. adım): 2026 yazında bitmiş stajlar; defterler test-data/defter'deki sahte defterlerdir.
  { name: "Seda Defterci", number: "202113709031", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2026-08-03", end: "2026-08-28", state: "logbook", logbook: "defter_01.pdf" },
  { name: "Tolga Kurgulu", number: "202113709032", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2026-08-03", end: "2026-08-28", state: "logbook", logbook: "defter_02.pdf" },
  { name: "Nazlı Örnekçi", number: "202113709033", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2026-08-03", end: "2026-08-28", state: "record", logbook: "defter_01.pdf" },
  { name: "Emre Sahtekâr", number: "202113709034", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2026-08-03", end: "2026-08-28", state: "record_ready", logbook: "defter_01.pdf" },
  { name: "İrem Demoğlu", number: "202113709035", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2026-08-03", end: "2026-08-28", state: "done", logbook: "defter_01.pdf" },
  { name: "Ozan Kurmacı", number: "202113709036", company: "Kurgu Yazılım A.Ş.", city: "Balıkesir", start: "2026-08-03", end: "2026-08-28", state: "done", logbook: "defter_01.pdf" },
];

export const DEMO_APPLICANT_EMAIL_PREFIX = "demo-basvuru-";

/** "Kaşe: var, ıslak…" → "kaşe"; kısaltmayla başlayan başlık (TC kimlik numarası) olduğu gibi kalır. */
function shortTitle(title: string): string {
  const short = title.split(":")[0].trim();
  return /^\p{Lu}\p{Ll}/u.test(short) ? short.charAt(0).toLocaleLowerCase("tr-TR") + short.slice(1) : short;
}

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
const minutes = (base: Date, n: number) => new Date(base.getTime() + n * 60_000);

/** Demo başvurularını ve demo biriminin büro gönderimlerini siler (öğrenci hesapları kalır). */
export async function clearDemoApplications(prisma: PrismaClient, unitId: string): Promise<void> {
  const where = { unitId, student: { email: { startsWith: DEMO_APPLICANT_EMAIL_PREFIX } } };
  const [documents, dispatches] = await Promise.all([
    prisma.document.findMany({ where: { internship: where }, select: { storageKey: true } }),
    prisma.officeDispatch.findMany({ where: { unitId }, select: { storageKey: true } }),
  ]);
  await prisma.$transaction([
    prisma.officeDispatch.deleteMany({ where: { unitId } }),
    prisma.internship.deleteMany({ where }), // belgeler, sonuçlar, itirazlar, geçmiş, bildirimler: cascade
  ]);
  await deleteFiles([...documents, ...dispatches].map((d) => d.storageKey), prisma);
}

export async function seedDemoApplications(prisma: PrismaClient, unitId: string): Promise<number> {
  await clearDemoApplications(prisma, unitId);
  const [commission, advisor, samples, items] = await Promise.all([
    prisma.user.findFirst({ where: { unitId, role: "COMMISSION" }, orderBy: { createdAt: "asc" } }),
    prisma.user.findFirst({ where: { unitId, role: "ADVISOR" }, orderBy: { createdAt: "asc" } }),
    prisma.demoSample.findMany({ where: { unitId, kind: "EK1", knownErrors: "" }, orderBy: { sortOrder: "asc" }, take: 5 }),
    prisma.checkItem.findMany({ where: { unitId, isActive: true, rulesetVersion: "1" }, orderBy: { number: "asc" } }),
  ]);
  if (!commission || !samples.length || !items.length) return 0;
  const logbookSamples = await prisma.demoSample.findMany({ where: { unitId, kind: "LOGBOOK" } });

  for (const [index, a] of APPLICANTS.entries()) {
    const email = `${DEMO_APPLICANT_EMAIL_PREFIX}${a.number}@example.com`;
    const student = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { unitId, role: "STUDENT", name: a.name, email, studentNumber: a.number, advisorId: advisor?.id, emailVerifiedAt: new Date(), emailNotifications: false },
    });
    const sample = samples[index % samples.length];
    const storageKey = await copyFile(sample.storageKey, prisma);
    if (!storageKey) continue;
    const inLogbook = LOGBOOK_STATES.includes(a.state);
    const submitted = inLogbook ? new Date(Date.UTC(2026, 5, 3 + index, 8, 0)) : new Date(Date.UTC(2027, 4, 3 + index, 8, 0)); // Haziran 2026 / Mayıs 2027
    const approved = a.state === "approved" || a.state === "sent" || inLogbook;
    const objection = a.state === "objection";
    const internship = await prisma.internship.create({
      data: {
        studentId: student.id, unitId, kind: "SUMMER", paid: Boolean(a.paid), abroad: false, saturdayWork: false,
        companyName: a.company, companyCity: a.city, companyPhone: "0266 612 14 00", companyEmail: `ik@${a.company.split(" ")[0].toLocaleLowerCase("tr-TR")}.example.com`,
        engineerName: "Bilgisayar Müh. Demo Yetkili", engineerTitle: "Yazılım Geliştirme Müdürü",
        startDate: at(a.start), endDate: at(a.end), workdays: 20,
        status: STATUS_OF[a.state],
        ...(inLogbook ? { videoUrl: "https://youtu.be/sahte-staj-vlogu-01", sgkConfirmedAt: minutes(submitted, 60 * 24 * 50), obsConfirmedAt: minutes(submitted, 60 * 24 * 52) } : {}),
        ...(a.state === "record" || a.state === "record_ready" || a.state === "done" ? { logbookAcceptedAt: new Date(Date.UTC(2026, 8, 20, 9, 0)) } : {}),
        submittedAt: submitted, hasObjection: objection,
        approvedAt: approved ? minutes(submitted, 60 * 24) : null, approvedById: approved ? commission.id : null,
        statusHistory: {
          create: [
            { toStatus: "DRAFT", changedById: student.id, note: "Demo verisi: başvuru açıldı.", createdAt: minutes(submitted, -30) },
            { fromStatus: "DRAFT", toStatus: "AI_CHECK", changedById: student.id, note: "Başvuru denetime gönderildi.", createdAt: submitted },
            objection
              ? { fromStatus: "AI_CHECK", toStatus: "NEEDS_FIX", note: "Yapay zekâ 1 yanlış madde buldu.", createdAt: minutes(submitted, 1) }
              : { fromStatus: "AI_CHECK", toStatus: "COMMISSION_REVIEW", note: "Yapay zekâ denetimi: bütün maddeler doğru.", createdAt: minutes(submitted, 1) },
            ...(objection
              ? [{ fromStatus: "NEEDS_FIX" as const, toStatus: "COMMISSION_REVIEW" as const, changedById: student.id, note: "İtirazlı gönderildi (madde 7).", createdAt: minutes(submitted, 20) }]
              : []),
            ...(a.state === "sent" || inLogbook
              ? [{ fromStatus: "COMMISSION_REVIEW" as const, toStatus: "SENT_TO_OFFICE" as const, changedById: commission.id, note: "Staj bürosuna gönderildi (demo verisi).", createdAt: minutes(submitted, 60 * 48) }]
              : []),
            ...(inLogbook ? logbookHistory(a.state, student.id, commission.id) : []),
          ],
        },
      },
    });
    const document = await prisma.document.create({
      data: { internshipId: internship.id, kind: "EK1", storageKey, fileName: sample.fileName, uploadedById: student.id, uploadedAt: minutes(submitted, -10), sampleName: sample.fileName, checkStartedAt: submitted },
    });
    const result = await prisma.checkResult.create({
      data: {
        documentId: document.id, rulesetVersion: "1", provider: "demo", model: "sabit-sonuc", promptVersions: {}, formType: "EK-1", rulesetDefined: true,
        items: {
          create: items.map((item) => {
            const wrong = objection && item.number === 7;
            return {
              item: item.number,
              passed: !wrong,
              decisionType: item.decisionType,
              readValue: null,
              reason: wrong
                ? "Madde 7, firma telefonu: 612 1400 kısa numara; 10 haneli numara yazılmalı."
                : `Madde ${item.number}, ${shortTitle(item.title)}: uygun (demo verisi, sabit sonuç).`,
            };
          }),
        },
      },
    });
    if (inLogbook && a.logbook) await seedLogbook(prisma, internship.id, student.id, commission.id, a.logbook, a.state, logbookSamples);
    if (objection) {
      await prisma.objection.create({
        data: { internshipId: internship.id, checkResultId: result.id, item: 7, reason: "Formda numara 0266 612 14 00 olarak alan koduyla yazılı; yapay zekâ alan kodunu okumamış." },
      });
    }
  }
  return APPLICANTS.length;
}

const STATUS_OF: Record<State, "COMMISSION_REVIEW" | "SENT_TO_OFFICE" | "LOGBOOK_REVIEW" | "RECORD_PENDING" | "APPROVED"> = {
  approved: "COMMISSION_REVIEW", review: "COMMISSION_REVIEW", objection: "COMMISSION_REVIEW", sent: "SENT_TO_OFFICE",
  logbook: "LOGBOOK_REVIEW", record: "RECORD_PENDING", record_ready: "RECORD_PENDING", done: "APPROVED",
};

/** Büroya gönderimden sonraki geçmiş: SGK, staj, defter (2026 yazı). */
function logbookHistory(state: State, studentId: string, commissionId: string) {
  const at = (iso: string) => new Date(`${iso}T09:00:00Z`);
  const rows: { fromStatus: "SENT_TO_OFFICE" | "SGK_CHECK" | "IN_INTERNSHIP" | "LOGBOOK_PENDING" | "LOGBOOK_REVIEW" | "RECORD_PENDING"; toStatus: "SGK_CHECK" | "IN_INTERNSHIP" | "LOGBOOK_PENDING" | "LOGBOOK_REVIEW" | "RECORD_PENDING" | "APPROVED"; changedById: string | null; note: string; createdAt: Date }[] = [
    { fromStatus: "SENT_TO_OFFICE", toStatus: "SGK_CHECK", changedById: null, note: "Staja 3 gün kaldı: SGK işe giriş kontrolü.", createdAt: at("2026-07-31") },
    { fromStatus: "SGK_CHECK", toStatus: "IN_INTERNSHIP", changedById: null, note: "Staj başladı (öğrenci SGK girişini işaretledi).", createdAt: at("2026-08-03") },
    { fromStatus: "IN_INTERNSHIP", toStatus: "LOGBOOK_PENDING", changedById: null, note: "Staj bitti: staj defteri ve video bekleniyor.", createdAt: at("2026-08-29") },
    { fromStatus: "LOGBOOK_PENDING", toStatus: "LOGBOOK_REVIEW", changedById: studentId, note: "Staj defteri ve video linki yüklendi.", createdAt: at("2026-09-15") },
  ];
  if (state !== "logbook") rows.push({ fromStatus: "LOGBOOK_REVIEW", toStatus: "RECORD_PENDING", changedById: commissionId, note: "Staj defteri ve video kabul edildi.", createdAt: at("2026-09-20") });
  if (state === "done") rows.push({ fromStatus: "RECORD_PENDING", toStatus: "APPROVED", changedById: commissionId, note: "Staj komisyonca onaylandı.", createdAt: at("2026-10-05") });
  return rows;
}

async function seedLogbook(
  prisma: PrismaClient, internshipId: string, studentId: string, commissionId: string, fileName: string, state: State,
  samples: { fileName: string; storageKey: string }[],
) {
  const sample = samples.find((s) => s.fileName === fileName);
  const storageKey = sample ? await copyFile(sample.storageKey, prisma) : null;
  if (!storageKey) return;
  const doc = await prisma.document.create({
    data: { internshipId, kind: "LOGBOOK", storageKey, fileName, uploadedById: studentId, uploadedAt: new Date("2026-09-15T09:00:00Z"), sampleName: fileName, checkStartedAt: new Date("2026-09-15T09:00:00Z") },
  });
  await prisma.logbookCheck.create({ data: { documentId: doc.id, ...demoLogbookCheck(fileName) } });
  if (state === "record_ready" || state === "done") {
    const pdf = simplePdf(["DEMO - SAHTE STAJ SICIL FISI", "Bu belge Staj Yonetim Sistemi demosu icin uretilmistir; resmi degildir.", "", "Degerlendirme: basarili"]);
    await prisma.document.create({
      data: { internshipId, kind: "RECORD_SHEET", storageKey: await putFile(pdf, "application/pdf", prisma), fileName: "demo-sicil-fisi.pdf", uploadedById: commissionId },
    });
  }
}
