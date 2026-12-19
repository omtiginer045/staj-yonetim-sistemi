// Komisyon: komisyon ve danışman hesabı açma, hesabı devre dışı bırakma, öğrencinin danışmanını değiştirme.
// Kendi kendine kayıt yalnızca öğrenciler içindir; diğer hesapları komisyon açar (CLAUDE.md, "Giriş").
import { Suspense } from "react";
import { danismanDegistir, davetTekrarGonder, hesapDurumuDegistir, personelEkle } from "@/app/eylemler/yonetim";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Field, Loading, PageTitle, ROLE_NAMES, Select } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";

async function Users() {
  const actor = await requireUser(["COMMISSION"]);
  const users = await prisma.user.findMany({
    where: { unitId: actor.unitId },
    select: {
      id: true, name: true, email: true, role: true, isActive: true, studentNumber: true, advisorId: true,
      passwordHash: true, emailVerifiedAt: true,
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  const staff = users.filter((u) => u.role !== "STUDENT");
  const students = users.filter((u) => u.role === "STUDENT");
  const advisors = users.filter((u) => u.role === "ADVISOR" && u.isActive).map((a) => ({ value: a.id, label: a.name }));
  // Demo hesaplarının şifresi bilerek yoktur (yalnızca demo düğmeleriyle girilir); davet gösterilmez.
  const needsPassword = (u: { passwordHash: string | null; isActive: boolean }) => !actor.unitIsDemo && u.isActive && !u.passwordHash;

  return (
    <div className="space-y-6">
      <Card title="Yeni komisyon üyesi ya da danışman">
        <ActionForm action={personelEkle} className="grid gap-4 sm:grid-cols-2">
          <Field label="Ad soyad (unvanıyla)" name="name" required />
          <Field label="E-posta" name="email" type="email" required />
          <Select
            label="Rol"
            name="role"
            required
            defaultValue="ADVISOR"
            options={[
              { value: "ADVISOR", label: "Danışman" },
              { value: "COMMISSION", label: "Komisyon" },
            ]}
          />
          <div className="flex items-end">
            <SubmitButton>Hesap aç ve davet gönder</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <Card title="Komisyon ve danışmanlar">
        <ul className="divide-y divide-slate-100">
          {staff.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">
                  {u.name} <span className="text-sm font-normal text-slate-500">· {ROLE_NAMES[u.role]}</span>
                  {!u.isActive && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs">devre dışı</span>}
                  {needsPassword(u) && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">şifre belirlenmedi</span>}
                </p>
                <p className="break-all text-sm text-slate-500">{u.email}</p>
              </div>
              {u.id !== actor.id && (
                <div className="flex flex-wrap items-start gap-2">
                  {needsPassword(u) && (
                    <ActionForm action={davetTekrarGonder} className="space-y-2">
                      <input type="hidden" name="userId" value={u.id} />
                      <SubmitButton variant="secondary">Daveti yeniden gönder</SubmitButton>
                    </ActionForm>
                  )}
                  <ActionForm action={hesapDurumuDegistir} className="space-y-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="active" value={u.isActive ? "false" : "true"} />
                    <SubmitButton variant={u.isActive ? "danger" : "secondary"}>{u.isActive ? "Devre dışı bırak" : "Etkinleştir"}</SubmitButton>
                  </ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Öğrenciler">
        {students.length === 0 ? (
          <p className="text-slate-600">Kayıtlı öğrenci yok.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {students.map((s) => (
              <li key={s.id} className="grid gap-3 py-3 sm:grid-cols-[1fr_22rem] sm:items-end">
                <div>
                  <p className="font-medium">
                    {s.name} <span className="text-sm font-normal tabular-nums text-slate-500">· {s.studentNumber}</span>
                    {!s.emailVerifiedAt && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">e-posta doğrulanmadı</span>}
                    {!s.isActive && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs">devre dışı</span>}
                  </p>
                  <p className="break-all text-sm text-slate-500">{s.email}</p>
                </div>
                <ActionForm action={danismanDegistir} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="studentId" value={s.id} />
                  <div className="min-w-48 flex-1">
                    <Select label="Danışman" name="advisorId" defaultValue={s.advisorId ?? ""} placeholder="Seçilmedi" options={advisors} />
                  </div>
                  <SubmitButton variant="secondary">Değiştir</SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function UsersPage() {
  return (
    <>
      <PageTitle subtitle="Danışman değişiklikleri loglanır.">Kullanıcılar</PageTitle>
      <Suspense fallback={<Loading />}>
        <Users />
      </Suspense>
    </>
  );
}
