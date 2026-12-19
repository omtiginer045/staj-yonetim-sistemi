import { sifremiUnuttum } from "@/app/eylemler/giris";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Field, PageTitle } from "@/components/ui";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageTitle subtitle="Hesabınızın e-posta adresine şifre belirleme bağlantısı gönderilir.">Şifremi unuttum</PageTitle>
      <Card>
        <ActionForm action={sifremiUnuttum}>
          <Field label="E-posta" name="email" type="email" autoComplete="email" required />
          <SubmitButton>Bağlantı gönder</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
