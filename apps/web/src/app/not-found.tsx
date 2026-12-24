import Link from "next/link";
import { PublicShell } from "@/components/kabuk";
import { LINK_BUTTON, PageTitle } from "@/components/ui";

export default function NotFound() {
  return (
    <PublicShell>
      <PageTitle subtitle="Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.">Sayfa bulunamadı</PageTitle>
      <Link href="/panel" className={LINK_BUTTON.primary}>Paneline dön</Link>
    </PublicShell>
  );
}
