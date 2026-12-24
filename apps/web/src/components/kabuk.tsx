// Sayfa iskeletleri. AppShell: giriş yapılan bölümler (geniş ekranda yan menü, telefonda alt menü).
// PublicShell: giriş ve kayıt gibi açık sayfalar. Oturumu okuyan parçalar Suspense içinde (Cache Components).
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cikisYap } from "@/app/eylemler/giris";
import { scheduleProcessing } from "@/lib/bildirim/olay";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/yetki";
import type { Role } from "@/generated/prisma/enums";
import { BottomNav, SideNav, type NavItem } from "./menu";
import { ROLE_NAMES } from "./ui";

const INFO: NavItem = { href: "/bilgi-merkezi", label: "Bilgi Merkezi", short: "Bilgi" };
const NOTIFICATIONS: NavItem = { href: "/bildirimler", label: "Bildirimler", short: "Bildirim" };

const NAV: Record<Role, NavItem[]> = {
  STUDENT: [
    { href: "/ogrenci/basvuru", label: "Başvurum" },
    INFO,
    NOTIFICATIONS,
    { href: "/ogrenci/sorularim", label: "Sorularım" },
    { href: "/ogrenci/profil", label: "Profil" },
  ],
  COMMISSION: [
    { href: "/komisyon", label: "Panel" },
    { href: "/komisyon/basvurular", label: "Başvurular" },
    NOTIFICATIONS,
    { href: "/komisyon/arsiv", label: "Arşiv" },
    { href: "/komisyon/chatbot", label: "Chatbot" },
    { href: "/komisyon/takvim", label: "Takvim" },
    { href: "/komisyon/sablonlar", label: "Şablonlar" },
    { href: "/komisyon/maddeler", label: "Kontrol maddeleri" },
    { href: "/komisyon/kullanicilar", label: "Kullanıcılar" },
    { href: "/komisyon/bilgi-merkezi", label: "İçerik" },
    { href: "/komisyon/ayarlar", label: "Ayarlar" },
    INFO,
  ],
  ADVISOR: [{ href: "/danisman", label: "Öğrencilerim" }, INFO, NOTIFICATIONS],
};
const GUEST: NavItem[] = [{ href: "/", label: "Ana sayfa" }, INFO, { href: "/giris", label: "Giriş yap" }];

function Logo() {
  return (
    <Link href="/" className="text-lg leading-tight font-bold tracking-tight text-white [font-stretch:118%] focus-visible:outline-white">
      Staj Yönetim Sistemi
    </Link>
  );
}

/** Okunmamış bildirim sayısı (GR-70). */
async function UnreadBadge() {
  const user = await getCurrentUser();
  if (!user) return null;
  // Yarıda kalmış olaylar (after() kesildi) giriş yapmış birinin bir sonraki sayfa açılışında toplanır.
  scheduleProcessing();
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });
  if (!unread) return null;
  return (
    <span className="min-w-6 rounded-md bg-wait-200 px-1.5 text-center text-sm font-bold text-wait-900">
      {unread > 99 ? "99+" : unread}
      <span className="sr-only"> yeni</span>
    </span>
  );
}

async function UserFooter() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate font-medium text-white">{user.name}</p>
        <p className="text-sm text-navy-text">{ROLE_NAMES[user.role]}</p>
      </div>
      <form action={cikisYap}>
        <button type="submit" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-navy-text hover:bg-white/10 hover:text-white focus-visible:outline-white">
          Çıkış
        </button>
      </form>
    </div>
  );
}

function Navs({ items, signedIn, place }: { items: NavItem[]; signedIn: boolean; place: "side" | "bottom" }) {
  const badges = signedIn ? { "/bildirimler": <Suspense fallback={null}><UnreadBadge /></Suspense> } : undefined;
  if (place === "side") return <SideNav items={items} badges={badges} />;
  return <BottomNav items={items} badges={badges} footer={signedIn ? <Suspense fallback={null}><UserFooter /></Suspense> : undefined} />;
}

/** Bölümün rolü belli değilse (Bilgi Merkezi, Bildirimler) menü oturumdan bulunur. */
async function NavsForViewer({ place }: { place: "side" | "bottom" }) {
  const user = await getCurrentUser();
  return <Navs items={user ? NAV[user.role] : GUEST} signedIn={user !== null} place={place} />;
}

function Menu({ role, place }: { role?: Role; place: "side" | "bottom" }) {
  if (role) return <Navs items={NAV[role]} signedIn place={place} />;
  const empty = place === "bottom" ? <div data-bottom-nav className="fixed inset-x-0 bottom-0 h-15 bg-navy lg:hidden" /> : null;
  return (
    <Suspense fallback={empty}>
      <NavsForViewer place={place} />
    </Suspense>
  );
}

async function DemoBanner() {
  const user = await getCurrentUser();
  if (!user?.unitIsDemo) return null;
  return <p className="bg-wait-200 px-4 py-2 text-center text-sm font-medium text-wait-950">Demo ortamı: buradaki bütün kişiler, firmalar ve belgeler sahtedir.</p>;
}

export function AppShell({ role, children }: { role?: Role; children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto bg-navy px-4 py-6 lg:flex">
        <div className="px-3">
          <Logo />
        </div>
        <Menu role={role} place="side" />
        <div className="mt-auto border-t border-navy-line px-3 pt-4">
          <Suspense fallback={<div className="h-11" />}>
            <UserFooter />
          </Suspense>
        </div>
      </aside>
      <header className="flex min-h-14 items-center bg-navy px-4 lg:hidden">
        <Logo />
      </header>
      <div className="min-w-0">
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>
        <main className="mx-auto max-w-6xl px-4 pt-6 pb-36 has-[[data-wide]]:max-w-[104rem] sm:px-6 lg:px-10 lg:pt-9 lg:pb-24">{children}</main>
      </div>
      <Menu role={role} place="bottom" />
    </div>
  );
}

export function PublicHeader() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
      <Logo />
      <nav aria-label="Ana menü" className="flex items-center gap-2 font-semibold sm:gap-5">
        <Link href="/bilgi-merkezi" className="hidden min-h-11 items-center px-2 text-white hover:underline focus-visible:outline-white sm:inline-flex">
          Bilgi Merkezi
        </Link>
        <Link href="/panel" className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 text-navy hover:bg-ink-100 focus-visible:outline-white">
          Giriş yap
        </Link>
      </nav>
    </div>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bg-navy">
        <PublicHeader />
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12">{children}</main>
    </>
  );
}
