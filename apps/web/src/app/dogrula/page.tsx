// E-posta doğrulama. Bağlantı yalnızca sayfayı açar; doğrulama düğmeyle yapılır
// (bağlantı önizleyicileri ya da ön yükleme token'ı kendiliğinden harcamasın).
import Link from "next/link";
import { Suspense } from "react";
import { epostaDogrula } from "@/app/eylemler/giris";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Loading, Notice, PageTitle } from "@/components/ui";

async function Verify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <Notice tone="error">Bağlantı eksik. E-postadaki bağlantıyı açın.</Notice>;
  return (
    <ActionForm action={epostaDogrula}>
      <input type="hidden" name="token" value={token} />
      <SubmitButton>E-postamı doğrula</SubmitButton>
    </ActionForm>
  );
}

export default function VerifyPage({ searchParams }: PageProps<"/dogrula">) {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageTitle>E-posta doğrulama</PageTitle>
      <Card>
        <Suspense fallback={<Loading />}>
          <Verify searchParams={searchParams as Promise<{ token?: string }>} />
        </Suspense>
        <p className="mt-4 text-sm">
          <Link href="/giris" className="text-teal-800 underline-offset-2 hover:underline">
            Giriş sayfası
          </Link>
        </p>
      </Card>
    </div>
  );
}
