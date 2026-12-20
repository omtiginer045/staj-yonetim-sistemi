"use client";
// Başvuru sayfasının etkileşimli parçaları. Sunucu eylemleri girilen değerleri hata durumunda geri gönderir.
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  basvuruGonder,
  basvuruKaydet,
  belgeYukle,
  demoBasvurusunuSifirla,
  duzeltmeyeBasla,
  itirazlaGonder,
  ornekSec,
  sgkObsIsaretle,
  yenidenDenet,
} from "@/app/eylemler/basvuru";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 disabled:bg-slate-100";

function Labeled({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-slate-800">{label}</span>
      {children}
      {hint && !error && <span className="block text-sm text-slate-500">{hint}</span>}
      {error && <span className="block text-sm text-red-700">{error}</span>}
    </label>
  );
}

function Check({ name, label, defaultChecked, disabled, hint }: { name: string; label: string; defaultChecked?: boolean; disabled?: boolean; hint?: string }) {
  return (
    <label className="flex items-start gap-2 text-sm text-slate-800">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} disabled={disabled} className="mt-0.5 size-5 shrink-0 accent-teal-700" />
      <span>
        {label}
        {hint && <span className="block text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}

export type ApplicationValues = {
  id: string | null;
  kind: string;
  abroad: boolean;
  paid: boolean;
  saturdayWork: boolean;
  companyName: string;
  companyCity: string;
  companyPhone: string;
  companyEmail: string;
  engineerName: string;
  engineerTitle: string;
  startDate: string;
  endDate: string;
};

/** GR-11, GR-12: staj türü, firma, sorumlu mühendis ve tarihler. */
export function ApplicationForm({ initial, demo, kindLocked }: { initial: ApplicationValues; demo: boolean; kindLocked: boolean }) {
  const [state, action, key] = useFormAction(basvuruKaydet);
  const v = state.values;
  const e = state.errors ?? {};
  const val = (name: keyof ApplicationValues) => v?.[name] ?? String(initial[name] ?? "");
  const checked = (name: "abroad" | "paid" | "saturdayWork") => (v ? v[name] === "on" : initial[name]);
  return (
    <form key={key} action={action} className="space-y-5">
      {initial.id && <input type="hidden" name="internshipId" value={initial.id} />}
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-900">Staj türü</legend>
        <div className="flex flex-wrap gap-4">
          {[
            ["SUMMER", "Yaz stajı (EK-1)"],
            ["TERM", "Dönem içi staj (EK-1A)"],
          ].map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm text-slate-800">
              <input type="radio" name="kind" value={value} defaultChecked={val("kind") === value} disabled={kindLocked} className="size-5 accent-teal-700" />
              {label}
            </label>
          ))}
          {kindLocked && <input type="hidden" name="kind" value={initial.kind} />}
          {kindLocked && initial.paid && <input type="hidden" name="paid" value="on" />}
        </div>
        {e.kind && <p className="text-sm text-red-700">{e.kind}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <Check name="abroad" label="Yurt dışında" defaultChecked={checked("abroad")} hint="SGK kontrolü adımı atlanır." />
          <Check
            name="paid"
            label="Ücretli"
            defaultChecked={!demo && checked("paid")}
            disabled={demo || kindLocked}
            hint={demo ? "Demoda yalnızca ücretsiz staj." : "EK-2 ve EK-3 de istenir."}
          />
          <Check name="saturdayWork" label="Cumartesi çalışılacak" defaultChecked={checked("saturdayWork")} hint="İş gününe cumartesiler de sayılır." />
        </div>
        {e.paid && <p className="text-sm text-red-700">{e.paid}</p>}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Firma</legend>
        <Labeled label="Firma adı" error={e.companyName}>
          <input name="companyName" defaultValue={val("companyName")} className={inputClass} required maxLength={200} />
        </Labeled>
        <Labeled label="Şehir (isteğe bağlı)" error={e.companyCity}>
          <input name="companyCity" defaultValue={val("companyCity")} className={inputClass} maxLength={100} />
        </Labeled>
        <Labeled label="Firma telefonu" error={e.companyPhone}>
          <input name="companyPhone" type="tel" defaultValue={val("companyPhone")} className={inputClass} required />
        </Labeled>
        <Labeled label="Firma e-postası" error={e.companyEmail}>
          <input name="companyEmail" type="email" defaultValue={val("companyEmail")} className={inputClass} required />
        </Labeled>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Sorumlu mühendis</legend>
        <Labeled label="Ad soyad" error={e.engineerName}>
          <input name="engineerName" defaultValue={val("engineerName")} className={inputClass} required maxLength={100} />
        </Labeled>
        <Labeled label="Unvan" error={e.engineerTitle}>
          <input name="engineerTitle" defaultValue={val("engineerTitle")} className={inputClass} required maxLength={100} />
        </Labeled>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-900">Tarihler</legend>
        <Labeled label="Başlangıç" error={e.startDate}>
          <input name="startDate" type="date" defaultValue={val("startDate")} className={inputClass} required />
        </Labeled>
        <Labeled label="Bitiş" error={e.endDate} hint="İş günü sayısı tarihlerden hesaplanır (Bilgi Merkezi'ndeki hesaplayıcıyla aynı).">
          <input name="endDate" type="date" defaultValue={val("endDate")} className={inputClass} required />
        </Labeled>
      </fieldset>

      <SubmitButton>{initial.id ? "Bilgileri kaydet" : "Başvuruyu aç"}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

function Consent({ error }: { error?: string }) {
  return (
    <div>
      <Check name="consent" label="Aydınlatma metnini okudum; belgelerimin bu amaçla işlenmesine açık rıza veriyorum." />
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

/** GR-13, GR-14: tek bir evrakın yüklenmesi. */
export function UploadForm({ internshipId, kind, needsConsent }: { internshipId: string; kind: string; needsConsent: boolean }) {
  const [state, action, key] = useFormAction(belgeYukle);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <input type="hidden" name="kind" value={kind} />
      {!needsConsent && <input type="hidden" name="consent" value="on" />}
      <input
        type="file"
        name="file"
        accept="application/pdf,.pdf"
        required
        className="block w-full text-sm text-slate-700 file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:font-medium file:text-slate-800 hover:file:bg-slate-200"
      />
      {needsConsent && <Consent error={state.errors?.consent} />}
      <SubmitButton variant="secondary">Yükle</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export type SampleOption = { id: string; fileName: string; description: string; knownErrors: string };

/** Demo: dosya yükleme yerine sahte test setinden örnek seçimi. */
export function SamplePicker({ samples, needsConsent, label }: { samples: SampleOption[]; needsConsent: boolean; label: string }) {
  const [state, action, key] = useFormAction(ornekSec);
  return (
    <form key={key} action={action} className="space-y-3">
      {!needsConsent && <input type="hidden" name="consent" value="on" />}
      <div className="max-h-80 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2">
        {samples.map((s, i) => (
          <label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-slate-50 has-[:checked]:bg-teal-50">
            <input type="radio" name="sampleId" value={s.id} defaultChecked={i === 0} className="mt-1 size-5 shrink-0 accent-teal-700" />
            <span className="text-sm">
              <span className="font-semibold text-slate-900">{s.fileName}</span> · <span className="text-slate-700">{s.description}</span>
              {s.knownErrors && <span className="mt-0.5 block text-slate-500">Bilinçli hatalar: {s.knownErrors}</span>}
            </span>
          </label>
        ))}
      </div>
      {needsConsent && <Consent error={state.errors?.consent} />}
      <SubmitButton variant="secondary">{label}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

function SimpleAction({ action, internshipId, label, variant = "primary" }: { action: typeof basvuruGonder; internshipId: string; label: string; variant?: "primary" | "secondary" }) {
  const [state, formAction, key] = useFormAction(action);
  return (
    <form key={key} action={formAction} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <SubmitButton variant={variant}>{label}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function SubmitApplication({ internshipId }: { internshipId: string }) {
  return <SimpleAction action={basvuruGonder} internshipId={internshipId} label="Başvuruyu denetime gönder" />;
}

export function StartFix({ internshipId, label = "Belgeyi düzeltip yeniden yükle" }: { internshipId: string; label?: string }) {
  return <SimpleAction action={duzeltmeyeBasla} internshipId={internshipId} label={label} />;
}

/** GR-31: SGK işe giriş ve OBS kaydı işaretleri. */
export function SgkObsForm({ internshipId, sgk, obs }: { internshipId: string; sgk: boolean; obs: boolean }) {
  const [state, action, key] = useFormAction(sgkObsIsaretle);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <Check name="sgk" label="e-Devlet'ten 4A SGK işe giriş kaydımın yapıldığını kontrol ettim." defaultChecked={sgk} />
      <Check name="obs" label="Staj bilgilerimi OBS'ye girdim." defaultChecked={obs} hint="Sigorta belgesi oluştuktan sonra yapılır." />
      <SubmitButton variant="secondary">Kaydet</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

/** AI_CHECK: sayfa birkaç saniyede bir yenilenir; hata ya da takılma varsa yeniden denet. */
export function CheckWaiting({ internshipId, canRetry }: { internshipId: string; canRetry: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [router]);
  return canRetry ? <SimpleAction action={yenidenDenet} internshipId={internshipId} label="Yeniden denet" variant="secondary" /> : null;
}

/** GR-16: yanlış bulunan her maddeye gerekçe yazılır, başvuru "itirazlı" gönderilir. */
export function ObjectionForm({ internshipId, items }: { internshipId: string; items: { item: number; reason: string }[] }) {
  const [state, action, key] = useFormAction(itirazlaGonder);
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="internshipId" value={internshipId} />
      {items.map((i) => (
        <Labeled key={i.item} label={`Madde ${i.item} için itiraz gerekçeniz`} hint={i.reason}>
          <textarea name={`reason-${i.item}`} rows={2} defaultValue={state.values?.[`reason-${i.item}`] ?? ""} className={inputClass} minLength={10} maxLength={1000} required />
        </Labeled>
      ))}
      <SubmitButton variant="secondary">İtirazla komisyona gönder</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

/** Yalnızca demo: ortak demo öğrenci hesabının başvurusunu silip baştan başlatır. */
export function DemoReset() {
  const [state, action, key] = useFormAction(demoBasvurusunuSifirla);
  return (
    <form key={key} action={action} className="space-y-3">
      <p className="text-sm text-slate-600">
        Demo öğrenci hesabı ortak kullanılır. Başka bir örnek belgeyi denemek için bu demo başvurusunu silip baştan başlayabilirsiniz.
      </p>
      <SubmitButton variant="secondary">Demo başvurusunu sil ve baştan başla</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
