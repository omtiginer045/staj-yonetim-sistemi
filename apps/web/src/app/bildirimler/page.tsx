// Site içi bildirimler (GR-70) ve bildirim tercihleri (GR-72). Bütün roller kullanır. Sayfa açılınca
// gösterilen okunmamış bildirimler okundu sayılır (yanıt sonrasında); o açılışta vurgulu kalırlar.
import Link from "next/link";
import { after } from "next/server";
import { Suspense } from "react";
import { bildirimTercihleriniKaydet } from "@/app/eylemler/bildirim";
import { ActionForm, SubmitButton } from "@/components/form";
import { Card, Loading, Notice, PageTitle } from "@/components/ui";
import { prisma } from "@/lib/db";
import { SKIP_REASONS } from "@/lib/bildirim/kanallar";
import { notificationMail } from "@/lib/eposta";
import { appUrl } from "@/lib/ortam";
import { formatDateTime } from "@/lib/tarih";
import { botConfig } from "@/lib/telegram";
import { requireUser } from "@/lib/yetki";
import { MarkAllRead } from "./formlar";

const CHANNEL_NAMES = { EMAIL: "E-posta", TELEGRAM: "Telegram" } as const;
const STATUS_TEXT = { SENT: "gönderildi", FAILED: "gönderilemedi", SKIPPED: "gönderilmedi" } as const;
const STATUS_STYLE = {
  SENT: "bg-ok-50 text-ok-900",
  FAILED: "bg-fix-50 text-fix-900",
  SKIPPED: "bg-ink-100 text-ink-700",
} as const;

async function Notifications() {
  const user = await requireUser();
  const [me, notifications] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { emailNotifications: true, telegramChatId: true, telegramNotifications: true },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { deliveries: { orderBy: { channel: "asc" } } },
    }),
  ]);
  const unread = notifications.filter((n) => !n.readAt).map((n) => n.id);
  if (unread.length) {
    after(() => prisma.notification.updateMany({ where: { id: { in: unread }, userId: user.id }, data: { readAt: new Date() } }));
  }
  const bot = user.role === "STUDENT" ? botConfig() : null;

  return (
    <div className="space-y-6">
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-600">
            {notifications.length ? `Son ${notifications.length} bildirim · ${unread.length} yeni` : "Henüz bildirimin yok."}
          </p>
          {unread.length > 0 && <MarkAllRead />}
        </div>
        <ul className="divide-y divide-ink-100">
          {notifications.map((n) => {
            const isNew = !n.readAt;
            const demoMail = user.unitIsDemo && n.deliveries.some((d) => d.channel === "EMAIL" && d.detail === SKIP_REASONS.demoEmail);
            return (
              <li key={n.id} className={`py-4 ${isNew ? "-mx-3 rounded-lg bg-brand-50/60 px-3" : ""}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-ink-900">
                    {isNew && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand-700" aria-label="yeni" />}
                    {n.title}
                  </p>
                  <time dateTime={n.createdAt.toISOString()} className="text-xs text-ink-500">
                    {formatDateTime(n.createdAt)}
                  </time>
                </div>
                <p className="mt-1 whitespace-pre-line text-sm text-ink-700">{n.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {n.link && (
                    <Link href={n.link} className="font-semibold text-brand-800 underline-offset-2 hover:underline">
                      Aç
                    </Link>
                  )}
                  {n.deliveries.map((d) => (
                    <span key={d.channel} className={`rounded px-2 py-0.5 ${STATUS_STYLE[d.status]}`} title={d.detail ?? undefined}>
                      {CHANNEL_NAMES[d.channel]}: {STATUS_TEXT[d.status]}
                      {d.detail ? ` (${d.detail})` : ""}
                    </span>
                  ))}
                </div>
                {demoMail && (
                  <details className="mt-2 text-xs text-ink-600">
                    <summary className="cursor-pointer">Gönderilecek e-postayı göster</summary>
                    <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-ink-200 bg-white p-3 font-sans">
                      {(() => {
                        const mail = notificationMail(user.email, user.name, n, appUrl());
                        return `Kime: ${mail.to}\nKonu: ${mail.subject}\n\n${mail.text}`;
                      })()}
                    </pre>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Bildirim tercihleri">
        <p className="mb-4 text-sm text-ink-600">Site içi bildirimler her zaman açıktır.</p>
        {user.unitIsDemo && (
          <div className="mb-4">
            <Notice tone="info">Demo ortamında e-posta gönderilmez; gönderilecek e-postayı her bildirimin altında görebilirsin.</Notice>
          </div>
        )}
        <ActionForm action={bildirimTercihleriniKaydet}>
          <label className="flex items-start gap-3 text-sm text-ink-800">
            <input type="checkbox" name="email" defaultChecked={me.emailNotifications} className="mt-0.5 size-5 shrink-0 accent-brand-700" />
            <span>
              E-posta bildirimleri <span className="text-ink-500">({user.email})</span>
            </span>
          </label>
          {user.role === "STUDENT" && (
            <label className="flex items-start gap-3 text-sm text-ink-800">
              <input
                type="checkbox"
                name="telegram"
                defaultChecked={me.telegramNotifications}
                disabled={!me.telegramChatId}
                className="mt-0.5 size-5 shrink-0 accent-brand-700 disabled:opacity-50"
              />
              <span>
                Telegram bildirimleri{" "}
                <span className="text-ink-500">
                  {me.telegramChatId ? "(bağlı)" : bot ? "(önce profilinden Telegram'ı bağla)" : "(bu ortamda Telegram botu ayarlanmamış)"}
                </span>{" "}
                <Link href="/ogrenci/profil" className="text-brand-800 underline-offset-2 hover:underline">
                  Profil
                </Link>
              </span>
            </label>
          )}
          <SubmitButton>Kaydet</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <>
      <PageTitle subtitle="Sana gelen bütün bildirimler. E-posta ve Telegram tercihlerin sayfanın altında.">Bildirimler</PageTitle>
      <Suspense fallback={<Loading />}>
        <Notifications />
      </Suspense>
    </>
  );
}
