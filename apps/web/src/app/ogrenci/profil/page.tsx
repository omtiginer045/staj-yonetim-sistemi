import { Suspense } from "react";
import { danismanSec } from "@/app/eylemler/ogrenci";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Loading, PageTitle, Select } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";

async function Profile() {
  const user = await requireUser(["STUDENT"]);
  const [me, advisors] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { email: true, studentNumber: true, advisorId: true } }),
    prisma.user.findMany({
      where: { unitId: user.unitId, role: "ADVISOR", isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <div className="space-y-6">
      <Card title="Hesap bilgileri">
        <dl className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <dt className="text-sm text-slate-500">Ad soyad</dt>
          <dd>{user.name}</dd>
          <dt className="text-sm text-slate-500">E-posta</dt>
          <dd className="break-all">{me.email}</dd>
          <dt className="text-sm text-slate-500">Öğrenci no</dt>
          <dd>{me.studentNumber ?? "—"}</dd>
        </dl>
      </Card>
      <Card title="Danışman">
        <ActionForm action={danismanSec}>
          <Select
            label="Danışmanınız"
            name="advisorId"
            defaultValue={me.advisorId ?? ""}
            placeholder="Seçin"
            options={advisors.map((a) => ({ value: a.id, label: a.name }))}
          />
          <SubmitButton>Kaydet</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageTitle>Profil</PageTitle>
      <Suspense fallback={<Loading />}>
        <Profile />
      </Suspense>
    </>
  );
}
