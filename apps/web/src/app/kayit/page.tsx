import { io } from "next/cache";
import { Suspense } from "react";
import { Card, Loading, Notice, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { isRegistrationEnabled, MAIN_UNIT } from "@/lib/ortam";
import { RegisterForm } from "./kayit-formu";

async function Registration() {
  // Danışman listesini komisyon oluşturur; öğrenci kayıtta buradan seçer. Liste her istekte okunur
  // (build anında statik sayfaya gömülürse yeni eklenen danışman görünmez).
  await io();
  const advisors = await prisma.user.findMany({
    where: { role: "ADVISOR", isActive: true, unit: { shortName: MAIN_UNIT } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  if (advisors.length === 0) {
    return <Notice tone="warning">Danışman listesi henüz oluşturulmadı; kayıt yapılamıyor. Staj komisyonuna başvurun.</Notice>;
  }
  return <RegisterForm advisors={advisors.map((a) => ({ value: a.id, label: a.name }))} />;
}

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageTitle subtitle="Kayıttan sonra e-posta adresinizi doğrulamanız gerekir.">Öğrenci kaydı</PageTitle>
      <Card>
        {isRegistrationEnabled() ? (
          <Suspense fallback={<Loading />}>
            <Registration />
          </Suspense>
        ) : (
          <Notice>Öğrenci kaydı şu an kapalı. Giriş sayfasındaki demo hesaplarıyla sistemi deneyebilirsiniz.</Notice>
        )}
      </Card>
    </div>
  );
}
