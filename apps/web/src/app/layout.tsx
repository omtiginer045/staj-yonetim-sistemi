import type { Metadata, Viewport } from "next";
import { Chatbot } from "@/components/sohbet/sohbet";
import { ServiceWorkerRegistration } from "@/components/sw-kayit";
import { TopBar } from "@/components/ust-bar";
import { THEME_COLOR } from "@/lib/simge";
import "./globals.css";

export const metadata: Metadata = {
  title: "Staj Yönetim Sistemi",
  description:
    "Balıkesir Üniversitesi Bilgisayar Mühendisliği staj başvurusu, evrak denetimi ve takibi",
  // GR-73: ana ekrana eklenince (iOS) uygulama adı ve durum çubuğu.
  appleWebApp: { title: "Staj", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: THEME_COLOR };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body className="min-h-dvh bg-slate-50 text-slate-900 antialiased">
        <TopBar />
        <main className="mx-auto max-w-5xl px-4 pt-8 pb-24">{children}</main>
        <Chatbot />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
