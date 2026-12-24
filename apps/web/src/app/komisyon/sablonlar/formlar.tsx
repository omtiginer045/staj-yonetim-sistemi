"use client";
// Şablon sürümlerinin formları (GR-81).
import type { ActionState } from "@/app/eylemler/durum";
import { surumDosyasiYukle, surumDurumu, surumEkle, surumSil } from "@/app/eylemler/kurallar";
import { ActionForm, ResultMessage, SubmitButton, useFormAction } from "@/components/form";
import { Field } from "@/components/ui";
import type { FormHeader } from "@/lib/form-surumleri";

const ACCEPT = ".pdf,.docx,.xlsx";

export function VersionActions({ id, isActive, canEdit }: { id: string; isActive: boolean; canEdit: boolean }) {
  // Tek form durumu: silme ve yürürlük aynı satırda, sonuç iletisi altta.
  const [state, action, key] = useFormAction((previous: ActionState, formData: FormData) =>
    formData.get("islem") === "sil" ? surumSil(previous, formData) : surumDurumu(previous, formData));
  return (
    <div key={key} className="space-y-3 sm:max-w-xs">
      <div className="flex flex-wrap gap-3">
        <form action={action}>
          <input type="hidden" name="versionId" value={id} />
          <input type="hidden" name="isActive" value={String(!isActive)} />
          <SubmitButton variant={isActive ? "danger" : "secondary"}>{isActive ? "Yürürlükten kaldır" : "Yürürlüğe al"}</SubmitButton>
        </form>
        {!isActive && canEdit && (
          <form action={action}>
            <input type="hidden" name="versionId" value={id} />
            <input type="hidden" name="islem" value="sil" />
            <SubmitButton variant="danger">Sürümü sil</SubmitButton>
          </form>
        )}
      </div>
      <ResultMessage state={state} />
    </div>
  );
}

function FileField({ id, error }: { id: string; error?: string }) {
  return <Field id={`${id}-dosya`} label="Boş form" name="file" type="file" accept={ACCEPT} required error={error} hint="PDF, DOCX ya da XLSX, en çok 4 MB. Herkes indirebilir." />;
}

export function FileForm({ id, hasFile }: { id: string; hasFile: boolean }) {
  return (
    <ActionForm action={surumDosyasiYukle}>
      <input type="hidden" name="versionId" value={id} />
      <FileField id={id} />
      <SubmitButton variant="secondary">{hasFile ? "Dosyayı değiştir" : "Dosyayı yükle"}</SubmitButton>
    </ActionForm>
  );
}

/** previous: EK-1'in son sürümü; değişmeyen alanlar hazır gelir. EK-1 dışında null. */
export function NewVersion({ documentId, previous }: { documentId: string; previous: FormHeader | null }) {
  const [state, action, key] = useFormAction(surumEkle);
  const v = state.ok ? undefined : state.values;
  const e = state.errors ?? {};
  const id = (name: string) => `${documentId}-${name}`;
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="documentId" value={documentId} />
      {previous ? (
        <>
          <p className="text-ink-600">Formun sağ üstündeki başlık kutusunda ne yazıyorsa aynısını gir. Yapay zekâ yüklenen belgeleri bununla karşılaştırır.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field id={id("documentNo")} label="Doküman no" name="documentNo" required maxLength={40} defaultValue={v?.documentNo ?? previous.documentNo} error={e.documentNo} />
            <Field id={id("firstIssue")} label="İlk yayın tarihi" name="firstIssue" type="date" required defaultValue={v?.firstIssue ?? previous.firstIssue} error={e.firstIssue} />
            <Field id={id("revisionDate")} label="Revizyon tarihi" name="revisionDate" type="date" defaultValue={v?.revisionDate} error={e.revisionDate} hint="Formda boşsa boş bırak." />
            <Field id={id("revisionNo")} label="Revizyon no" name="revisionNo" required maxLength={3} defaultValue={v?.revisionNo} error={e.revisionNo} hint="Ör. 02" />
            <Field id={id("pageNo")} label="Sayfa no" name="pageNo" required maxLength={10} defaultValue={v?.pageNo ?? previous.pageNo} error={e.pageNo} />
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={id("label")} label="Sürüm adı" name="label" required maxLength={40} defaultValue={v?.label} error={e.label} hint="Ör. Rev. 01" />
          <Field id={id("publishedOn")} label="Yayın tarihi" name="publishedOn" type="date" defaultValue={v?.publishedOn} error={e.publishedOn} hint="Bilinmiyorsa boş bırak." />
        </div>
      )}
      <FileField id={documentId} error={e.file} />
      <SubmitButton variant="secondary">Sürümü ekle</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
