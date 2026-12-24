"use client";
// Sunucu eylemi bağlı formlar: gönderim durumu ve sonuç mesajı.
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/eylemler/durum";

export function SubmitButton({ children, variant = "primary" }: { children: ReactNode; variant?: "primary" | "secondary" | "danger" }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-brand-700 text-white hover:bg-brand-800 focus-visible:outline-brand-700",
    secondary: "bg-white text-brand-800 ring-[1.5px] ring-brand-700 ring-inset hover:bg-brand-50 focus-visible:outline-brand-700",
    danger: "bg-white text-fix-700 ring-[1.5px] ring-fix-700 ring-inset hover:bg-fix-50 focus-visible:outline-fix-600",
  };
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${styles[variant]}`}
    >
      {pending ? "Gönderiliyor…" : children}
    </button>
  );
}

export function ResultMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  const tone = state.ok ? "bg-ok-200 text-ok-950" : "bg-fix-100 text-fix-900";
  return (
    <div role={state.ok ? "status" : "alert"} className={`rounded-lg px-4 py-3 text-[0.95rem] ${tone}`}>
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
