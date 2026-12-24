"use client";
// Bilgi Merkezi düzenleme formları. Hata olursa sunucu girilen değerleri geri gönderir; form yeniden kurulduğunda
// alanlar bu değerlerle gelir (useFormAction'ın sayacı formun key'idir).
import type { ReactNode } from "react";
import { adimGuncelle, bilgiAyarlariGuncelle, duyuruKaydet, duyuruYayinDurumu } from "@/app/eylemler/bilgi-merkezi";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

const inputClass =
  "block w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-base text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30";

function Labeled({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-ink-800">{label}</span>
      {children}
      {hint && !error && <span className="block text-sm text-ink-500">{hint}</span>}
      {error && <span className="block text-sm text-fix-700">{error}</span>}
    </label>
  );
}

type Step = { id: string; number: number; tag: string; title: string; description: string; actions: string[]; warnings: string[]; statuses: string[] };

export function StepEditor({ step, statusOptions }: { step: Step; statusOptions: { value: string; label: string }[] }) {
  const [state, action, key] = useFormAction(adimGuncelle);
  const v = state.values;
  const e = state.errors ?? {};
  const statuses = v ? (v.statuses ?? "").split("\n").filter(Boolean) : step.statuses;
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="stepId" value={step.id} />
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <Labeled label="Etiket" error={e.tag}>
          <input name="tag" defaultValue={v?.tag ?? step.tag} className={inputClass} required maxLength={40} />
        </Labeled>
        <Labeled label="Başlık" error={e.title}>
          <input name="title" defaultValue={v?.title ?? step.title} className={inputClass} required maxLength={150} />
        </Labeled>
      </div>
      <Labeled label="Açıklama" error={e.description}>
        <textarea name="description" rows={3} defaultValue={v?.description ?? step.description} className={inputClass} required />
      </Labeled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Yapılacaklar" hint="Her satır bir madde." error={e.actions}>
          <textarea name="actions" rows={5} defaultValue={v?.actions ?? step.actions.join("\n")} className={inputClass} />
        </Labeled>
        <Labeled label="Uyarılar" hint="Her satır bir uyarı." error={e.warnings}>
          <textarea name="warnings" rows={5} defaultValue={v?.warnings ?? step.warnings.join("\n")} className={inputClass} />
        </Labeled>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink-800">Öğrenci bu durumlardayken bu adım işaretlenir</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {statusOptions.map((o) => (
            <label key={o.value} className="flex items-center gap-2 text-sm text-ink-700">
              <input type="checkbox" name="statuses" value={o.value} defaultChecked={statuses.includes(o.value)} className="size-4 accent-brand-700" />
              {o.label}
            </label>
          ))}
        </div>
        {e.statuses && <p className="mt-1 text-sm text-fix-700">{e.statuses}</p>}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>Adımı kaydet</SubmitButton>
      </div>
      <ResultMessage state={state} />
    </form>
  );
}

export function AnnouncementEditor({ announcement }: { announcement?: { id: string; title: string; body: string } }) {
  const [state, action, key] = useFormAction(duyuruKaydet);
  const v = state.ok && !announcement ? undefined : state.values; // yeni duyuru kaydedilince form boşalır
  const e = state.errors ?? {};
  return (
    <form key={key} action={action} className="space-y-3">
      {announcement && <input type="hidden" name="id" value={announcement.id} />}
      <Labeled label="Başlık" error={e.title}>
        <input name="title" defaultValue={v?.title ?? announcement?.title ?? ""} className={inputClass} required maxLength={150} />
      </Labeled>
      <Labeled label="Metin" error={e.body}>
        <textarea name="body" rows={3} defaultValue={v?.body ?? announcement?.body ?? ""} className={inputClass} required />
      </Labeled>
      <SubmitButton>{announcement ? "Duyuruyu kaydet" : "Duyuruyu yayımla"}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function PublishToggle({ id, isPublished }: { id: string; isPublished: boolean }) {
  const [state, action, key] = useFormAction(duyuruYayinDurumu);
  return (
    <form key={key} action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="publish" value={String(!isPublished)} />
      <SubmitButton variant={isPublished ? "danger" : "secondary"}>{isPublished ? "Yayından kaldır" : "Yeniden yayımla"}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

type Settings = { summer: { start: string; end: string }; termLastDay: number; yonerge: string | null; elKitabi: string | null; logbookDeadline: string | null };

export function SettingsEditor({ settings }: { settings: Settings }) {
  const [state, action, key] = useFormAction(bilgiAyarlariGuncelle);
  const v = state.values;
  const e = state.errors ?? {};
  return (
    <form key={key} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Labeled label="Yaz başvurusu başlangıcı" hint="AA-GG, ör. 06-01" error={e.summerStart}>
          <input name="summerStart" defaultValue={v?.summerStart ?? settings.summer.start} className={inputClass} required pattern="\d{2}-\d{2}" />
        </Labeled>
        <Labeled label="Yaz başvurusu bitişi" hint="AA-GG, ör. 07-15" error={e.summerEnd}>
          <input name="summerEnd" defaultValue={v?.summerEnd ?? settings.summer.end} className={inputClass} required pattern="\d{2}-\d{2}" />
        </Labeled>
        <Labeled label="Dönem içi son gün" hint="Her ayın bu gününe kadar (dahil)" error={e.termLastDay}>
          <input name="termLastDay" type="number" min={1} max={28} defaultValue={v?.termLastDay ?? settings.termLastDay} className={inputClass} required />
        </Labeled>
      </div>
      <Labeled label="Defter ve sicil fişi son teslim tarihi (isteğe bağlı)" hint="Bilgi Merkezi'nde, öğrencinin defter ekranında ve chatbot'ta görünür. Boş bırakırsan tarih gösterilmez." error={e.logbookDeadline}>
        <input name="logbookDeadline" type="date" defaultValue={v?.logbookDeadline ?? settings.logbookDeadline ?? ""} className={`${inputClass} sm:max-w-56`} />
      </Labeled>
      <Labeled label="Staj Yönergesi adresi (PDF)" error={e.yonerge}>
        <input name="yonerge" type="url" defaultValue={v?.yonerge ?? settings.yonerge ?? ""} className={inputClass} required />
      </Labeled>
      <Labeled label="Staj El Kitabı adresi (PDF)" error={e.elKitabi}>
        <input name="elKitabi" type="url" defaultValue={v?.elKitabi ?? settings.elKitabi ?? ""} className={inputClass} required />
      </Labeled>
      <SubmitButton>Kaydet</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
