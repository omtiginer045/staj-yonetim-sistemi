"use client";
// Takvim ekranının formları (GR-80). Kaydetmek taslağı değiştirir; yayımlama ayrı düğmedir.
import { taslagiSil, taslagiYayimla, takvimSonrasiDenetle, takvimYiliKaydet, takvimYiliSil, tatilKaydet, tatilSil } from "@/app/eylemler/takvim";
import type { ActionState } from "@/app/eylemler/durum";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";
import { Field } from "@/components/ui";
import type { HolidayData, YearData, YearField } from "@/lib/takvim-taslagi";

const GROUPS: [string, YearField, YearField][] = [
  ["Bahar final sınavları", "springFinalStart", "springFinalEnd"],
  ["Bahar bütünleme sınavları (zorunlu)", "springMakeupStart", "springMakeupEnd"],
  ["Yaz okulu", "summerSchoolStart", "summerSchoolEnd"],
  ["Yaz okulu sınavları", "summerSchoolExamsStart", "summerSchoolExamsEnd"],
];

export function YearForm({ year, suggestedName }: { year?: YearData; suggestedName?: string }) {
  const [state, action, key] = useFormAction(takvimYiliKaydet);
  const v = state.ok && !year ? undefined : state.values;
  const e = state.errors ?? {};
  const field = (name: YearField, label: string) => (
    <Field id={`${year?.name ?? "yeni"}-${name}`} label={label} name={name} type="date" defaultValue={v?.[name] ?? year?.[name] ?? ""} error={e[name]} />
  );
  return (
    <form key={key} action={action} className="space-y-5">
      <input type="hidden" name="original" value={year?.name ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${year?.name ?? "yeni"}-name`} label="Eğitim yılı" name="name" required defaultValue={v?.name ?? year?.name ?? suggestedName} error={e.name} hint="Ör. 2027-28" />
        {field("nextFallStart", "Sonraki güz yarıyılının başlangıcı")}
      </div>
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
        {GROUPS.map(([label, start, end]) => (
          <fieldset key={start} className="grid grid-cols-2 gap-3">
            <legend className="mb-1.5 font-semibold">{label}</legend>
            {field(start, "Başlangıç")}
            {field(end, "Bitiş")}
          </fieldset>
        ))}
      </div>
      <SubmitButton variant="secondary">{year ? "Taslağa kaydet" : "Yılı taslağa ekle"}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function HolidayForm({ holiday }: { holiday?: HolidayData }) {
  const [state, action, key] = useFormAction(tatilKaydet);
  const v = state.ok && !holiday ? undefined : state.values;
  const e = state.errors ?? {};
  const id = holiday ? `${holiday.name}-${holiday.start}` : "yeni-tatil";
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="originalName" value={holiday?.name ?? ""} />
      <input type="hidden" name="originalStart" value={holiday?.start ?? ""} />
      <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr_1fr]">
        <Field id={`${id}-name`} label="Tatilin adı" name="name" required maxLength={100} defaultValue={v?.name ?? holiday?.name} error={e.name} />
        <Field id={`${id}-start`} label="İlk gün" name="start" type="date" required defaultValue={v?.start ?? holiday?.start} error={e.start} />
        <Field id={`${id}-end`} label="Son gün" name="end" type="date" defaultValue={v?.end ?? holiday?.end} error={e.end} hint={holiday ? undefined : "Tek günse boş bırak."} />
      </div>
      <div>
        <label className="flex w-fit items-center gap-2">
          <input type="checkbox" name="halfDay" defaultChecked={v ? v.halfDay === "on" : holiday?.halfDay} className="size-5 accent-brand-700" />
          Yarım gün (arife)
        </label>
        {e.halfDay && <p className="mt-1 text-sm text-fix-700">{e.halfDay}</p>}
      </div>
      <SubmitButton variant="secondary">{holiday ? "Taslağa kaydet" : "Tatili taslağa ekle"}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

function HiddenForm({ action, values, label, variant }: { action: Action; values: Record<string, string>; label: string; variant: "primary" | "secondary" | "danger" }) {
  const [state, formAction, key] = useFormAction(action);
  return (
    <form key={key} action={formAction} className="space-y-3">
      {Object.entries(values).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <SubmitButton variant={variant}>{label}</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export const RemoveYear = ({ name }: { name: string }) => <HiddenForm action={takvimYiliSil} values={{ original: name }} label="Yılı sil" variant="danger" />;
export const RemoveHoliday = ({ holiday }: { holiday: HolidayData }) => (
  <HiddenForm action={tatilSil} values={{ originalName: holiday.name, originalStart: holiday.start }} label="Tatili sil" variant="danger" />
);
export const Recheck = ({ internshipId }: { internshipId: string }) => <HiddenForm action={takvimSonrasiDenetle} values={{ internshipId }} label="Yeniden denetle" variant="secondary" />;

/** Taslağın onayı. Bileşen taslak bitince de durur ki sonuç iletisi ekranda kalsın. */
export function DraftDecision({ revision }: { revision: number | null }) {
  const [published, publish, publishKey] = useFormAction(taslagiYayimla);
  const [discarded, discard, discardKey] = useFormAction(taslagiSil);
  return (
    <div className="space-y-3">
      {revision !== null && (
        <div className="flex flex-wrap gap-3">
          <form key={`y${publishKey}`} action={publish}>
            <input type="hidden" name="revision" value={revision} />
            <SubmitButton>Onayla ve yayımla</SubmitButton>
          </form>
          <form key={`s${discardKey}`} action={discard}>
            <SubmitButton variant="danger">Taslağı sil</SubmitButton>
          </form>
        </div>
      )}
      {revision !== null ? !published.ok && <ResultMessage state={published} /> : <ResultMessage state={published.ok ? published : discarded} />}
    </div>
  );
}
