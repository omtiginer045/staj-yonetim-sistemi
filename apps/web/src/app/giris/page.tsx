import { demoGiris } from "@/app/eylemler/giris";
import { Card, PageTitle } from "@/components/ui";
import { isDemoMode, isRegistrationEnabled } from "@/lib/ortam";
import { LoginForm } from "./giris-formu";

const DEMO_BUTTONS = [
  { role: "STUDENT", label: "Öğrenci olarak dene" },
  { role: "COMMISSION", label: "Komisyon olarak dene" },
  { role: "ADVISOR", label: "Danışman olarak dene" },
];

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageTitle subtitle="Üniversite e-posta adresiniz ve şifrenizle girin.">Giriş</PageTitle>
      <Card>
        <LoginForm registrationEnabled={isRegistrationEnabled()} />
      </Card>
      {isDemoMode() && (
        <Card title="Demo hesapları">
          <p className="mb-4 text-sm text-slate-600">
            Şifre gerekmez. Demo ortamındaki bütün kişiler, firmalar ve belgeler sahtedir.
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {DEMO_BUTTONS.map((b) => (
              <form key={b.role} action={demoGiris}>
                <input type="hidden" name="role" value={b.role} />
                <button
                  type="submit"
                  className="min-h-11 w-full rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50"
                >
                  {b.label}
                </button>
              </form>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
