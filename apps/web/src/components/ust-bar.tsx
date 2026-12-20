// Üst çubuk. Kullanıcı alanı oturumu okuduğu için Suspense içinde (Cache Components).
import Link from "next/link";
import { Suspense } from "react";
import { cikisYap } from "@/app/eylemler/giris";
import { scheduleProcessing } from "@/lib/bildirim/olay";
import { prisma } from "@/lib/db";
import { getCurrentUser, HOME_BY_ROLE } from "@/lib/yetki";
import { ROLE_NAMES } from "./ui";

const NAV: Record<string, { href: string; label: string }[]> = {
  STUDENT: [
    { href: "/ogrenci", label: "Başvurum" },
    { href: "/ogrenci/sorularim", label: "Sorularım" },
    { href: "/ogrenci/profil", label: "Profil" },
  ],
  COMMISSION: [
    { href: "/komisyon", label: "Panel" },
    { href: "/komisyon/basvurular", label: "Başvurular" },
    { href: "/komisyon/arsiv", label: "Arşiv" },
    { href: "/komisyon/chatbot", label: "Chatbot" },
    { href: "/komisyon/kullanicilar", label: "Kullanıcılar" },
    { href: "/komisyon/bilgi-merkezi", label: "İçerik" },
    { href: "/komisyon/ayarlar", label: "Ayarlar" },
  ],
  ADVISOR: [{ href: "/danisman", label: "Öğrencilerim" }],
};

function InfoLink() {
  return (
    <Link href="/bilgi-merkezi" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
      Bilgi Merkezi
    </Link>
  );
}

/** Bildirimler bağlantısı ve okunmamış sayısı (GR-70). */
async function NotificationsLink({ userId }: { userId: string }) {
  // Yarıda kalmış olaylar (after() kesildi) giriş yapmış birinin bir sonraki sayfa açılışında toplanır.
  scheduleProcessing();
  const unread = await prisma.notification.count({ where: { userId, readAt: null } });
  return (
    <Link
      href="/bildirimler"
      aria-label={unread ? `Bildirimler, ${unread} yeni` : "Bildirimler"}
      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
    >
      Bildirimler
      {unread > 0 && (
        <span className="min-w-5 rounded-full bg-teal-700 px-1.5 text-center text-xs font-semibold leading-5 text-white">{unread > 99 ? "99+" : unread}</span>
      )}
    </Link>
  );
}

async function UserArea() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <InfoLink />
        <Link href="/giris" className="rounded-lg px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">
          Giriş yap
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <nav aria-label="Ana menü" className="flex flex-wrap gap-1">
        <InfoLink />
        {NAV[user.role].map((item) => (
          <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
            {item.label}
          </Link>
        ))}
        <NotificationsLink userId={user.id} />
      </nav>
      <div className="flex items-center gap-3 text-sm">
        <Link href={HOME_BY_ROLE[user.role]} className="text-slate-700">
          <span className="font-medium">{user.name}</span>{" "}
          <span className="text-slate-500">· {ROLE_NAMES[user.role]}</span>
        </Link>
        <form action={cikisYap}>
          <button type="submit" className="min-h-9 rounded-lg border border-slate-300 px-3 text-sm text-slate-700 hover:bg-slate-50">
            Çıkış
          </button>
        </form>
      </div>
    </div>
  );
}

async function DemoBanner() {
  const user = await getCurrentUser();
  if (!user?.unitIsDemo) return null;
  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      Demo ortamı: buradaki bütün kişiler, firmalar ve belgeler sahtedir.
    </div>
  );
}

export function TopBar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <Suspense fallback={null}>
        <DemoBanner />
      </Suspense>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-bold text-slate-900">
          Staj Yönetim Sistemi
        </Link>
        <Suspense fallback={<span className="text-sm text-slate-400">…</span>}>
          <UserArea />
        </Suspense>
      </div>
    </header>
  );
}
