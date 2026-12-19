"use client";
import Link from "next/link";
import { kayitOl } from "@/app/eylemler/giris";
import { ResultMessage, SubmitButton, useFormAction } from "@/components/form";
import { Field, Select } from "@/components/ui";

export function RegisterForm({ advisors }: { advisors: { value: string; label: string }[] }) {
  const [state, action, key] = useFormAction(kayitOl);
  if (state.ok) {
    return (
      <div className="space-y-4">
        <ResultMessage state={state} />
        <Link href="/giris" className="font-medium text-teal-800 underline-offset-2 hover:underline">
          Giriş sayfasına dön
        </Link>
      </div>
    );
  }
  const v = state.values ?? {};
  const e = state.errors ?? {};
  return (
    <form key={key} action={action} className="space-y-4">
      <Field label="Ad soyad" name="name" autoComplete="name" required defaultValue={v.name} error={e.name} />
      <Field
        label="Üniversite e-postası"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={v.email}
        error={e.email}
        hint="Yalnızca @ogr.balikesir.edu.tr uzantılı adresler kabul edilir."
      />
      <Field
        label="Öğrenci numarası"
        name="studentNumber"
        inputMode="numeric"
        required
        defaultValue={v.studentNumber}
        error={e.studentNumber}
        hint="12 haneli, ör. 202313709045"
      />
      <Select
        label="Danışmanınız"
        name="advisorId"
        required
        defaultValue={v.advisorId ?? ""}
        placeholder="Seçin"
        options={advisors}
        error={e.advisorId}
      />
      <Field label="Şifre" name="password" type="password" autoComplete="new-password" required error={e.password} hint="En az 10 karakter; harf ve rakam içermeli." />
      <Field label="Şifre (tekrar)" name="passwordAgain" type="password" autoComplete="new-password" required error={e.passwordAgain} />
      <ResultMessage state={state} />
      <SubmitButton>Kayıt ol</SubmitButton>
    </form>
  );
}
