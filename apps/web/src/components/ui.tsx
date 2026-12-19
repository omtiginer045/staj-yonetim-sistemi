// Ortak arayüz parçaları (sunucu bileşenleri; durum tutmaz).
import type { ComponentProps, ReactNode } from "react";

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
      {title && <h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>}
      {children}
    </section>
  );
}

export function PageTitle({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{children}</h1>
      {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
    </div>
  );
}

type FieldProps = ComponentProps<"input"> & { label: string; error?: string; hint?: ReactNode };

export function Field({ label, error, hint, id, name, ...input }: FieldProps) {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1">
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
        {label}
      </label>
      <input
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-hata` : undefined}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 aria-invalid:border-red-500"
        {...input}
      />
      {hint && !error && <p className="text-sm text-slate-500">{hint}</p>}
      {error && (
        <p id={`${fieldId}-hata`} className="text-sm text-red-700">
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
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
        {label}
      </label>
      <select
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        {...select}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error" | "warning"; children: ReactNode }) {
  const tones = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-red-200 bg-red-50 text-red-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function Loading({ text = "Yükleniyor…" }: { text?: string }) {
  return <p className="py-8 text-center text-slate-500">{text}</p>;
}

export const ROLE_NAMES = { STUDENT: "Öğrenci", COMMISSION: "Komisyon", ADVISOR: "Danışman" } as const;

export const STATUS_NAMES: Record<string, string> = {
  DRAFT: "Taslak",
  AI_CHECK: "Yapay zekâ kontrolü",
  NEEDS_FIX: "Düzeltme bekleniyor",
  COMMISSION_REVIEW: "Komisyon onayı",
  SENT_TO_OFFICE: "Staj bürosuna gönderildi",
  SGK_CHECK: "SGK kontrolü",
  IN_INTERNSHIP: "Stajda",
  LOGBOOK_PENDING: "Defter ve video bekleniyor",
  LOGBOOK_REVIEW: "Defter incelemede",
  RECORD_PENDING: "Sicil fişi bekleniyor",
  APPROVED: "Staj onaylandı",
  TRANSFERRED: "Danışmana aktarıldı",
  GRADE_PENDING: "Danışman notu bekleniyor",
};

export function formatDate(value: Date | null | undefined): string {
  return value ? value.toLocaleDateString("tr-TR", { timeZone: "UTC" }) : "—";
}
