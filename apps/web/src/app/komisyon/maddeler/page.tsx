// GR-82: EK-1 kontrol maddeleri. Kuralların kendisi komisyonun belgesinden gelir; panelden açılır, kapanır, adlandırılır.
import { Suspense } from "react";
import { Card, Loading, PageTitle } from "@/components/ui";
import { loadRuleset } from "@/lib/kurallar-veri";
import { requireUser } from "@/lib/yetki";
import { ItemsForm } from "./formlar";

async function Items() {
  const user = await requireUser(["COMMISSION"]);
  const { version, items } = await loadRuleset(user.unitId);
  const closed = items.filter((i) => !i.isActive).length;
  return (
    <Card title={`Kural seti sürüm ${version}`}>
      <p className="-mt-3 mb-4 text-ink-600">
        {items.length - closed} madde açık{closed > 0 && `, ${closed} madde kapalı`}. Daha önce denetlenmiş belgelerin sonucu değişmez.
      </p>
      <ItemsForm version={version} items={items.map(({ number, title, decisionType, isActive }) => ({ number, title, decisionType, isActive }))} />
    </Card>
  );
}

export default function ItemsPage() {
  return (
    <>
      <PageTitle subtitle="EK-1 bu maddelere göre denetlenir. İşaretini kaldırdığın madde yeni denetimlerde kontrol edilmez.">Kontrol maddeleri</PageTitle>
      <Suspense fallback={<Loading />}>
        <Items />
      </Suspense>
    </>
  );
}
