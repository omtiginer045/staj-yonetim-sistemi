import { demoGiris } from "@/app/eylemler/giris";
import { Card, PageTitle } from "@/components/ui";
import { isDemoMode, isRegistrationEnabled } from "@/lib/ortam";
import { LoginForm } from "./giris-formu";

const DEMO_BUTTONS = [
  { role: "STUDENT", label: "Öğrenci olarak dene", hint: "Örnek EK-1 seç, denetimi gör" },
  { role: "COMMISSION", label: "Komisyon olarak dene", hint: "Başvuruları incele ve onayla" },
  { role: "ADVISOR", label: "Danışman olarak dene", hint: "Aktarılan stajları gör" },
];

export default function LoginPage() {
  const demo = isDemoMode();
  return (
    <div className={demo ? "grid items-start gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10" : "mx-auto max-w-md"}>
      <div>
        <PageTitle subtitle="Üniversite e-posta adresin ve şifrenle gir.">Giriş yap</PageTitle>
        <Card>
          <LoginForm registrationEnabled={isRegistrationEnabled()} />
        </Card>
      </div>
      {demo && (
        <section className="rounded-2xl bg-wait-200 p-5 text-wait-950 sm:p-7">
          <h2 className="text-2xl font-bold">Hesabın yoksa demoyu dene</h2>
          <p className="mt-2 mb-5">Şifre gerekmez. Demo ortamındaki bütün kişiler, firmalar ve belgeler sahtedir.</p>
          <div className="space-y-2">
            {DEMO_BUTTONS.map((b) => (
              <form key={b.role} action={demoGiris}>
                <input type="hidden" name="role" value={b.role} />
                <button type="submit" className="w-full rounded-lg bg-white px-4 py-3 text-left text-ink-900 hover:bg-wait-50">
                  <span className="block font-bold">{b.label}</span>
                  <span className="block text-sm text-ink-600">{b.hint}</span>
                </button>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
