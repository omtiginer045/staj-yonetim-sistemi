// Komisyonun başvuru inceleme sayfası (GR-21, GR-22, GR-25): form bilgileri, evraklar, yapay zekâ sonucu
// madde madde (itirazlar gerekçeleriyle), GR-18 farkları, durum çizelgesi ve geçmiş, onay / ret ve onay belgesi.
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Card, formatDate, Loading, Notice, PageTitle, STATUS_NAMES } from "@/components/ui";
import { LogbookResult, toLogbookView } from "@/components/defter-sonucu";
import { StatusChart } from "@/components/durum-cizelgesi";
import { Timeline } from "@/components/zaman-cizelgesi";
import { DOCUMENT_NAMES, formMismatches, mainFormKind, requiredDocuments, type InternshipKind, type ReadFields } from "@/lib/basvuru";
import { prisma } from "@/lib/db";
import { LOGBOOK_STATUSES, RECORD_UPLOAD_STATUSES } from "@/lib/defter-kurallari";
import { canRetryCheck } from "@/lib/denetim";
import { formatDateTime, formatInstant } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";
import { ApprovalLetterUpload, ApproveForm, DemoApprovalLetter, RejectForm } from "../formlar";
import { AcceptLogbook, ApproveInternship, DemoRecordSheet, RecordSheetUpload, RejectPages, RetryLogbook } from "../defter-formlari";

const KIND_NAMES = { SUMMER: "Yaz stajı", TERM: "Dönem içi staj" } as const;
const OTHER_DOCUMENTS: Record<string, string> = { APPROVAL_LETTER: "Onay belgesi", LOGBOOK: "Staj defteri", RECORD_SHEET: "Sicil fişi" };
const yesNo = (v: boolean) => (v ? "Evet" : "Hayır");

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-words">{children || "—"}</dd>
    </>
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

  return (
    <div className="space-y-6">
      <Link href="/komisyon/basvurular" className="text-sm font-medium text-teal-800 underline-offset-2 hover:underline">
        ← Başvurular
      </Link>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-slate-900">{internship.student.name}</p>
            <p className="text-sm text-slate-600">
              {internship.student.studentNumber ?? "—"} · {internship.student.email} · Danışman: {internship.student.advisor?.name ?? "seçilmedi"}
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-slate-900">{STATUS_NAMES[internship.status]}</p>
            <div className="mt-1 flex flex-wrap justify-end gap-1 text-xs">
              {internship.approvedAt && inReview && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-900">onaylı</span>}
              {internship.hasObjection && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">itirazlı</span>}
            </div>
          </div>
        </div>
      </Card>

      {inReview && (
        <Card title="Karar (GR-22)">
          {internship.approvedAt ? (
            <Notice tone="success">
              {formatDateTime(internship.approvedAt)} tarihinde {internship.approvedBy?.name ?? "komisyon"} onayladı. Staj bürosuna{" "}
              <Link href="/komisyon/basvurular?durum=onayli" className="font-semibold underline">toplu gönderimle</Link> iletilir. Gerekirse aşağıdan düzeltmeye gönderebilirsiniz; onay geri alınır.
            </Notice>
          ) : (
            <ApproveForm internshipId={internship.id} />
          )}
          <details className="mt-5 rounded-lg border border-slate-200 p-4">
            <summary className="cursor-pointer font-medium text-slate-900">Düzeltmeye gönder (ret)</summary>
            <div className="mt-4">
              <RejectForm internshipId={internship.id} documents={required.map((k) => ({ kind: k, name: DOCUMENT_NAMES[k] }))} />
            </div>
          </details>
        </Card>
      )}

      {internship.status === "NEEDS_FIX" && internship.rejectedAt && (
        <Notice tone="info">
          {formatDateTime(internship.rejectedAt)} tarihinde düzeltmeye gönderildi. Öğrencinin yeniden yükleyeceği evraklar:{" "}
          {internship.fixDocuments.map((k) => DOCUMENT_NAMES[k as keyof typeof DOCUMENT_NAMES] ?? k).join(", ")}.
        </Notice>
      )}

      {LOGBOOK_STATUSES.includes(internship.status) && (
        <Card title="Staj defteri ve video (GR-41…GR-44)">
          <div className="space-y-4">
            {internship.status === "LOGBOOK_PENDING" && (
              <Notice tone="info">
                {internship.rejectedPages.length
                  ? `Sayfa ${internship.rejectedPages.join(", ")} reddedildi; öğrencinin düzeltilmiş defteri bekleniyor.`
                  : "Öğrencinin defteri ve video bağlantısı bekleniyor."}
              </Notice>
            )}
            <p className="text-sm text-slate-700">
              Video:{" "}
              {internship.videoUrl ? (
                <a href={internship.videoUrl} target="_blank" rel="noopener noreferrer" className="break-all text-teal-800 underline-offset-2 hover:underline">{internship.videoUrl}</a>
              ) : (
                "girilmedi"
              )}
              <span className="block text-xs text-slate-500">Videonun en az 10 dakika olduğunu sistem doğrulamaz; izleyerek kontrol edin.</span>
            </p>
            {logbook && (
              <p className="text-sm text-slate-700">
                Defter:{" "}
                <a href={`/api/belgeler/${logbook.id}`} target="_blank" rel="noopener" className="text-teal-800 underline-offset-2 hover:underline">{logbook.fileName}</a> · yükleme{" "}
                {formatDateTime(logbook.uploadedAt)}
              </p>
            )}
            {logbook?.checkError && <Notice tone="warning">{logbook.checkError}</Notice>}
            {logbook && !logbookCheck && !logbook.checkError && <p className="text-sm text-slate-600">Yapay zekâ özeti hazırlanıyor; sayfayı birazdan yenileyin.</p>}
            {logbook && canRetryCheck(logbook) && !logbookCheck && <RetryLogbook internshipId={internship.id} />}
            {logbookCheck && <LogbookResult check={toLogbookView(logbookCheck)} highlight={internship.rejectedPages} />}
            {internship.status === "LOGBOOK_REVIEW" && (
              <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-900">Kabul</p>
                  <AcceptLogbook internshipId={internship.id} />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-900">Sayfa reddi (GR-43)</p>
                  <RejectPages internshipId={internship.id} suggested={suggestedPages} />
                </div>
              </div>
            )}
            {internship.logbookAcceptedAt && <p className="text-sm text-emerald-800">Defter {formatDateTime(internship.logbookAcceptedAt)} tarihinde kabul edildi.</p>}
          </div>
        </Card>
      )}

      {(RECORD_UPLOAD_STATUSES.includes(internship.status) || recordSheets.length > 0) && (
        <Card title="Sicil fişi (GR-45)">
          <div className="space-y-4">
            {recordSheets.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {recordSheets.map((d) => (
                  <li key={d.id}>
                    <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="text-teal-800 underline-offset-2 hover:underline">{d.fileName}</a>{" "}
                    <span className="text-slate-500">· {formatDateTime(d.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">Henüz sicil fişi yüklenmedi. Sicil fişini yalnızca komisyon görür.</p>
            )}
            {RECORD_UPLOAD_STATUSES.includes(internship.status) &&
              (user.unitIsDemo ? <DemoRecordSheet internshipId={internship.id} /> : <RecordSheetUpload internshipId={internship.id} />)}
            {internship.status === "RECORD_PENDING" && (
              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2 text-sm text-slate-700">Defter kabul edildi, video ve sicil fişi tamamsa stajı onaylayın (GR-50). Onaylı stajlar toplu olarak danışmana aktarılır.</p>
                <ApproveInternship internshipId={internship.id} />
              </div>
            )}
          </div>
        </Card>
      )}

      {internship.gradedAt && <Notice tone="success">Danışman notu {formatDateTime(internship.gradedAt)} tarihinde girildi olarak işaretledi.</Notice>}

      <Card title="Başvuru bilgileri">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[12rem_1fr]">
          <Row label="Staj türü">{`${KIND_NAMES[kind]} · ${internship.abroad ? "yurt dışı" : "yurt içi"} · ${internship.paid ? "ücretli" : "ücretsiz"}`}</Row>
          <Row label="Tarihler">{`${formatDate(internship.startDate)} – ${formatDate(internship.endDate)}${internship.workdays != null ? ` · ${internship.workdays} iş günü` : ""}`}</Row>
          <Row label="Cumartesi çalışma">{yesNo(internship.saturdayWork)}</Row>
          <Row label="Firma">{[internship.companyName, internship.companyCity].filter(Boolean).join(", ")}</Row>
          <Row label="Firma iletişim">{[internship.companyPhone, internship.companyEmail].filter(Boolean).join(" · ")}</Row>
          <Row label="Sorumlu mühendis">{[internship.engineerName, internship.engineerTitle].filter(Boolean).join(", ")}</Row>
          {["SENT_TO_OFFICE", "SGK_CHECK", "IN_INTERNSHIP"].includes(internship.status) && (
            <Row label="SGK / OBS (GR-31)">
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

      <Card title="Evraklar">
        <ul className="divide-y divide-slate-100">
          {[...required, ...[...latest.keys()].filter((k) => !(required as string[]).includes(k) && k !== "APPROVAL_LETTER")].map((k) => {
            const doc = latest.get(k);
            return (
              <li key={k} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="font-medium text-slate-900">{DOCUMENT_NAMES[k as keyof typeof DOCUMENT_NAMES] ?? OTHER_DOCUMENTS[k] ?? k}</span>
                {doc ? (
                  <a href={`/api/belgeler/${doc.id}`} target="_blank" rel="noopener" className="text-sm text-teal-800 underline-offset-2 hover:underline">
                    {doc.fileName} · yükleme {formatInstant(doc.uploadedAt)}
                  </a>
                ) : (
                  <span className="text-sm text-red-700">yüklenmedi</span>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Yapay zekâ denetimi (GR-21)">
        {!result ? (
          <p className="text-slate-600">{mainDoc?.checkError ?? "Bu belgenin denetim sonucu yok."}</p>
        ) : (
          <div className="space-y-4">
            {!result.rulesetDefined && (
              <Notice tone="warning">Belge {result.formType} olarak tanındı: kural seti tanımlı değil, elle incelenmeli.</Notice>
            )}
            {wrong.length === 0 && result.rulesetDefined && <Notice tone="success">Bütün maddeler doğru bulundu.</Notice>}
            {wrong.length > 0 && (
              <ul className="space-y-2">
                {wrong.map((i) => (
                  <li key={i.item} className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    <p>{i.reason}</p>
                    {objectionFor.has(i.item) && (
                      <p className="mt-2 rounded bg-amber-100 px-3 py-2 text-amber-950">
                        <span className="font-semibold">Öğrencinin itirazı:</span> {objectionFor.get(i.item)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {warnings.length > 0 && (
              <Notice tone="warning">
                <p className="font-semibold">Formla belge arasındaki farklar (GR-18)</p>
                <ul className="mt-1 list-disc pl-5">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Notice>
            )}
            {right.length > 0 && (
              <details className="text-sm text-slate-700">
                <summary className="cursor-pointer font-medium">Doğru bulunan maddeler ({right.length})</summary>
                <ul className="mt-2 space-y-1">
                  {right.map((i) => (
                    <li key={i.item}>{i.reason}</li>
                  ))}
                </ul>
              </details>
            )}
            <p className="text-xs text-slate-500">
              {formatDateTime(result.createdAt)} · {result.provider} / {result.model} · kural seti {result.rulesetVersion}
            </p>
          </div>
        )}
      </Card>

      {approvedOrLater && (
        <Card title="Onay belgesi (GR-25)">
          {letters.length > 0 ? (
            <ul className="mb-4 space-y-1 text-sm">
              {letters.map((d) => (
                <li key={d.id}>
                  <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="text-teal-800 underline-offset-2 hover:underline">
                    {d.fileName}
                  </a>{" "}
                  <span className="text-slate-500">· {formatDateTime(d.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-4 text-sm text-slate-600">Henüz onay belgesi eklenmedi. Eklenince öğrenci kendi sayfasından indirir ve bildirim alır.</p>
          )}
          {user.unitIsDemo ? <DemoApprovalLetter internshipId={internship.id} /> : <ApprovalLetterUpload internshipId={internship.id} />}
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Durum çizelgesi">
          <StatusChart internship={internship} />
        </Card>
        <Card title="Geçmiş">
          <Timeline entries={internship.statusHistory} viewerId={user.id} />
        </Card>
      </div>
    </div>
  );
}

export default function ReviewPage({ params }: PageProps<"/komisyon/basvurular/[id]">) {
  return (
    <>
      <PageTitle>Başvuru incelemesi</PageTitle>
      <Suspense fallback={<Loading />}>
        <Review params={params} />
      </Suspense>
    </>
  );
}
