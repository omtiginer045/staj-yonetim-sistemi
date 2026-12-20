// Öğrencinin staj başvurusu (GR-10…GR-18): form, KVKK onayıyla evrak yükleme (demoda örnek seçimi), denetime
// gönderme, denetim sonucu, düzeltme ve itiraz. Sayfa duruma göre değişir: taslak, denetimde, düzeltme bekleniyor,
// komisyona gönderildi.
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Card, formatDate, Loading, Notice, PageTitle, STATUS_NAMES } from "@/components/ui";
import { LogbookResult, toLogbookView } from "@/components/defter-sonucu";
import { StatusChart } from "@/components/durum-cizelgesi";
import { Timeline } from "@/components/zaman-cizelgesi";
import type { DocumentKind } from "@/generated/prisma/enums";
import {
  applicationWindow,
  DOCUMENT_NAMES,
  DONE_STATUSES,
  formMismatches,
  mainFormKind,
  missingDocuments,
  requiredDocuments,
  reuploadableDocuments,
  type InternshipKind,
  type ReadFields,
} from "@/lib/basvuru";
import { loadInfoSettings } from "@/lib/bilgi-merkezi-veri";
import { prisma } from "@/lib/db";
import { canRetryCheck } from "@/lib/denetim";
import { KVKK_TEXT, KVKK_TEXT_VERSION } from "@/lib/kvkk";
import { formatInstant, todayIsoInTurkey } from "@/lib/tarih";
import { LOGBOOK_STATUSES, LOGBOOK_UPLOAD_STATUSES } from "@/lib/defter-kurallari";
import { SGK_MARK_STATUSES } from "@/lib/takip";
import { requireUser } from "@/lib/yetki";
import {
  ApplicationForm,
  CheckWaiting,
  DemoReset,
  ObjectionForm,
  SamplePicker,
  SgkObsForm,
  StartFix,
  SubmitApplication,
  UploadForm,
  type ApplicationValues,
} from "./formlar";
import { LogbookSamplePicker, LogbookUpload, LogbookWaiting } from "./defter-formlari";

// Denetim sunucu eylemi bittikten sonra arka planda (after) çalışır; süre sınırı bu sayfanın sınırıdır.
export const maxDuration = 300;

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

function KvkkNotice() {
  return (
    <details className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
      <summary className="cursor-pointer font-medium text-slate-900">KVKK aydınlatma metni (sürüm {KVKK_TEXT_VERSION})</summary>
      <p className="mt-3 whitespace-pre-line">{KVKK_TEXT}</p>
    </details>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <Card title={title}>{children}</Card>;
}

async function Application() {
  const user = await requireUser(["STUDENT"]);
  const [me, internship, consent, settings] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { advisorId: true, studentNumber: true } }),
    prisma.internship.findFirst({
      where: { studentId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        documents: {
          orderBy: { createdAt: "desc" },
          include: {
            checkResults: { orderBy: { createdAt: "desc" }, take: 1, include: { items: { orderBy: { item: "asc" } } } },
            logbookChecks: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
        objections: { orderBy: { item: "asc" } },
        statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { id: true, role: true } } } },
      },
    }),
    prisma.consentRecord.findFirst({ where: { userId: user.id, textVersion: KVKK_TEXT_VERSION } }),
    loadInfoSettings(user.unitId),
  ]);
  const demo = user.unitIsDemo;
  const needsConsent = !consent;
  const samples = demo
    ? await prisma.demoSample.findMany({ where: { unitId: user.unitId, kind: "EK1" }, orderBy: { sortOrder: "asc" }, select: { id: true, fileName: true, description: true, knownErrors: true } })
    : [];

  if (!me.advisorId) {
    return (
      <Notice tone="warning">
        Danışman seçmeden başvuru yapılamaz. <Link href="/ogrenci/profil" className="font-semibold underline">Profilinizden danışmanınızı seçin.</Link>
      </Notice>
    );
  }

  const demoNote = demo && (
    <Notice tone="info">
      Demo ortamı: dosya yüklenmez, sahte test setinden örnek belge seçilir. Örneğin yükleme zamanı test setindeki zamandır
      (madde 21) ve başvuru dönemi denetlenmez.
    </Notice>
  );

  // Yeni başvuru: hiç başvuru yoksa tek başına; önceki staj tamamlandıysa onun özetinin altında.
  const newApplication = () => {
    const today = todayIsoInTurkey();
    const summer = applicationWindow(settings, "SUMMER", today);
    const term = applicationWindow(settings, "TERM", today);
    const empty: ApplicationValues = {
      id: null, kind: "SUMMER", abroad: false, paid: false, saturdayWork: false, companyName: "", companyCity: "", companyPhone: "",
      companyEmail: "", engineerName: "", engineerTitle: "", startDate: "", endDate: "",
    };
    return (
      <div className="space-y-6">
        {demoNote}
        {!demo && (
          <Notice tone={summer.open || term.open ? "info" : "warning"}>
            {summer.text} {term.text} {summer.open || term.open ? "" : "Şu an başvuru dönemi kapalı."}
          </Notice>
        )}
        {demo ? (
          <Section title="Örnek belge seçin">
            <p className="mb-3 text-sm text-slate-600">Seçtiğiniz örneğin bilgileriyle bir başvuru taslağı açılır; formu sonra düzeltebilirsiniz.</p>
            <KvkkNotice />
            <div className="mt-4">
              <SamplePicker samples={samples} needsConsent={needsConsent} label="Bu örnekle başvuru aç" />
            </div>
          </Section>
        ) : (
          <Section title="Başvuru formu">
            <ApplicationForm initial={empty} demo={false} kindLocked={false} />
          </Section>
        )}
      </div>
    );
  };
  if (!internship) return newApplication();
  const completed = DONE_STATUSES.includes(internship.status);

  // Durum çizelgesi (bütün yol) ve geçmiş (GR-71); geniş ekranda yan yana.
  const timeline = (
    <div className="grid gap-6 md:grid-cols-2">
      <Section title="Durum çizelgesi">
        <StatusChart internship={internship} />
      </Section>
      <Section title="Geçmiş">
        <Timeline entries={internship.statusHistory} viewerId={user.id} />
      </Section>
    </div>
  );
  const demoReset = demo && (
    <Section title="Demo: yeniden dene">
      <DemoReset />
    </Section>
  );
  const kind = internship.kind as InternshipKind;
  const main = mainFormKind(kind);
  const latest = new Map<DocumentKind, (typeof internship.documents)[number]>();
  for (const doc of internship.documents) if (!latest.has(doc.kind)) latest.set(doc.kind, doc);
  const mainDoc = latest.get(main);
  const letters = internship.documents.filter((d) => d.kind === "APPROVAL_LETTER");
  const logbook = internship.documents.find((d) => d.kind === "LOGBOOK");
  const logbookCheck = logbook?.logbookChecks[0];
  const logbookPending = Boolean(logbook && !logbookCheck && !logbook.checkError);
  const canUploadLogbook = LOGBOOK_UPLOAD_STATUSES.includes(internship.status);
  const logbookSamples = demo && canUploadLogbook
    ? await prisma.demoSample.findMany({ where: { unitId: user.unitId, kind: "LOGBOOK" }, orderBy: { sortOrder: "asc" }, select: { id: true, fileName: true, description: true } })
    : [];
  const hasRecordSheet = internship.documents.some((d) => d.kind === "RECORD_SHEET");
  const logbookSection = LOGBOOK_STATUSES.includes(internship.status) && (
    <Section title="Staj defteri ve video">
      <div className="space-y-5">
        {internship.status === "LOGBOOK_PENDING" && internship.rejectedPages.length > 0 && (
          <Notice tone="warning">
            Komisyon şu sayfaları kabul etmedi: {internship.rejectedPages.join(", ")}. Düzeltip defterin tamamını yeniden yükleyin.
            {(() => {
              const note = [...internship.statusHistory].reverse().find((h) => h.fromStatus === "LOGBOOK_REVIEW" && h.toStatus === "LOGBOOK_PENDING")?.note;
              return note ? <span className="mt-1 block">{note}</span> : null;
            })()}
          </Notice>
        )}
        {internship.status === "LOGBOOK_REVIEW" && <Notice tone="info">Defteriniz komisyonun incelemesinde. Eksik gördüğünüz bir şey varsa düzeltilmiş defteri yeniden yükleyebilirsiniz.</Notice>}
        {internship.videoUrl && (
          <p className="text-sm text-slate-700">
            Video: <a href={internship.videoUrl} target="_blank" rel="noopener noreferrer" className="break-all text-teal-800 underline-offset-2 hover:underline">{internship.videoUrl}</a>
          </p>
        )}
        {logbook && (
          <p className="text-sm text-slate-700">
            Defter:{" "}
            <a href={`/api/belgeler/${logbook.id}`} target="_blank" rel="noopener" className="text-teal-800 underline-offset-2 hover:underline">
              {logbook.fileName}
            </a>{" "}
            · yükleme {formatInstant(logbook.uploadedAt)}
          </p>
        )}
        {logbook?.checkError && <Notice tone="warning">{logbook.checkError}</Notice>}
        {logbookPending && <p className="text-sm text-slate-700" role="status">Yapay zekâ defterinizi özetliyor ve kontrol ediyor; bu genellikle bir dakikadan kısa sürer, sayfa kendini yeniler.</p>}
        {logbook && <LogbookWaiting internshipId={internship.id} canRetry={canRetryCheck(logbook)} poll={logbookPending} />}
        {logbookCheck && <LogbookResult check={toLogbookView(logbookCheck)} highlight={internship.rejectedPages} />}
        {canUploadLogbook && (
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="mb-3 text-sm font-semibold text-slate-900">{logbook ? "Düzeltilmiş defteri yükleyin" : "Defterinizi yükleyin (GR-40)"}</p>
            {demo ? (
              <LogbookSamplePicker internshipId={internship.id} samples={logbookSamples} videoUrl={internship.videoUrl ?? ""} needsConsent={needsConsent} />
            ) : (
              <>
                <KvkkNotice />
                <div className="mt-3">
                  <LogbookUpload internshipId={internship.id} videoUrl={internship.videoUrl ?? ""} needsConsent={needsConsent} />
                </div>
              </>
            )}
          </div>
        )}
        {!canUploadLogbook && (
          <p className="text-sm text-slate-600">
            {hasRecordSheet ? "Sicil fişiniz komisyona ulaştı." : "Sicil fişinizin komisyona elden teslim edilmesi bekleniyor."}
            {internship.gradedAt && " Danışmanınız notunuzu girdi."}
          </p>
        )}
      </div>
    </Section>
  );
  const result = mainDoc?.checkResults[0];
  const required = requiredDocuments(kind, internship.paid);
  const missing = missingDocuments(required, [...latest.keys()]);
  const resubmission = Boolean(internship.submittedAt);
  const reuploadable = reuploadableDocuments(internship);
  // Komisyon reddinin gerekçesi: düzeltmeye dönüşün notu (rapor 11, karar 2).
  const rejection = internship.rejectedAt
    ? [...internship.statusHistory].reverse().find((h) => h.fromStatus === "COMMISSION_REVIEW" && h.toStatus === "NEEDS_FIX")
    : undefined;
  const fixNames = internship.fixDocuments.map((k) => DOCUMENT_NAMES[k as keyof typeof DOCUMENT_NAMES] ?? k).join(", ");
  const values: ApplicationValues = {
    id: internship.id, kind, abroad: internship.abroad, paid: internship.paid, saturdayWork: internship.saturdayWork,
    companyName: internship.companyName ?? "", companyCity: internship.companyCity ?? "", companyPhone: internship.companyPhone ?? "",
    companyEmail: internship.companyEmail ?? "", engineerName: internship.engineerName ?? "", engineerTitle: internship.engineerTitle ?? "",
    startDate: iso(internship.startDate), endDate: iso(internship.endDate),
  };
  const warnings = result?.readFields
    ? formMismatches(
        { studentNumber: me.studentNumber, studentName: user.name, companyName: internship.companyName, startDate: values.startDate || null, endDate: values.endDate || null },
        result.readFields as ReadFields,
      )
    : [];

  const header = (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">Başvuru durumu</p>
          <p className="text-lg font-semibold text-slate-900">
            {STATUS_NAMES[internship.status]}
            {internship.hasObjection && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-sm text-amber-900">itirazlı</span>}
          </p>
        </div>
        <p className="text-sm text-slate-600">
          {internship.companyName ?? "Firma girilmedi"} · {formatDate(internship.startDate)} – {formatDate(internship.endDate)}
          {internship.workdays != null && ` · ${internship.workdays} iş günü`}
        </p>
      </div>
    </Card>
  );

  const documentList = (
    <ul className="divide-y divide-slate-100">
      {required.map((k) => {
        const doc = latest.get(k);
        return (
          <li key={k} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="font-medium text-slate-900">{DOCUMENT_NAMES[k]}</span>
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
  );

  const resultView = result && (
    <Section title="Yapay zekâ denetimi">
      {!result.rulesetDefined ? (
        <Notice tone="info">
          Belge {result.formType} olarak tanındı: bu form için kural seti henüz tanımlı değil, komisyon elle inceler. Başvurunuz reddedilmedi.
        </Notice>
      ) : (
        <ResultItems items={result.items} />
      )}
      {warnings.length > 0 && (
        <div className="mt-4">
          <Notice tone="warning">
            <p className="font-semibold">Formla belge arasındaki farklar (başvuruyu engellemez, komisyon görür)</p>
            <ul className="mt-1 list-disc pl-5">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Notice>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">
        {formatInstant(result.createdAt)} · {result.provider} / {result.model} · kural seti {result.rulesetVersion}
      </p>
    </Section>
  );

  if (internship.status === "DRAFT") {
    return (
      <div className="space-y-6">
        {header}
        {demoNote}
        {resubmission && (
          <Notice tone="info">
            {internship.rejectedAt
              ? `Komisyonun düzeltme isteği: yalnızca ${fixNames} yeniden yüklenebilir. Yükleyip başvuruyu yeniden gönderin.`
              : `Düzeltme: yalnızca ${DOCUMENT_NAMES[main]} yeniden yüklenebilir (GR-17). Yeni belgeyi yükleyip başvuruyu yeniden gönderin.`}
            {rejection?.note && <span className="mt-1 block">Komisyonun gerekçesi: {rejection.note}</span>}
          </Notice>
        )}
        <Section title="Başvuru formu">
          <ApplicationForm initial={values} demo={demo} kindLocked={resubmission} />
        </Section>
        <Section title="Evraklar">
          {documentList}
          <div className="mt-4 space-y-4">
            <KvkkNotice />
            {demo ? (
              <SamplePicker samples={samples} needsConsent={needsConsent} label={mainDoc ? "Seçili örneği değiştir" : "Örneği seç"} />
            ) : (
              required
                .filter((k) => reuploadable.includes(k))
                .map((k) => (
                  <div key={k} className="rounded-lg border border-slate-200 p-4">
                    <p className="mb-2 text-sm font-semibold text-slate-900">{DOCUMENT_NAMES[k]} (PDF, en çok 4 MB)</p>
                    <UploadForm internshipId={internship.id} kind={k} needsConsent={needsConsent} />
                  </div>
                ))
            )}
          </div>
        </Section>
        <Section title="Gönder">
          {missing.length > 0 ? (
            <Notice tone="warning">Eksik evrak: {missing.map((k) => DOCUMENT_NAMES[k]).join(", ")}. Eksik evrakla başvuru gönderilemez.</Notice>
          ) : (
            <SubmitApplication internshipId={internship.id} />
          )}
        </Section>
        {timeline}
        {demoReset}
      </div>
    );
  }

  if (internship.status === "AI_CHECK") {
    const retry = mainDoc ? canRetryCheck(mainDoc) : false;
    return (
      <div className="space-y-6">
        {header}
        <Section title="Yapay zekâ denetimi">
          {mainDoc?.checkError ? (
            <Notice tone="warning">{mainDoc.checkError}</Notice>
          ) : (
            <p className="text-slate-700" role="status">
              Belgeniz denetleniyor. Bu genellikle bir dakikadan kısa sürer; sayfa kendini yeniler.
            </p>
          )}
          <div className="mt-4">
            <CheckWaiting internshipId={internship.id} canRetry={retry} />
          </div>
        </Section>
        <Section title="Evraklar">{documentList}</Section>
        {timeline}
        {demoReset}
      </div>
    );
  }

  if (internship.status === "NEEDS_FIX" && internship.rejectedAt) {
    return (
      <div className="space-y-6">
        {header}
        <Section title="Komisyon düzeltme istedi">
          <div className="space-y-4">
            {rejection?.note && <Notice tone="warning">Gerekçe: {rejection.note}</Notice>}
            <p className="text-sm text-slate-700">Yeniden yüklemeniz gereken evraklar: {fixNames}.</p>
            <StartFix internshipId={internship.id} label="Düzeltmeye başla" />
          </div>
        </Section>
        {resultView}
        <Section title="Evraklar">{documentList}</Section>
        {timeline}
        {demoReset}
      </div>
    );
  }

  if (internship.status === "NEEDS_FIX") {
    const wrong = result?.items.filter((i) => !i.passed) ?? [];
    return (
      <div className="space-y-6">
        {header}
        {mainDoc?.checkError && !result && <Notice tone="error">{mainDoc.checkError}</Notice>}
        {resultView}
        <Section title="Ne yapabilirsiniz?">
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-sm text-slate-700">Hatalı maddeleri firmaya düzelttirip {DOCUMENT_NAMES[main]} belgesini yeniden yükleyin.</p>
              <StartFix internshipId={internship.id} />
            </div>
            {wrong.length > 0 && (
              <details className="rounded-lg border border-slate-200 p-4">
                <summary className="cursor-pointer font-medium text-slate-900">Yapay zekâ yanılıyorsa: itiraz edin (GR-16)</summary>
                <p className="mt-2 text-sm text-slate-600">
                  Her yanlış madde için gerekçenizi yazın. Başvurunuz &quot;itirazlı&quot; işaretiyle komisyona gider; kararı komisyon verir.
                </p>
                <div className="mt-4">
                  <ObjectionForm internshipId={internship.id} items={wrong.map((i) => ({ item: i.item, reason: i.reason }))} />
                </div>
              </details>
            )}
          </div>
        </Section>
        <Section title="Evraklar">{documentList}</Section>
        {timeline}
        {demoReset}
      </div>
    );
  }

  // Komisyona gönderildi ve sonrası.
  return (
    <div className="space-y-6">
      {header}
      {internship.status === "COMMISSION_REVIEW" &&
        (internship.approvedAt ? (
          <Notice tone="success">Komisyon başvurunuzu onayladı. Bilgileriniz sigorta işlemleri için staj bürosuna gönderilecek.</Notice>
        ) : (
          <Notice tone="success">Başvurunuz komisyon onayı bekliyor.</Notice>
        ))}
      {logbookSection}
      {letters.length > 0 && (
        <Section title="Onay belgesi">
          <ul className="space-y-1 text-sm">
            {letters.map((d) => (
              <li key={d.id}>
                <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="font-medium text-teal-800 underline-offset-2 hover:underline">
                  {d.fileName}
                </a>{" "}
                <span className="text-slate-500">· {formatInstant(d.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {SGK_MARK_STATUSES.includes(internship.status) && (
        <Section title="SGK ve OBS (GR-31)">
          <p className="mb-3 text-sm text-slate-600">
            {internship.abroad
              ? "Yurt dışı stajda SGK işe girişi yapılmaz; stajınız başlangıç günü kendiliğinden başlar."
              : "Stajınız başlamadan önce SGK işe giriş kaydınızı kontrol edin. Başlangıç günü geldiğinde SGK işaretliyse stajınız başlamış sayılır."}
          </p>
          <SgkObsForm internshipId={internship.id} sgk={Boolean(internship.sgkConfirmedAt)} obs={Boolean(internship.obsConfirmedAt)} />
        </Section>
      )}
      {internship.status === "COMMISSION_REVIEW" && resultView /* büroya gönderildikten sonra EK-1 sonucu gösterilmez */}
      {internship.objections.length > 0 && (
        <Section title="İtirazlarınız">
          <ul className="space-y-2 text-sm text-slate-700">
            {internship.objections.map((o) => (
              <li key={o.id}>
                <span className="font-semibold">Madde {o.item}:</span> {o.reason}
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="Evraklar">{documentList}</Section>
      {timeline}
      {demoReset}
      {completed && (
        <div className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-semibold text-slate-900">Yeni staj başvurusu</h2>
          {newApplication()}
        </div>
      )}
    </div>
  );
}

function ResultItems({ items }: { items: { item: number; passed: boolean; reason: string }[] }) {
  const wrong = items.filter((i) => !i.passed);
  const right = items.filter((i) => i.passed);
  return (
    <div className="space-y-3">
      {wrong.length === 0 ? (
        <Notice tone="success">Bütün maddeler doğru bulundu.</Notice>
      ) : (
        <ul className="space-y-2">
          {wrong.map((i) => (
            <li key={i.item} className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              {i.reason}
            </li>
          ))}
        </ul>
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
    </div>
  );
}

export default function ApplicationPage() {
  return (
    <>
      <PageTitle subtitle="Başvuru formu, evraklar ve yapay zekâ denetimi.">Staj başvurusu</PageTitle>
      <Suspense fallback={<Loading />}>
        <Application />
      </Suspense>
    </>
  );
}
