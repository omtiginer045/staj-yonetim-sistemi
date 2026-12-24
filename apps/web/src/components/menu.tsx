"use client";
// Menü bağlantıları: bulunulan sayfa işaretlenir. usePathname adres parametreli sayfalarda istek anında
// belli olur; bu yüzden işaretsiz hâli yedek olan bir Suspense içindedir (Cache Components).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

export type NavItem = { href: string; label: string; short?: string };

const PRIMARY = 3; // telefonda alt çubukta duran bağlantı sayısı; kalanı "Menü"de

/** En uzun eşleşen adres: /komisyon/basvurular/1 sayfasında yalnızca "Başvurular" işaretlenir. */
export function activeHref(items: NavItem[], pathname: string): string | null {
  const hits = items.filter((i) => pathname === i.href || (i.href !== "/" && pathname.startsWith(`${i.href}/`)));
  return hits.sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
}

type Props = { items: NavItem[]; badges?: Record<string, ReactNode>; footer?: ReactNode };

function SideList({ items, badges, pathname }: Props & { pathname: string }) {
  const active = activeHref(items, pathname);
  return (
    <nav aria-label="Ana menü" className="space-y-0.5">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={active === i.href ? "page" : undefined}
          className="flex min-h-11 items-center justify-between rounded-lg px-3 font-medium text-navy-text focus-visible:outline-white not-aria-[current]:hover:bg-white/10 aria-[current]:bg-white aria-[current]:font-bold aria-[current]:text-navy"
        >
          {i.label}
          {badges?.[i.href]}
        </Link>
      ))}
    </nav>
  );
}

function BottomBar({ items, badges, footer, pathname }: Props & { pathname: string }) {
  const active = activeHref(items, pathname);
  const rest = items.slice(PRIMARY);
  const link =
    "flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-sm font-semibold text-navy-text focus-visible:outline-white aria-[current]:bg-white aria-[current]:text-navy";
  return (
    <nav aria-label="Ana menü" data-bottom-nav className="fixed inset-x-0 bottom-0 z-30 flex gap-1 bg-navy px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
      {items.slice(0, PRIMARY).map((i) => (
        <Link key={i.href} href={i.href} aria-current={active === i.href ? "page" : undefined} className={link}>
          {i.short ?? i.label}
          {badges?.[i.href]}
        </Link>
      ))}
      {/* key: başka sayfaya geçince açık menü kapanır. */}
      <details key={pathname} className="group flex flex-1">
        <summary aria-current={rest.some((i) => i.href === active) ? "true" : undefined} className={`${link} w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
          Menü
        </summary>
        <div className="absolute inset-x-0 bottom-full max-h-[70dvh] overflow-y-auto rounded-t-2xl bg-navy p-4 pb-2">
          <div className="space-y-0.5">
            {rest.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                aria-current={active === i.href ? "page" : undefined}
                className="flex min-h-12 items-center justify-between rounded-lg px-3 font-medium text-navy-text aria-[current]:bg-white aria-[current]:text-navy"
              >
                {i.label}
                {badges?.[i.href]}
              </Link>
            ))}
          </div>
          {footer && <div className="mt-3 border-t border-navy-line px-3 pt-3">{footer}</div>}
        </div>
      </details>
    </nav>
  );
}

function WithPath({ render }: { render: (pathname: string) => ReactNode }) {
  return render(usePathname());
}

export function SideNav(props: Props) {
  return (
    <Suspense fallback={<SideList {...props} pathname="" />}>
      <WithPath render={(p) => <SideList {...props} pathname={p} />} />
    </Suspense>
  );
}

export function BottomNav(props: Props) {
  return (
    <Suspense fallback={<BottomBar {...props} pathname="" />}>
      <WithPath render={(p) => <BottomBar {...props} pathname={p} />} />
    </Suspense>
  );
}
