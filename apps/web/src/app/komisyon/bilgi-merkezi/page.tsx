// Komisyon: Staj Bilgi Merkezi içeriğini düzenleme (GR-03 adımlar, GR-07 dönemler ve duyurular, GR-06 kaynaklar).
// Yalnızca komisyonun kendi biriminin içeriği; evrak listesi ve şablonlar 11. adımda (GR-81).
import Link from "next/link";
import { Suspense } from "react";
import { Card, Loading, PageTitle, STATUS_NAMES } from "@/components/ui";
import { loadInfoSettings } from "@/lib/bilgi-merkezi-veri";
import { formatInstant } from "@/lib/tarih";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";
import { AnnouncementEditor, PublishToggle, SettingsEditor, StepEditor } from "./formlar";

const STATUS_OPTIONS = Object.entries(STATUS_NAMES).map(([value, label]) => ({ value, label }));

async function Editor() {
  const actor = await requireUser(["COMMISSION"]);
  const [steps, announcements, settings] = await Promise.all([
    prisma.infoStep.findMany({ where: { unitId: actor.unitId }, orderBy: { number: "asc" } }),
    prisma.announcement.findMany({ where: { unitId: actor.unitId }, orderBy: { createdAt: "desc" } }),
    loadInfoSettings(actor.unitId),
  ]);
  return (
    <div className="space-y-6">
      <Card title="Başvuru dönemleri ve kaynaklar">
        <SettingsEditor settings={settings} />
      </Card>

      <Card title="Duyurular">
        <div className="space-y-4">
          {announcements.map((a) => (
            <details key={a.id} className="rounded-lg border border-slate-200 p-4">
              <summary className="cursor-pointer font-medium text-slate-900">
                {a.title}{" "}
                <span className="text-sm font-normal text-slate-500">
                  · {formatInstant(a.createdAt)} · {a.isPublished ? "yayında" : "yayında değil"}
                </span>
              </summary>
              <div className="mt-4 space-y-4">
                <AnnouncementEditor announcement={a} />
                <PublishToggle id={a.id} isPublished={a.isPublished} />
              </div>
            </details>
          ))}
          <div className="rounded-lg border border-dashed border-slate-300 p-4">
            <h3 className="mb-3 font-semibold text-slate-900">Yeni duyuru</h3>
            <AnnouncementEditor />
          </div>
        </div>
      </Card>

      <Card title="Süreç adımları">
        <p className="mb-4 text-sm text-slate-600">
          Her adımın altındaki durumlar, öğrenciye Bilgi Merkezi&apos;nde &quot;şu an bu adımdasınız&quot; işaretini gösterir. Bir durum yalnızca bir
          adıma bağlanabilir. Onaylandı, danışmana aktarıldı ve not bekleniyor durumlarında süreç tamamlanmış sayılır.
        </p>
        <div className="space-y-3">
          {steps.map((step) => (
            <details key={step.id} className="rounded-lg border border-slate-200 p-4">
              <summary className="cursor-pointer font-medium text-slate-900">
                {step.number}. {step.title} <span className="text-sm font-normal text-slate-500">· {step.tag}</span>
              </summary>
              <div className="mt-4">
                <StepEditor step={step} statusOptions={STATUS_OPTIONS} />
              </div>
            </details>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function InfoCenterEditorPage() {
  return (
    <>
      <PageTitle
        subtitle={
          <>
            Değişiklikler hemen{" "}
            <Link href="/bilgi-merkezi" className="font-medium text-teal-800 underline-offset-2 hover:underline">
              Bilgi Merkezi
            </Link>
            &apos;nde görünür.
          </>
        }
      >
        Bilgi Merkezi içeriği
      </PageTitle>
      <Suspense fallback={<Loading />}>
        <Editor />
      </Suspense>
    </>
  );
}
