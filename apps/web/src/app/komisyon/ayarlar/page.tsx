// GR-24: staj bürosunun e-posta adresi ve gönderim yöntemi; gönderim geçmişi ve Excel dosyaları (GR-23).
import { Suspense } from "react";
import { buroAyarlariniKaydet } from "@/app/eylemler/komisyon";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Field, Loading, Notice, PageTitle, Select } from "@/components/ui";
import { prisma } from "@/lib/db";
import { DISPATCH_METHODS } from "@/lib/komisyon";
import { loadOfficeSettings } from "@/lib/komisyon-veri";
import { formatDateTime } from "@/lib/tarih";
import { requireUser } from "@/lib/yetki";

const DISPATCH_STATUS = { SENT: "e-postayla gönderildi", NOT_SENT: "e-posta gönderilmedi", FAILED: "gönderilemedi" } as const;

async function Settings() {
  const user = await requireUser(["COMMISSION"]);
  const [settings, dispatches] = await Promise.all([
    loadOfficeSettings(user.unitId),
    prisma.officeDispatch.findMany({
      where: { unitId: user.unitId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { sentBy: { select: { name: true } }, _count: { select: { internships: true } } },
    }),
  ]);
  return (
    <div className="space-y-6">
      <Card title="Staj bürosu (GR-24)">
        {user.unitIsDemo && (
          <div className="mb-4">
            <Notice tone="info">Demo ortamında e-posta gönderilmez; gönderim yine kaydedilir ve Excel dosyası indirilebilir.</Notice>
          </div>
        )}
        <ActionForm action={buroAyarlariniKaydet} className="grid gap-4 sm:grid-cols-2">
          <Field label="Staj bürosunun e-posta adresi" name="email" type="email" defaultValue={settings.email ?? ""} />
          <Select
            label="Gönderim yöntemi"
            name="method"
            defaultValue={settings.method}
            options={Object.entries(DISPATCH_METHODS).map(([value, label]) => ({ value, label }))}
          />
          <div>
            <SubmitButton>Kaydet</SubmitButton>
          </div>
        </ActionForm>
      </Card>
      <Card title="Gönderim geçmişi">
        {dispatches.length === 0 ? (
          <p className="text-slate-600">Henüz gönderim yok.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {dispatches.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">
                    {formatDateTime(d.createdAt)} · {d._count.internships || "—"} başvuru · {DISPATCH_STATUS[d.status]}
                  </p>
                  <p className="text-slate-500">
                    {d.sentBy?.name ?? "—"}
                    {d.recipient ? ` → ${d.recipient}` : ""}
                    {d.detail ? ` · ${d.detail}` : ""}
                  </p>
                </div>
                <a href={`/api/gonderimler/${d.id}`} className="font-semibold text-teal-800 underline-offset-2 hover:underline">
                  Excel&apos;i indir
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageTitle subtitle="Staj bürosunun adresi, gönderim yöntemi ve gönderim geçmişi.">Ayarlar</PageTitle>
      <Suspense fallback={<Loading />}>
        <Settings />
      </Suspense>
    </>
  );
}
