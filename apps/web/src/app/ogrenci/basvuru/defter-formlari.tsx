"use client";
// Öğrencinin defter formları (GR-40, GR-44): gerçek yükleme ya da demoda sahte defter seçimi, video linki,
// denetim sürerken sayfanın kendini yenilemesi ve "yeniden denet".
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { defterYenidenDenet, defterYukle, demoDefterSec } from "@/app/eylemler/defter";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30";

function VideoField({ defaultValue, error }: { defaultValue: string; error?: string }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-slate-800">Staj videosunun bağlantısı (GR-44)</span>
      <input type="url" name="videoUrl" defaultValue={defaultValue} placeholder="https://youtu.be/..." className={inputClass} />
      <span className="block text-sm text-slate-500">En az 10 dakikalık vlog; aynı bağlantı ve karekodu defterin son sayfasına ekleyin.</span>
      {error && <span className="block text-sm text-red-700">{error}</span>}
    </label>
  );
}

function Consent({ needsConsent }: { needsConsent: boolean }) {
  if (!needsConsent) return <input type="hidden" name="consent" value="on" />;
  return (
    <label className="flex items-start gap-2 text-sm text-slate-800">
      <input type="checkbox" name="consent" className="mt-0.5 size-5 shrink-0 accent-teal-700" />
      <span>Aydınlatma metnini okudum; belgelerimin bu amaçla işlenmesine açık rıza veriyorum.</span>
    </label>
  );
}

export function LogbookUpload({ internshipId, videoUrl, needsConsent }: { internshipId: string; videoUrl: string; needsConsent: boolean }) {
  const [state, action, key] = useFormAction(defterYukle);
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="internshipId" value={internshipId} />
      <VideoField defaultValue={state.values?.videoUrl ?? videoUrl} error={state.errors?.videoUrl} />
      <label className="block space-y-1">
        <span className="block text-sm font-medium text-slate-800">Staj defteri: kapak, günlük sayfalar ve son sayfa tek PDF (en çok 4 MB)</span>
        <input type="file" name="file" accept="application/pdf" required className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2" />
        <span className="block text-sm text-slate-500">Büyük gelirse 150 dpi ve gri tonlamayla tarayın.</span>
      </label>
      <Consent needsConsent={needsConsent} />
      <SubmitButton>Defteri yükle</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export type LogbookSample = { id: string; fileName: string; description: string };

export function LogbookSamplePicker({ internshipId, samples, videoUrl, needsConsent }: { internshipId: string; samples: LogbookSample[]; videoUrl: string; needsConsent: boolean }) {
  const [state, action, key] = useFormAction(demoDefterSec);
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="internshipId" value={internshipId} />
      <div className="space-y-2 rounded-lg border border-slate-200 p-2">
        {samples.map((s, i) => (
          <label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-slate-50 has-[:checked]:bg-teal-50">
            <input type="radio" name="sampleId" value={s.id} defaultChecked={i === 0} className="mt-1 size-5 shrink-0 accent-teal-700" />
            <span className="text-sm">
              <span className="font-semibold text-slate-900">{s.fileName}</span> · <span className="text-slate-700">{s.description}</span>
            </span>
          </label>
        ))}
      </div>
      <VideoField defaultValue={state.values?.videoUrl ?? (videoUrl || "https://youtu.be/sahte-staj-vlogu-01")} error={state.errors?.videoUrl} />
      <Consent needsConsent={needsConsent} />
      <SubmitButton>Bu defteri seç</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

/** Denetim sürerken sayfa birkaç saniyede bir yenilenir; hata ya da takılma varsa yeniden denet. */
export function LogbookWaiting({ internshipId, canRetry, poll }: { internshipId: string; canRetry: boolean; poll: boolean }) {
  const router = useRouter();
  const [state, action, key] = useFormAction(defterYenidenDenet);
  useEffect(() => {
    if (!poll) return;
    const timer = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(timer);
  }, [router, poll]);
  if (!canRetry) return null;
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <SubmitButton variant="secondary">Yeniden denet</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
