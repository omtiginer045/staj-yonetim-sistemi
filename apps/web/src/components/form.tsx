"use client";
// Sunucu eylemi bağlı formlar: gönderim durumu ve sonuç mesajı.
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/eylemler/durum";

export function SubmitButton({ children, variant = "primary" }: { children: ReactNode; variant?: "primary" | "secondary" | "danger" }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-teal-700 text-white hover:bg-teal-800 focus-visible:outline-teal-700",
    secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:outline-slate-500",
    danger: "border border-red-300 bg-white text-red-700 hover:bg-red-50 focus-visible:outline-red-600",
  };
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${styles[variant]}`}
    >
      {pending ? "Gönderiliyor…" : children}
    </button>
  );
}

export function ResultMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  const tone = state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900";
  return (
    <div role={state.ok ? "status" : "alert"} className={`rounded-lg border px-4 py-3 text-sm ${tone}`}>
      {state.message}
    </div>
  );
}

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * useActionState + her sonuçta artan bir sayaç. Sayaç formun `key`i olur: React form eylemden sonra
 * alanları sıfırlar, ama <select>'in varsayılan değeri sıfırlamada yenilenmez. Form yeniden kurulunca
 * alanlar sunucunun gönderdiği güncel değerlerle (ya da girilen değerlerle) gelir.
 */
export function useFormAction(action: Action) {
  const [state, formAction] = useActionState(
    async (previous: ActionState & { _n?: number }, formData: FormData) => ({
      ...(await action(previous, formData)),
      _n: (previous._n ?? 0) + 1,
    }),
    {} as ActionState & { _n?: number },
  );
  return [state, formAction, state._n ?? 0] as const;
}

/** Basit eylem formu: alanları çocuk olarak alır, sonucu altında gösterir. */
export function ActionForm({
  action,
  children,
  className = "space-y-4",
}: {
  action: Action;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, key] = useFormAction(action);
  return (
    <form key={key} action={formAction} className={className}>
      {children}
      <ResultMessage state={state} />
    </form>
  );
}
