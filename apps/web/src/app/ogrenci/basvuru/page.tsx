// Öğrencinin staj başvurusu (GR-10…GR-18): form, KVKK onayıyla evrak yükleme (demoda örnek seçimi), denetime
// gönderme, denetim sonucu, düzeltme ve itiraz. Sayfa duruma göre değişir: taslak, denetimde, düzeltme bekleniyor,
// komisyona gönderildi.
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Card, formatDate, Loading, Notice, PageTitle, STATUS_NAMES } from "@/components/ui";
import { LogbookResult, toLogbookView } from "@/components/defter-sonucu";
import { StatusChart } from "@/components/durum-cizelgesi";
import { StatusTrack } from "@/components/yol";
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
import { splitReason } from "@/lib/gerekce";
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
    <details className="rounded-lg border border-ink-200 bg-ink-50 p-4 text-sm text-ink-700">
      <summary className="cursor-pointer font-medium text-ink-900">KVKK aydınlatma metni (sürüm {KVKK_TEXT_VERSION})</summary>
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

  const title = <PageTitle subtitle="Formu doldur, EK-1'ini yükle; yapay zekâ kontrol etsin, komisyon onaylasın.">Staj başvurusu</PageTitle>;
  if (!me.advisorId) {
    return (
      <>
      {title}
      <Notice tone="warning">
        Danışman seçmeden başvuru yapılamaz. <Link href="/ogrenci/profil" className="font-semibold underline">Profilinden danışmanını seç.</Link>
      </Notice>
      </>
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
          <Section title="Örnek belge seç">
            <p className="mb-3 text-sm text-ink-600">Seçtiğin örneğin bilgileriyle bir başvuru taslağı açılır; formu sonra düzeltebilirsin.</p>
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
  if (!internship) return <>{title}{newApplication()}</>;
  const completed = DONE_STATUSES.includes(internship.status);

  // Bütün aşamalar tarihleriyle ve geçmiş (GR-71); üstteki şeridin ayrıntısı.
  const timeline = (
    <details className="group rounded-2xl bg-white p-5 sm:p-7">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-xl font-bold">Aşamalar ve geçmiş</h2>
        <span className="font-semibold text-brand-800 group-open:hidden">Göster</span>
        <span className="hidden font-semibold text-brand-800 group-open:inline">Gizle</span>
      </summary>
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="mb-3 font-bold">Bütün aşamalar</h3>
          <StatusChart internship={internship} />
        </div>
        <div>
          <h3 className="mb-3 font-bold">Geçmiş</h3>
          <Timeline entries={internship.statusHistory} viewerId={user.id} />
        </div>
      </div>
    </details>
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
            Komisyon şu sayfaları kabul etmedi: {internship.rejectedPages.join(", ")}. Düzeltip defterin tamamını yeniden yükle.
            {(() => {
              const note = [...internship.statusHistory].reverse().find((h) => h.fromStatus === "LOGBOOK_REVIEW" && h.toStatus === "LOGBOOK_PENDING")?.note;
              return note ? <span className="mt-1 block">{note}</span> : null;
            })()}
          </Notice>
        )}
        {internship.status === "LOGBOOK_REVIEW" && <Notice tone="info">Defterin komisyonun incelemesinde. Eksik gördüğün bir şey varsa düzeltilmiş defteri yeniden yükleyebilirsin.</Notice>}
        {internship.videoUrl && (
          <p className="text-sm text-ink-700">
            Video: <a href={internship.videoUrl} target="_blank" rel="noopener noreferrer" className="break-all text-brand-800 underline-offset-2 hover:underline">{internship.videoUrl}</a>
          </p>
        )}
        {logbook && (
          <p className="text-sm text-ink-700">
            Defter:{" "}
            <a href={`/api/belgeler/${logbook.id}`} target="_blank" rel="noopener" className="text-brand-800 underline-offset-2 hover:underline">
              {logbook.fileName}
            </a>{" "}
            · yükleme {formatInstant(logbook.uploadedAt)}
          </p>
        )}
        {logbook?.checkError && <Notice tone="warning">{logbook.checkError}</Notice>}
        {logbookPending && <p className="text-sm text-ink-700" role="status">Yapay zekâ defterini özetliyor ve kontrol ediyor; bu genellikle bir dakikadan kısa sürer, sayfa kendini yeniler.</p>}
        {logbook && <LogbookWaiting internshipId={internship.id} canRetry={canRetryCheck(logbook)} poll={logbookPending} />}
        {logbookCheck && <LogbookResult check={toLogbookView(logbookCheck)} highlight={internship.rejectedPages} />}
        {canUploadLogbook && (
          <div className="rounded-lg border border-ink-200 p-4">
            <p className="mb-3 text-sm font-semibold text-ink-900">{logbook ? "Düzeltilmiş defteri yükle" : "Defterini yükle (GR-40)"}</p>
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
          <p className="text-sm text-ink-600">
            {hasRecordSheet ? "Sicil fişin komisyona ulaştı." : "Sicil fişinin komisyona elden teslim edilmesi bekleniyor."}
            {internship.gradedAt && " Danışmanın notunu girdi."}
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

  const tone = internship.status === "NEEDS_FIX" ? "bg-fix-100 text-fix-700" : completed ? "bg-ok-200 text-ok-800" : "bg-wait-200 text-wait-900";
  const header = (
    <div className="space-y-6 pb-1">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-[1.7rem] leading-tight font-extrabold sm:text-4xl">{internship.companyName ? `${internship.companyName} stajın` : "Staj başvurun"}</h1>
          <p className="mt-2 text-ink-600">
            {formatDate(internship.startDate)} – {formatDate(internship.endDate)}
            {internship.workdays != null && `, ${internship.workdays} iş günü`}
          </p>
        </div>
        <p className="flex flex-wrap gap-2 font-semibold">
          {internship.hasObjection && <span className="rounded-md bg-fix-100 px-2.5 py-1 text-sm text-fix-700">İtirazlı</span>}
          <span className={`rounded-md px-2.5 py-1 text-sm ${tone}`}>{STATUS_NAMES[internship.status]}</span>
        </p>
      </div>
      <StatusTrack internship={internship} />
    </div>
  );

  const documentList = (
    <ul className="divide-y divide-ink-100">
      {required.map((k) => {
        const doc = latest.get(k);
        return (
          <li key={k} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="font-medium text-ink-900">{DOCUMENT_NAMES[k]}</span>
            {doc ? (
              <a href={`/api/belgeler/${doc.id}`} target="_blank" rel="noopener" className="text-sm text-brand-800 underline-offset-2 hover:underline">
                {doc.fileName} · yükleme {formatInstant(doc.uploadedAt)}
              </a>
            ) : (
              <span className="text-sm text-fix-700">yüklenmedi</span>
            )}
          </li>
        );
      })}
    </ul>
  );

  const warningList = warnings.length > 0 && (
    <Notice tone="warning">
      <p className="font-semibold">Formla belge arasındaki farklar (başvuruyu engellemez, komisyon görür)</p>
      <ul className="mt-1 list-disc pl-5">
        {warnings.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </Notice>
  );
  const checkFooter = result && (
    <p className="mt-4 text-sm text-ink-500">
      Denetleyen model: {result.model}, {formatInstant(result.createdAt)}, kural seti {result.rulesetVersion}
    </p>
  );

  const resultView = result && (
    <Section title="Yapay zekâ denetimi">
      {!result.rulesetDefined ? (
        <Notice tone="info">
          Belge {result.formType} olarak tanındı: bu form için kural seti henüz tanımlı değil, komisyon elle inceler. Başvurun reddedilmedi.
        </Notice>
      ) : (
        <ResultItems items={result.items} />
      )}
      {warningList && <div className="mt-4">{warningList}</div>}
      {checkFooter}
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
              ? `Komisyonun düzeltme isteği: yalnızca ${fixNames} yeniden yüklenebilir. Yükleyip başvuruyu yeniden gönder.`
              : `Düzeltme: yalnızca ${DOCUMENT_NAMES[main]} yeniden yüklenebilir (GR-17). Yeni belgeyi yükleyip başvuruyu yeniden gönder.`}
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
                  <div key={k} className="rounded-lg border border-ink-200 p-4">
                    <p className="mb-2 text-sm font-semibold text-ink-900">{DOCUMENT_NAMES[k]} (PDF, en çok 4 MB)</p>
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
            <p className="text-ink-700" role="status">
              Belgen denetleniyor. Bu genellikle bir dakikadan kısa sürer; sayfa kendini yeniler.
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
            {rejection?.note && <Notice tone="warning">Komisyonun gerekçesi: {rejection.note}</Notice>}
            <p className="text-sm text-ink-700">Yeniden yüklemen gereken evraklar: {fixNames}.</p>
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
    const right = result?.items.filter((i) => i.passed) ?? [];
    const readable = Boolean(result?.rulesetDefined && wrong.length);
    return (
      <div className="space-y-6">
        {header}
        {mainDoc?.checkError && !result && <Notice tone="error">{mainDoc.checkError}</Notice>}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="space-y-6">
            <section className="rounded-2xl bg-fix-100 p-4 text-fix-900 sm:p-7">
              <h2 className="text-2xl font-bold sm:text-[1.7rem]">{readable ? `${wrong.length} maddeyi düzeltip yeniden yükle` : "Belgeni düzeltip yeniden yükle"}</h2>
              {readable && <p className="mt-2">Diğer {right.length} madde doğru. Hatalı yerleri firmaya düzelttir, {DOCUMENT_NAMES[main]} belgesini yeniden yükle.</p>}
              <ul className="mt-5 space-y-2.5">
                {wrong.map((i) => {
                  const { title: heading, text } = splitReason(i.item, i.reason);
                  return (
                    <li key={i.item} className="grid grid-cols-[2.6rem_1fr] gap-x-2 rounded-lg bg-white p-4 text-ink-900 sm:grid-cols-[3.4rem_1fr] sm:px-5">
                      <span className="text-2xl leading-tight font-bold text-fix-600 [font-stretch:118%] sm:text-3xl" aria-label={`Madde ${i.item}`}>{i.item}</span>
                      <div>
                        <h3 className="text-lg font-bold">{heading}</h3>
                        <p>{text}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5">
                <StartFix internshipId={internship.id} label="Düzeltilmiş belgeyi yükle" />
              </div>
            </section>
            {wrong.length > 0 && (
              <details className="rounded-2xl bg-white p-5 sm:p-7">
                <summary className="cursor-pointer text-lg font-bold">Yapay zekâ yanılıyorsa itiraz et</summary>
                <p className="mt-3 text-ink-600">
                  Her yanlış madde için gerekçeni yaz. Başvurun &quot;itirazlı&quot; işaretiyle komisyona gider; kararı komisyon verir.
                </p>
                <div className="mt-4">
                  <ObjectionForm internshipId={internship.id} items={wrong.map((i) => ({ item: i.item, reason: i.reason }))} />
                </div>
              </details>
            )}
            {warningList}
            {right.length > 0 && <Section title="Diğer maddeler"><RightItems items={right} />{checkFooter}</Section>}
            <Section title="Evraklar">{documentList}</Section>
            {timeline}
            {demoReset}
          </div>
          {mainDoc && (
            <aside className="hidden xl:block">
              <p className="mb-3 flex justify-between font-semibold">
                Yüklediğin form
                <a href={`/api/belgeler/${mainDoc.id}`} target="_blank" rel="noopener" className="text-brand-800 hover:underline">PDF&apos;i aç</a>
              </p>
              <iframe src={`/api/belgeler/${mainDoc.id}#toolbar=0&navpanes=0&view=FitH`} title={mainDoc.fileName} loading="lazy" className="h-[34rem] w-full rounded-md bg-white" />
            </aside>
          )}
        </div>
      </div>
    );
  }

  // Komisyona gönderildi ve sonrası.
  return (
    <div className="space-y-6">
      {header}
      {internship.status === "COMMISSION_REVIEW" &&
        (internship.approvedAt ? (
          <Notice tone="success">Komisyon başvurunu onayladı. Bilgilerin sigorta işlemleri için staj bürosuna gönderilecek.</Notice>
        ) : (
          <Notice tone="success">Başvurun komisyon onayı bekliyor.</Notice>
        ))}
      {logbookSection}
      {letters.length > 0 && (
        <Section title="Onay belgesi">
          <ul className="space-y-1 text-sm">
            {letters.map((d) => (
              <li key={d.id}>
                <a href={`/api/belgeler/${d.id}`} target="_blank" rel="noopener" className="font-medium text-brand-800 underline-offset-2 hover:underline">
                  {d.fileName}
                </a>{" "}
                <span className="text-ink-500">· {formatInstant(d.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {SGK_MARK_STATUSES.includes(internship.status) && (
        <Section title="SGK ve OBS (GR-31)">
          <p className="mb-3 text-sm text-ink-600">
            {internship.abroad
              ? "Yurt dışı stajda SGK işe girişi yapılmaz; stajın başlangıç günü kendiliğinden başlar."
              : "Stajın başlamadan önce SGK işe giriş kaydını kontrol et. Başlangıç günü geldiğinde SGK işaretliyse stajın başlamış sayılır."}
          </p>
          <SgkObsForm internshipId={internship.id} sgk={Boolean(internship.sgkConfirmedAt)} obs={Boolean(internship.obsConfirmedAt)} />
        </Section>
      )}
      {internship.status === "COMMISSION_REVIEW" && resultView /* büroya gönderildikten sonra EK-1 sonucu gösterilmez */}
      {internship.objections.length > 0 && (
        <Section title="İtirazların">
          <ul className="space-y-2 text-sm text-ink-700">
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
        <div className="space-y-4 border-t border-ink-200 pt-6">
          <h2 className="text-lg font-semibold text-ink-900">Yeni staj başvurusu</h2>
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
            <li key={i.item} className="rounded-lg border border-fix-200 bg-fix-50 px-4 py-3 text-sm text-fix-900">
              {i.reason}
            </li>
          ))}
        </ul>
      )}
      <RightItems items={right} />
    </div>
  );
}

function RightItems({ items }: { items: { item: number; reason: string }[] }) {
  if (!items.length) return null;
  return (
    <details>
      <summary className="cursor-pointer font-semibold">Doğru bulunan maddeler ({items.length})</summary>
      <ul className="mt-3 divide-y divide-ink-100 text-[0.95rem] text-ink-700">
        {items.map((i) => (
          <li key={i.item} className="py-2">{i.reason}</li>
        ))}
      </ul>
    </details>
  );
}

export default function ApplicationPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Application />
    </Suspense>
  );
}
