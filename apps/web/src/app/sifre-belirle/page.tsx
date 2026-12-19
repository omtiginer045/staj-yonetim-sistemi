import { Suspense } from "react";
import { Card, Loading, Notice, PageTitle } from "@/components/ui";
import { SetPasswordForm } from "./sifre-formu";

async function Form({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <Notice tone="error">Bağlantı eksik. E-postadaki bağlantıyı açın.</Notice>;
  return <SetPasswordForm token={token} />;
}

export default function SetPasswordPage({ searchParams }: PageProps<"/sifre-belirle">) {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageTitle>Şifre belirleme</PageTitle>
      <Card>
        <Suspense fallback={<Loading />}>
          <Form searchParams={searchParams as Promise<{ token?: string }>} />
        </Suspense>
      </Card>
    </div>
  );
}
