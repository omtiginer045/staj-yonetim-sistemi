// Ortak arayüz parçaları (sunucu bileşenleri; durum tutmaz).
import type { ComponentProps, ReactNode } from "react";

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-5 sm:p-7 ${className}`}>
      {title && <h2 className="mb-4 text-xl font-bold text-ink-900">{title}</h2>}
      {children}
    </section>
  );
}

export function PageTitle({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-[1.7rem] leading-tight font-extrabold text-ink-900 sm:text-4xl">{children}</h1>
      {subtitle && <p className="mt-2 max-w-2xl text-ink-600">{subtitle}</p>}
    </div>
  );
}

type FieldProps = ComponentProps<"input"> & { label: string; error?: string; hint?: ReactNode };

export function Field({ label, error, hint, id, name, ...input }: FieldProps) {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1">
      <label htmlFor={fieldId} className="block text-sm font-medium text-ink-800">
        {label}
      </label>
      <input
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-hata` : undefined}
        className="block w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-base text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30 aria-invalid:border-fix-500"
        {...input}
      />
      {hint && !error && <p className="text-sm text-ink-500">{hint}</p>}
      {error && (
        <p id={`${fieldId}-hata`} className="text-sm text-fix-700">
          {error}
        </p>
      )}
    </div>
  );
}

type SelectProps = ComponentProps<"select"> & { label: string; error?: string; options: { value: string; label: string }[]; placeholder?: string };

export function Select({ label, error, options, placeholder, id, name, ...select }: SelectProps) {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1">
      <label htmlFor={fieldId} className="block text-sm font-medium text-ink-800">
        {label}
      </label>
      <select
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        className="block w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-base text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30"
        {...select}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-fix-700">{error}</p>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error" | "warning"; children: ReactNode }) {
  const tones = {
    info: "bg-brand-100 text-brand-900",
    success: "bg-ok-200 text-ok-950",
    error: "bg-fix-100 text-fix-900",
    warning: "bg-wait-200 text-wait-950",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-4 py-3 text-[0.95rem] ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function Loading({ text = "Yükleniyor…" }: { text?: string }) {
  return <p className="py-8 text-center text-ink-500">{text}</p>;
}

/** Düğme görünümlü bağlantılar (düğmeler: components/form.tsx). */
export const LINK_BUTTON = {
  primary: "inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800",
  secondary: "inline-flex min-h-12 items-center justify-center rounded-lg px-5 font-semibold text-brand-800 ring-[1.5px] ring-brand-700 ring-inset hover:bg-brand-50",
} as const;

const CHIP = {
  ok: "bg-ok-200 text-ok-900", wait: "bg-wait-200 text-wait-900", fix: "bg-fix-100 text-fix-700", neutral: "bg-ink-100 text-ink-700",
} as const;

export function Chip({ tone = "neutral", children }: { tone?: keyof typeof CHIP; children: ReactNode }) {
  return <span className={`inline-block w-fit rounded-md px-2.5 py-1 text-sm font-semibold ${CHIP[tone]}`}>{children}</span>;
}

/** Durum etiketinin rengi: düzeltme pembe, biten yeşil, birinin işini bekleyen sarı, kendiliğinden ilerleyen gri. */
export function statusTone(status: string): keyof typeof CHIP {
  if (status === "NEEDS_FIX") return "fix";
  if (["APPROVED", "TRANSFERRED", "GRADE_PENDING"].includes(status)) return "ok";
  if (["SENT_TO_OFFICE", "IN_INTERNSHIP", "AI_CHECK"].includes(status)) return "neutral";
  return "wait";
}

export const ROLE_NAMES = { STUDENT: "Öğrenci", COMMISSION: "Komisyon", ADVISOR: "Danışman" } as const;

export { STATUS_NAMES } from "@/lib/durumlar";

export function formatDate(value: Date | null | undefined): string {
  return value ? value.toLocaleDateString("tr-TR", { timeZone: "UTC" }) : "—";
}
