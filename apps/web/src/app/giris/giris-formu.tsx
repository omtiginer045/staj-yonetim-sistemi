"use client";
import Link from "next/link";
import { useActionState } from "react";
import { dogrulamaTekrarGonder, girisYap } from "@/app/eylemler/giris";
import { ResultMessage, SubmitButton } from "@/components/form";
import { Field } from "@/components/ui";

export function LoginForm({ registrationEnabled }: { registrationEnabled: boolean }) {
  const [state, action] = useActionState(girisYap, {});
  const [resend, resendAction] = useActionState(dogrulamaTekrarGonder, {});
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <Field label="E-posta" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.errors?.email} />
        <Field label="Şifre" name="password" type="password" autoComplete="current-password" required error={state.errors?.password} />
        <ResultMessage state={state} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SubmitButton>Giriş yap</SubmitButton>
          <Link href="/sifremi-unuttum" className="text-sm text-teal-800 underline-offset-2 hover:underline">
            Şifremi unuttum
          </Link>
        </div>
      </form>
      {state.unverifiedEmail && (
        <form action={resendAction} className="space-y-2">
          <input type="hidden" name="email" value={state.unverifiedEmail} />
          <SubmitButton variant="secondary">Doğrulama bağlantısını yeniden gönder</SubmitButton>
          <ResultMessage state={resend} />
        </form>
      )}
      {registrationEnabled && (
        <p className="text-sm text-slate-600">
          Hesabınız yok mu?{" "}
          <Link href="/kayit" className="font-medium text-teal-800 underline-offset-2 hover:underline">
            Öğrenci olarak kayıt olun
          </Link>
        </p>
      )}
    </div>
  );
}
