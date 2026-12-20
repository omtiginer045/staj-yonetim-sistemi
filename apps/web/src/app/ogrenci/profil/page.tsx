import Link from "next/link";
import { Suspense } from "react";
import { danismanSec } from "@/app/eylemler/ogrenci";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Loading, Notice, PageTitle, Select } from "@/components/ui";
import { botConfig } from "@/lib/telegram";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/yetki";
import { TelegramLink, TelegramUnlink } from "./telegram";

async function Profile() {
  const user = await requireUser(["STUDENT"]);
  const bot = botConfig();
  const [me, advisors] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { email: true, studentNumber: true, advisorId: true, telegramChatId: true, telegramNotifications: true } }),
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
      <Card title="Telegram bildirimleri">
        {me.telegramChatId ? (
          <div className="space-y-3">
            <p className="text-slate-700">
              Telegram hesabınız bağlı.{" "}
              {me.telegramNotifications ? "Bildirimler Telegram'a da gönderiliyor." : "Telegram bildirimleri kapalı; "}
              {!me.telegramNotifications && (
                <Link href="/bildirimler" className="text-teal-800 underline-offset-2 hover:underline">
                  bildirim tercihlerinden açabilirsiniz.
                </Link>
              )}
            </p>
            <TelegramUnlink />
          </div>
        ) : bot ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-700">
              Bildirimleri Telegram&apos;dan da almak için hesabınızı @{bot.username} botuna bağlayın. Bağlantı 15 dakika geçerlidir;
              bot&apos;ta /stop yazarak istediğiniz zaman kapatabilirsiniz.
            </p>
            {user.unitIsDemo && (
              <Notice tone="warning">
                Demo hesabı herkesin ortak hesabıdır: bağlarsanız başka ziyaretçilerin demo işlemlerinin bildirimleri de size gelir (hepsi sahte veri).
                &quot;Başvurumu sıfırla&quot; bağlantıyı kaldırır.
              </Notice>
            )}
            <TelegramLink />
          </div>
        ) : (
          <p className="text-sm text-slate-600">Telegram botu bu ortamda ayarlanmamış.</p>
        )}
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
