"use client";
// Komisyonun defter ve aktarım formları (GR-43, GR-45, GR-50).
import { defterKabulEt, defterYenidenDenet, demoSicilFisiEkle, sayfaReddet, sicilFisiYukle, stajiOnayla } from "@/app/eylemler/defter";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

type Action = typeof defterKabulEt;

function OneButton({ action, internshipId, label, variant = "primary" }: { action: Action; internshipId: string; label: string; variant?: "primary" | "secondary" }) {
  const [state, formAction, key] = useFormAction(action);
  return (
    <form key={key} action={formAction} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <SubmitButton variant={variant}>{label}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export const AcceptLogbook = ({ internshipId }: { internshipId: string }) => <OneButton action={defterKabulEt} internshipId={internshipId} label="Defteri ve videoyu kabul et" />;
export const ApproveInternship = ({ internshipId }: { internshipId: string }) => <OneButton action={stajiOnayla} internshipId={internshipId} label="Stajı onayla" />;
export const RetryLogbook = ({ internshipId }: { internshipId: string }) => <OneButton action={defterYenidenDenet} internshipId={internshipId} label="Defteri yeniden denet" variant="secondary" />;
export const DemoRecordSheet = ({ internshipId }: { internshipId: string }) => <OneButton action={demoSicilFisiEkle} internshipId={internshipId} label="Örnek (sahte) sicil fişi ekle" variant="secondary" />;

/** GR-43: belirli sayfaları reddet; yapay zekânın eksik bulduğu sayfalar öneri olarak gelir. */
export function RejectPages({ internshipId, suggested }: { internshipId: string; suggested: number[] }) {
  const [state, action, key] = useFormAction(sayfaReddet);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <label className="block space-y-1 text-sm">
        <span className="block font-medium text-slate-800">Reddedilen sayfalar (ör. 3, 7-9)</span>
        <input name="pages" defaultValue={state.values?.pages ?? suggested.join(", ")} className="block w-full rounded-lg border border-slate-300 px-3 py-2" />
        {state.errors?.pages && <span className="block text-red-700">{state.errors.pages}</span>}
      </label>
      <label className="block space-y-1 text-sm">
        <span className="block font-medium text-slate-800">Gerekçe (öğrenciye gider)</span>
        <textarea name="reason" rows={2} defaultValue={state.values?.reason ?? ""} placeholder="Ör. Bu sayfalarda işyeri sorumlusunun imzası yok." className="block w-full rounded-lg border border-slate-300 px-3 py-2" />
      </label>
      <SubmitButton variant="danger">Sayfaları reddet</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function RecordSheetUpload({ internshipId }: { internshipId: string }) {
  const [state, action, key] = useFormAction(sicilFisiYukle);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <input type="file" name="file" accept="application/pdf" required className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2" />
      <SubmitButton variant="secondary">Sicil fişini yükle</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
