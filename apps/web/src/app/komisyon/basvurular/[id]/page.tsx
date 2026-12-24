// Komisyonun başvuru inceleme sayfası (GR-21, GR-22, GR-25): form bilgileri, evraklar, yapay zekâ sonucu
// madde madde (itirazlar gerekçeleriyle), GR-18 farkları, durum çizelgesi ve geçmiş, onay / ret ve onay belgesi.
// Geniş ekranda belge solda, karar ve sonuç sağda; karar düğmeleri kaydırınca da görünür.
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Card, Chip, formatDate, Loading, Notice, STATUS_NAMES, statusTone } from "@/components/ui";
import { LogbookResult, toLogbookView } from "@/components/defter-sonucu";
import { StatusChart } from "@/components/durum-cizelgesi";
import { RightItems, WrongItems } from "@/components/maddeler";
import { Timeline } from "@/components/zaman-cizelgesi";
import { DOCUMENT_NAMES, formMismatches, mainFormKind, requiredDocuments, type InternshipKind, type ReadFields } from "@/lib/basvuru";
import { prisma } from "@/lib/db";
import { LOGBOOK_STATUSES, RECORD_UPLOAD_STATUSES } from "@/lib/defter-kurallari";
import { canRetryCheck } from "@/lib/denetim";
import { formatDateTime, formatInstant } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";
import { ApprovalLetterUpload, ApproveForm, DemoApprovalLetter, RejectForm } from "../formlar";
import { AcceptLogbook, ApproveInternship, DemoRecordSheet, RecordSheetUpload, RejectPages, RetryLogbook } from "../defter-formlari";
import { DocumentViewer } from "./belgeler";

const KIND_NAMES = { SUMMER: "Yaz stajı", TERM: "Dönem içi staj" } as const;
const TAB_NAMES: Record<string, string> = { EK1: "EK-1", EK1A: "EK-1A", EK2: "EK-2", EK3: "EK-3", LOGBOOK: "Staj defteri", RECORD_SHEET: "Sicil fişi", APPROVAL_LETTER: "Onay belgesi" };
const yesNo = (v: boolean) => (v ? "Evet" : "Hayır");

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="break-words">{children || "—"}</dd>
    </>
  );
}

/** Karar kutusu: geniş ekranda kaydırınca da üstte kalır. Ret formu düğmeye basınca açılır. */
function Decision({ accept, reject, rejectLabel, children }: { accept: ReactNode; reject: ReactNode; rejectLabel: string; children?: ReactNode }) {
  return (
    <section aria-label="Karar" className="space-y-4 rounded-2xl bg-white p-5 outline-8 outline-ground xl:sticky xl:top-4 xl:z-10">
      {children}
      <div className="flex flex-wrap items-start gap-3">
        {accept}
        <details className="open:w-full">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg px-5 font-semibold text-fix-700 ring-[1.5px] ring-fix-700 ring-inset hover:bg-fix-50 [&::-webkit-details-marker]:hidden">{rejectLabel}</summary>
          <div className="mt-4 max-h-[60dvh] overflow-y-auto p-0.5">{reject}</div>
        </details>
      </div>
    </section>
  );
}

async function Review({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["COMMISSION"]);
  const { id } = await params;
  const internship = await prisma.internship.findFirst({
    where: { id, unitId: user.unitId },
    include: {
      student: { select: { id: true, name: true, email: true, studentNumber: true, advisor: { select: { name: true } } } },
      approvedBy: { select: { name: true } },
      documents: {
        orderBy: { createdAt: "desc" },
        include: {
          checkResults: { orderBy: { createdAt: "desc" }, take: 1, include: { items: { orderBy: { item: "asc" } } } },
          logbookChecks: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
      objections: { orderBy: [{ createdAt: "desc" }, { item: "asc" }] },
      statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { id: true, role: true } } } },
      dispatches: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, createdAt: true, status: true, recipient: true } },
    },
  });
  if (!internship || internship.status === "DRAFT") notFound();

  const kind = internship.kind as InternshipKind;
  const required = requiredDocuments(kind, internship.paid);
  const latest = new Map<string, (typeof internship.documents)[number]>();
  for (const doc of internship.documents) if (!latest.has(doc.kind)) latest.set(doc.kind, doc);
  const mainDoc = latest.get(mainFormKind(kind));
  const result = mainDoc?.checkResults[0];
  const objections = result ? internship.objections.filter((o) => o.checkResultId === result.id) : [];
  const objectionFor = new Map(objections.map((o) => [o.item, o.reason]));
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
  const warnings = result?.readFields
    ? formMismatches(
        { studentNumber: internship.student.studentNumber, studentName: internship.student.name, companyName: internship.companyName, startDate: iso(internship.startDate), endDate: iso(internship.endDate) },
        result.readFields as ReadFields,
      )
    : [];
  const letters = internship.documents.filter((d) => d.kind === "APPROVAL_LETTER");
  const inReview = internship.status === "COMMISSION_REVIEW";
  const approvedOrLater = Boolean(internship.approvedAt) || !["AI_CHECK", "NEEDS_FIX", "COMMISSION_REVIEW"].includes(internship.status);
  const wrong = result?.items.filter((i) => !i.passed) ?? [];
  const right = result?.items.filter((i) => i.passed) ?? [];
  const dispatch = internship.dispatches[0];
  const logbook = internship.documents.find((d) => d.kind === "LOGBOOK");
  const logbookCheck = logbook?.logbookChecks[0];
  const recordSheets = internship.documents.filter((d) => d.kind === "RECORD_SHEET");
  const suggestedPages = logbookCheck
    ? [...new Set(toLogbookView(logbookCheck).checks.filter((c) => c.sonuc === "yanlis").flatMap((c) => c.sayfalar))].sort((a, b) => a - b)
    : [];

  const auditCard = (
      <Card title="Yapay zekâ denetimi">
        {!result ? (
          <p className="text-ink-600">{mainDoc?.checkError ?? "Bu belgenin denetim sonucu yok."}</p>
        ) : (
          <div className="space-y-4">
            {!result.rulesetDefined && (
              <Notice tone="warning">Belge {result.formType} olarak tanındı: kural seti tanımlı değil, elle incelenmeli.</Notice>
            )}
            {wrong.length === 0 && result.rulesetDefined && <Notice tone="success">Bütün maddeler doğru bulundu.</Notice>}
            {wrong.length > 0 && (
              <div className="rounded-xl bg-fix-100 p-3">
                <WrongItems items={wrong} objections={objectionFor} />
              </div>
            )}
            {warnings.length > 0 && (
              <Notice tone="warning">
                <p className="font-semibold">Formla belge arasındaki farklar</p>
                <ul className="mt-1 list-disc pl-5">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Notice>
            )}
            <RightItems items={right} />
            <p className="text-sm text-ink-500">Denetleyen model: {result.model}, {formatDateTime(result.createdAt)}, kural seti {result.rulesetVersion}</p>
          </div>
        )}
      </Card>
  );
  // Sekmeler: istenen evraklar, sonra defter, sicil fişi ve onay belgesi (her türün son yüklemesi).
  const viewer = [...required, "LOGBOOK", "RECORD_SHEET", "APPROVAL_LETTER"].flatMap((k) => {
    const doc = latest.get(k);
    return doc ? [{ id: doc.id, label: TAB_NAMES[k] ?? k, fileName: doc.fileName }] : [];
  });
  const missing = required.filter((k) => !latest.has(k));
  const firstDocument = (internship.status === "LOGBOOK_REVIEW" && logbook ? logbook.id : mainDoc?.id) ?? viewer[0]?.id;

  return (
    <div data-wide className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <Link href="/komisyon/basvurular" className="font-semibold text-brand-800 hover:underline">Başvurulara dön</Link>
          <h1 className="mt-2 text-[1.7rem] leading-tight font-extrabold sm:text-4xl">{internship.student.name}</h1>
          <p className="mt-2 text-ink-600">
            {internship.student.studentNumber ?? "Numara yok"}, {internship.companyName ?? "firma girilmedi"}, {formatDate(internship.startDate)} – {formatDate(internship.endDate)}
          </p>
        </div>
        <p className="flex flex-wrap gap-2">
          {internship.hasObjection && <Chip tone="fix">İtirazlı</Chip>}
          <Chip tone={internship.approvedAt && inReview ? "ok" : statusTone(internship.status)}>{internship.approvedAt && inReview ? "Onaylı, büroya gönderilecek" : STATUS_NAMES[internship.status]}</Chip>
        </p>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {viewer.length > 0 && firstDocument ? (
          <DocumentViewer key={internship.status} documents={viewer} initial={firstDocument} />
        ) : (
          <Notice tone="warning">Bu başvuruda henüz belge yok.</Notice>
        )}
        <div className="space-y-6">
          {missing.length > 0 && <Notice tone="warning">Yüklenmemiş evrak: {missing.map((k) => DOCUMENT_NAMES[k]).join(", ")}.</Notice>}
      {inReview && (
        <Decision
          accept={!internship.approvedAt && <ApproveForm internshipId={internship.id} />}
          rejectLabel="Düzeltme iste"
          reject={
            <>
              {internship.approvedAt && <p className="mb-3 text-ink-600">Düzeltmeye gönderirsen onay geri alınır.</p>}
              <RejectForm internshipId={internship.id} documents={required.map((k) => ({ kind: k, name: DOCUMENT_NAMES[k] }))} />
            </>
          }
        >
          {internship.approvedAt && (
            <Notice tone="success">
              {internship.approvedBy?.name ?? "Komisyon"} {formatDateTime(internship.approvedAt)} tarihinde onayladı. Sırada staj bürosuna{" "}
              <Link href="/komisyon/basvurular?durum=onayli" className="font-semibold underline">toplu gönderim</Link> var.
            </Notice>
          )}
        </Decision>
      )}
      {internship.status === "LOGBOOK_REVIEW" && (
        <Decision
          accept={<AcceptLogbook internshipId={internship.id} />}
          rejectLabel="Sayfa reddet"
          reject={<RejectPages internshipId={internship.id} suggested={suggestedPages} />}
        />
      )}

      {internship.status === "NEEDS_FIX" && internship.rejectedAt && (
        <Notice tone="info">
          {formatDateTime(internship.rejectedAt)} tarihinde düzeltmeye gönderildi. Öğrencinin yeniden yükleyeceği evraklar:{" "}
          {internship.fixDocuments.map((k) => DOCUMENT_NAMES[k as keyof typeof DOCUMENT_NAMES] ?? k).join(", ")}.
        </Notice>
      )}

      {LOGBOOK_STATUSES.includes(internship.status) && (
        <Card title="Staj defteri ve video">
          <div className="space-y-4">
            {internship.status === "LOGBOOK_PENDING" && (
              <Notice tone="info">
                {internship.rejectedPages.length
                  ? `Sayfa ${internship.rejectedPages.join(", ")} reddedildi; öğrencinin düzeltilmiş defteri bekleniyor.`
                  : "Öğrencinin defteri ve video bağlantısı bekleniyor."}
              </Notice>
            )}
            <p className="text-sm text-ink-700">
              Video:{" "}
              {internship.videoUrl ? (
                <a href={internship.videoUrl} target="_blank" rel="noopener noreferrer" className="break-all text-brand-800 underline-offset-2 hover:underline">{internship.videoUrl}</a>
              ) : (
                "girilmedi"
              )}
              <span className="block text-xs text-ink-500">Videonun en az 10 dakika olduğunu sistem doğrulamaz; izleyerek kontrol et.</span>
            </p>
            {logbook && (
              <p className="text-sm text-ink-700">
                Defter:{" "}
                <a href={`/api/belgeler/${logbook.id}`} target="_blank" rel="noopener" className="text-brand-800 underline-offset-2 hover:underline">{logbook.fileName}</a> · yükleme{" "}
                {formatDateTime(logbook.uploadedAt)}
              </p>
            )}
            {logbook?.checkError && <Notice tone="warning">{logbook.checkError}</Notice>}
            {logbook && !logbookCheck && !logbook.checkError && <p className="text-sm text-ink-600">Yapay zekâ özeti hazırlanıyor; sayfayı birazdan yenile.</p>}
            {logbook && canRetryCheck(logbook) && !logbookCheck && <RetryLogbook internshipId={internship.id} />}
            {logbookCheck && <LogbookResult check={toLogbookView(logbookCheck)} highlight={internship.rejectedPages} />}
            {internship.logbookAcceptedAt && <p className="text-sm text-ok-800">Defter {formatDateTime(internship.logbookAcceptedAt)} tarihinde kabul edildi.</p>}
          </div>
        </Card>
      )}

      {(RECORD_UPLOAD_STATUSES.includes(internship.status) || recordSheets.length > 0) && (
        <Card title="Sicil fişi">
          <div className="space-y-4">
            {recordSheets.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {recordSheets.map((d) => (
                  <li key={d.id}>
                    <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="text-brand-800 underline-offset-2 hover:underline">{d.fileName}</a>{" "}
                    <span className="text-ink-500">· {formatDateTime(d.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-600">Henüz sicil fişi yüklenmedi. Sicil fişini yalnızca komisyon görür.</p>
            )}
            {RECORD_UPLOAD_STATUSES.includes(internship.status) &&
              (user.unitIsDemo ? <DemoRecordSheet internshipId={internship.id} /> : <RecordSheetUpload internshipId={internship.id} />)}
            {internship.status === "RECORD_PENDING" && (
              <div className="border-t border-ink-100 pt-4">
                <p className="mb-2 text-sm text-ink-700">Defter kabul edildi, video ve sicil fişi tamamsa stajı onayla. Onaylı stajlar toplu olarak danışmana aktarılır.</p>
                <ApproveInternship internshipId={internship.id} />
              </div>
            )}
          </div>
        </Card>
      )}

      {internship.gradedAt && <Notice tone="success">Danışman notu {formatDateTime(internship.gradedAt)} tarihinde girildi olarak işaretledi.</Notice>}

      {(inReview || internship.status === "NEEDS_FIX" || internship.status === "AI_CHECK") && auditCard}
      <Card title="Başvuru bilgileri">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[9.5rem_1fr]">
          <Row label="E-posta">{internship.student.email}</Row>
          <Row label="Danışman">{internship.student.advisor?.name ?? "seçilmedi"}</Row>
          <Row label="Staj türü">{`${KIND_NAMES[kind]} · ${internship.abroad ? "yurt dışı" : "yurt içi"} · ${internship.paid ? "ücretli" : "ücretsiz"}`}</Row>
          <Row label="Tarihler">{`${formatDate(internship.startDate)} – ${formatDate(internship.endDate)}${internship.workdays != null ? ` · ${internship.workdays} iş günü` : ""}`}</Row>
          {mainDoc && <Row label="Kabul formu yükleme">{formatDateTime(mainDoc.uploadedAt)}</Row>}
          <Row label="Cumartesi çalışma">{yesNo(internship.saturdayWork)}</Row>
          <Row label="Firma">{[internship.companyName, internship.companyCity].filter(Boolean).join(", ")}</Row>
          <Row label="Firma iletişim">{[internship.companyPhone, internship.companyEmail].filter(Boolean).join(" · ")}</Row>
          <Row label="Sorumlu mühendis">{[internship.engineerName, internship.engineerTitle].filter(Boolean).join(", ")}</Row>
          {["SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP"].includes(internship.status) && (
            <Row label="SGK / OBS">
              {`SGK: ${internship.sgkConfirmedAt ? `işaretlendi (${formatInstant(internship.sgkConfirmedAt)})` : "işaretlenmedi"} · OBS: ${internship.obsConfirmedAt ? `işaretlendi (${formatInstant(internship.obsConfirmedAt)})` : "işaretlenmedi"}`}
            </Row>
          )}
          {dispatch && (
            <Row label="Staj bürosuna gönderim">
              {`${formatDateTime(dispatch.createdAt)}${dispatch.recipient ? ` · ${dispatch.recipient}` : ""}${dispatch.status === "NOT_SENT" ? " (e-posta gönderilmedi)" : ""}`}
            </Row>
          )}
        </dl>
      </Card>

      {approvedOrLater && (
        <Card title="Onay belgesi">
          {letters.length > 0 ? (
            <ul className="mb-4 space-y-1 text-sm">
              {letters.map((d) => (
                <li key={d.id}>
                  <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="text-brand-800 underline-offset-2 hover:underline">
                    {d.fileName}
                  </a>{" "}
                  <span className="text-ink-500">· {formatDateTime(d.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-4 text-sm text-ink-600">Henüz onay belgesi eklenmedi. Eklenince öğrenci kendi sayfasından indirir ve bildirim alır.</p>
          )}
          {user.unitIsDemo ? <DemoApprovalLetter internshipId={internship.id} /> : <ApprovalLetterUpload internshipId={internship.id} />}
        </Card>
      )}

      {!(inReview || internship.status === "NEEDS_FIX" || internship.status === "AI_CHECK") && auditCard}
      <details className="rounded-2xl bg-white p-5 sm:p-7">
        <summary className="cursor-pointer text-xl font-bold [font-stretch:118%]">Aşamalar ve geçmiş</summary>
        <div className="mt-5 grid gap-8 md:grid-cols-2">
          <StatusChart internship={internship} />
          <Timeline entries={internship.statusHistory} viewerId={user.id} />
        </div>
      </details>
        </div>
      </div>
    </div>
  );
}

export default function ReviewPage({ params }: PageProps<"/komisyon/basvurular/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Review params={params} />
    </Suspense>
  );
}
