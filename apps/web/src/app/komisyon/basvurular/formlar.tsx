"use client";
// Komisyon başvuru ekranlarının istemci parçaları: seçimli liste ve büroya gönderim, onay, ret, onay belgesi.
import Link from "next/link";
import { useState } from "react";
import {
  basvuruOnayla,
  basvuruReddet,
  buroyaGonder,
  demoBasvurulariniYenidenKur,
  demoOnayBelgesiEkle,
  onayBelgesiYukle,
} from "@/app/eylemler/komisyon";
import { danismanaAktar } from "@/app/eylemler/defter";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";

export type ListRow = {
  id: string;
  studentName: string;
  studentNumber: string | null;
  company: string | null;
  period: string;
  statusName: string;
  approved: boolean;
  objection: boolean;
  selectable: boolean;
  warning: string | null;
};

/**
 * GR-20, GR-23, GR-50: liste. "buro": onaylı ve gönderilmemiş başvurular seçilip tek Excel'le staj bürosuna
 * gönderilir. "aktarim": onaylı stajlar seçilip danışmana aktarılır.
 */
export function DispatchTable({
  rows,
  recipient,
  mode = "buro",
}: {
  rows: ListRow[];
  recipient: string;
  mode?: "buro" | "aktarim";
}) {
  const [state, action, key] = useFormAction(mode === "aktarim" ? danismanaAktar : buroyaGonder);
  const selectable = rows.filter((r) => r.selectable).map((r) => r.id);
  const [picked, setSelected] = useState<string[]>([]);
  // Gönderilen satırlar seçilebilir olmaktan çıkar: seçim yalnızca hâlâ gönderilebilenleri sayar.
  const selected = picked.filter((id) => selectable.includes(id));
  const all =
    selectable.length > 0 && selectable.every((id) => selected.includes(id));
  const toggle = (id: string) =>
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );

  return (
    <form key={key} action={action} className="space-y-4">
      {rows.length === 0 ? (
        <p className="text-slate-600">Bu filtreye uyan başvuru yok.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="w-10 py-2">
                  {selectable.length > 0 && (
                    <input
                      type="checkbox"
                      aria-label="Gönderilebilenlerin hepsini seç"
                      checked={all}
                      onChange={() => setSelected(all ? [] : selectable)}
                      className="size-4 accent-teal-700"
                    />
                  )}
                </th>
                <th className="py-2 font-medium">Öğrenci</th>
                <th className="py-2 font-medium">Firma ve tarihler</th>
                <th className="py-2 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="py-3">
                    {r.selectable && (
                      <input
                        type="checkbox"
                        name="ids"
                        value={r.id}
                        checked={selected.includes(r.id)}
                        onChange={() => toggle(r.id)}
                        aria-label={`${r.studentName} seç`}
                        className="size-4 accent-teal-700"
                      />
                    )}
                  </td>
                  <td className="py-3">
                    <Link
                      href={`/komisyon/basvurular/${r.id}`}
                      className="font-medium text-teal-800 underline-offset-2 hover:underline"
                    >
                      {r.studentName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {r.studentNumber ?? "—"}
                    </p>
                  </td>
                  <td className="py-3">
                    <p>{r.company ?? "Firma girilmedi"}</p>
                    <p className="text-xs text-slate-500">{r.period}</p>
                  </td>
                  <td className="py-3">
                    <p>{r.statusName}</p>
                    <div className="mt-1 flex flex-wrap gap-1 text-xs">
                      {r.approved && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-900">
                          onaylı
                        </span>
                      )}
                      {r.objection && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">
                          itirazlı
                        </span>
                      )}
                      {r.warning && (
                        <span className="rounded bg-red-50 px-1.5 py-0.5 text-red-900">
                          {r.warning}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selectable.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <SubmitButton>
            {mode === "aktarim" ? `Danışmana aktar (${selected.length})` : `Staj bürosuna gönder (${selected.length})`}
          </SubmitButton>
          <p className="text-sm text-slate-600">{recipient}</p>
        </div>
      )}
      <ResultMessage state={state} />
      {mode === "buro" && state.url && (
        <a
          href={state.url}
          className="inline-block text-sm font-semibold text-teal-800 underline-offset-2 hover:underline"
        >
          Gönderilen Excel dosyasını indir
        </a>
      )}
    </form>
  );
}

export function ApproveForm({ internshipId }: { internshipId: string }) {
  const [state, action, key] = useFormAction(basvuruOnayla);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <SubmitButton>Başvuruyu onayla</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

/** GR-22: gerekçeli ret; yeniden yüklenecek evraklar seçilir (GR-17). */
export function RejectForm({
  internshipId,
  documents,
}: {
  internshipId: string;
  documents: { kind: string; name: string }[];
}) {
  const [state, action, key] = useFormAction(basvuruReddet);
  return (
    <form key={key} action={action} className="space-y-4">
      <input type="hidden" name="internshipId" value={internshipId} />
      <div className="space-y-1">
        <label
          htmlFor="reason"
          className="block text-sm font-medium text-slate-800"
        >
          Gerekçe (öğrenciye gider)
        </label>
        <textarea
          id="reason"
          name="reason"
          rows={3}
          defaultValue={state.values?.reason ?? ""}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-teal-700"
          placeholder="Ör. EK-1'deki kaşe okunmuyor; belgeyi daha net taratıp yükleyin."
        />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-800">
          Yeniden yüklenecek evraklar
        </legend>
        {documents.map((d, i) => (
          <label
            key={d.kind}
            className="flex items-start gap-3 text-sm text-slate-800"
          >
            <input
              type="checkbox"
              name="fix"
              value={d.kind}
              defaultChecked={i === 0}
              className="mt-0.5 size-5 shrink-0 accent-teal-700"
            />
            {d.name}
          </label>
        ))}
      </fieldset>
      <SubmitButton variant="danger">Düzeltmeye gönder</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function ApprovalLetterUpload({
  internshipId,
}: {
  internshipId: string;
}) {
  const [state, action, key] = useFormAction(onayBelgesiYukle);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <input
        type="file"
        name="file"
        accept="application/pdf"
        required
        className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2"
      />
      <SubmitButton variant="secondary">Onay belgesini yükle</SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function DemoApprovalLetter({ internshipId }: { internshipId: string }) {
  const [state, action, key] = useFormAction(demoOnayBelgesiEkle);
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="internshipId" value={internshipId} />
      <SubmitButton variant="secondary">
        Örnek (sahte) onay belgesi ekle
      </SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}

export function DemoRebuild() {
  const [state, action, key] = useFormAction(demoBasvurulariniYenidenKur);
  return (
    <form key={key} action={action} className="space-y-3">
      <SubmitButton variant="secondary">
        Demo başvurularını yeniden kur
      </SubmitButton>
      <ResultMessage state={state} />
    </form>
  );
}
