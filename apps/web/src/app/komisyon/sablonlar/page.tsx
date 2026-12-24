// GR-81: evrak şablonları ve sürümleri. Bilgi Merkezi yürürlükteki son sürümü sunar; EK-1'de madde 25 bunlara bakar.
import { Suspense } from "react";
import { Card, Chip, Loading, Notice, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { currentVersion, HEADER_FORM, sortVersions, type VersionInfo } from "@/lib/form-surumleri";
import { formatIso } from "@/lib/is-gunu";
import { toVersionInfo } from "@/lib/kurallar-veri";
import { requireUser } from "@/lib/yetki";
import { FileForm, NewVersion, VersionActions } from "./formlar";

const LINK = "font-semibold text-brand-800 hover:underline";

function VersionRow({ version, isCurrent, url, canEdit }: { version: VersionInfo; isCurrent: boolean; url: string; canEdit: boolean }) {
  return (
    <li className="space-y-4 py-5 first:pt-0">
      <div className="grid items-start gap-x-6 gap-y-3 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold">{version.label}</span>
            <Chip tone={version.isActive ? "ok" : "neutral"}>{version.isActive ? "Yürürlükte" : "Yürürlükte değil"}</Chip>
          </p>
          {version.publishedOn && <p className="text-ink-600">Yayın tarihi {formatIso(version.publishedOn)}</p>}
          {version.hasFile ? (
            <a href={`/api/sablonlar/${version.id}`} className={LINK}>Dosyayı indir</a>
          ) : isCurrent ? (
            <p className="text-ink-600">
              Dosya yüklenmemiş; öğrenciler <a href={url} target="_blank" rel="noopener noreferrer" className={LINK}>bölümün sayfasındaki dosyayı</a> indiriyor.
            </p>
          ) : (
            <p className="text-ink-600">Dosya yüklenmemiş.</p>
          )}
        </div>
        <VersionActions id={version.id} isActive={version.isActive} canEdit={canEdit} />
      </div>
      {canEdit && (
        <details className="rounded-lg bg-ink-50 p-4">
          <summary className="cursor-pointer font-semibold">{version.hasFile ? "Dosyayı değiştir" : "Dosya yükle"}</summary>
          <div className="mt-4">
            <FileForm id={version.id} hasFile={version.hasFile} />
          </div>
        </details>
      )}
    </li>
  );
}

async function Templates() {
  const user = await requireUser(["COMMISSION"]);
  const documents = await prisma.infoDocument.findMany({ where: { unitId: user.unitId }, orderBy: { sortOrder: "asc" }, include: { versions: true } });
  const canEdit = !user.unitIsDemo;
  return (
    <div className="space-y-6">
      {!canEdit && <Notice>Demo ortamında sürüm ve dosya eklenmez. EK-1&apos;in eski sürümünü yürürlükten kaldırıp denetimin nasıl değiştiğini deneyebilirsin.</Notice>}
      {documents.map((doc) => {
        const versions = sortVersions(doc.versions.map(toVersionInfo));
        const current = currentVersion(versions);
        const previous = doc.shortName === HEADER_FORM ? versions.find((v) => v.header)?.header ?? { documentNo: "", firstIssue: "", revisionDate: null, revisionNo: "", pageNo: "1/1" } : null;
        return (
          <Card key={doc.id} title={doc.shortName}>
            <p className="-mt-3 mb-5 text-ink-600">{[doc.title, doc.formCode].filter(Boolean).join(", ")}</p>
            {versions.length > 0 ? (
              <ul className="divide-y divide-ink-100">
                {versions.map((v) => (
                  <VersionRow key={v.id} version={v} isCurrent={v.id === current?.id} url={doc.url} canEdit={canEdit} />
                ))}
              </ul>
            ) : (
              <p className="text-ink-600">
                Sürüm girilmemiş; öğrenciler <a href={doc.url} target="_blank" rel="noopener noreferrer" className={LINK}>bölümün sayfasındaki dosyayı</a> indiriyor.
              </p>
            )}
            {canEdit && (
              <details className="mt-4 rounded-lg bg-ink-50 p-4 sm:p-5">
                <summary className="cursor-pointer font-bold">Yeni sürüm ekle</summary>
                <div className="mt-4">
                  <NewVersion documentId={doc.id} previous={previous} />
                </div>
              </details>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export default function TemplatesPage() {
  return (
    <>
      <PageTitle subtitle="Bilgi Merkezi yürürlükteki son sürümü sunar. EK-1'in yürürlükten kaldırılmış bir sürümüyle yapılan başvuru düzeltmeye döner.">Evrak şablonları</PageTitle>
      <Suspense fallback={<Loading />}>
        <Templates />
      </Suspense>
    </>
  );
}
