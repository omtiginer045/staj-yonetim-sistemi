"use client";
import Link from "next/link";
import { useActionState } from "react";
import { sifreBelirle } from "@/app/eylemler/giris";
import { ResultMessage, SubmitButton } from "@/components/form";
import { Field } from "@/components/ui";

export function SetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(sifreBelirle, {});
  if (state.ok) {
    return (
      <div className="space-y-4">
        <ResultMessage state={state} />
        <Link href="/giris" className="font-medium text-brand-800 underline-offset-2 hover:underline">
          Giriş yap
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="Yeni şifre" name="password" type="password" autoComplete="new-password" required error={state.errors?.password} hint="En az 10 karakter; harf ve rakam içermeli." />
      <Field label="Yeni şifre (tekrar)" name="passwordAgain" type="password" autoComplete="new-password" required error={state.errors?.passwordAgain} />
      <ResultMessage state={state} />
      <SubmitButton>Şifreyi kaydet</SubmitButton>
    </form>
  );
}
