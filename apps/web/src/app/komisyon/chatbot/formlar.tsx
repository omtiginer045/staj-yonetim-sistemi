"use client";
// Komisyonun chatbot inceleme formu (GR-64, GR-65, GR-66; GR-09). Hangi düğmenin basıldığı "islem" alanıyla gider.
import { ResultMessage, useFormAction } from "@/components/form";
import { soruIncele } from "@/app/eylemler/sohbet";
import { useFormStatus } from "react-dom";

type Mode = "answered" | "unknown" | "knowledge";

function Button({ value, children, variant = "primary" }: { value: string; children: string; variant?: "primary" | "secondary" | "danger" }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-teal-700 text-white hover:bg-teal-800",
    secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    danger: "border border-red-300 bg-white text-red-700 hover:bg-red-50",
  };
  return (
    <button type="submit" name="islem" value={value} disabled={pending} className={`inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${styles[variant]}`}>
      {children}
    </button>
  );
}

export function ReviewForm({ id, mode, question, answer, kbQuestion, showInFaq }: {
  id: string;
  mode: Mode;
  question: string;
  answer: string;
  kbQuestion: string | null;
  showInFaq: boolean;
}) {
  const [state, action, key] = useFormAction(soruIncele);
  const input = "block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  const answerLabel = mode === "answered" ? "Düzeltilmiş cevap (yalnızca \"Düzelt\" için)" : mode === "unknown" ? "Komisyonun cevabı" : "Bilgi tabanındaki cevap";
  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">{answerLabel}</span>
        <textarea name="cevap" rows={3} defaultValue={state.values?.cevap ?? answer} className={input} />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Bilgi tabanına girecek soru</span>
        <input name="kbSoru" defaultValue={kbQuestion ?? question} maxLength={500} className={input} />
        <span className="block text-xs text-slate-500">Sonraki cevaplarda kaynak olarak kullanılır; öğrencinin yazdığı kişisel bilgiyi çıkarın.</span>
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-800">
        <input type="checkbox" name="sss" defaultChecked={showInFaq} className="size-4" />
        Bilgi Merkezi&apos;nde sık sorulan sorularda göster
      </label>
      <div className="flex flex-wrap gap-2">
        {mode === "answered" && (
          <>
            <Button value="dogrula">Doğru</Button>
            <Button value="duzelt" variant="secondary">Düzelt</Button>
            <Button value="gec" variant="secondary">Bilgi tabanına ekleme</Button>
          </>
        )}
        {mode === "unknown" && (
          <>
            <Button value="cevapla">Cevapla</Button>
            <Button value="gec" variant="secondary">Cevap gerekmiyor</Button>
          </>
        )}
        {mode === "knowledge" && (
          <>
            <Button value="kaydet">Kaydet</Button>
            <Button value="kaldir" variant="danger">Bilgi tabanından çıkar</Button>
          </>
        )}
      </div>
      <ResultMessage state={state} />
    </form>
  );
}
