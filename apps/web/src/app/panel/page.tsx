// Girişten sonra kullanıcıyı rolüne göre kendi paneline gönderir.
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { HOME_BY_ROLE, requireUser } from "@/lib/yetki";

async function Redirect(): Promise<null> {
  const user = await requireUser();
  redirect(HOME_BY_ROLE[user.role]);
}

export default function PanelPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Redirect />
    </Suspense>
  );
}
