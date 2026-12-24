import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { Chatbot } from "@/components/sohbet/sohbet";
import { ServiceWorkerRegistration } from "@/components/sw-kayit";
import { THEME_COLOR } from "@/lib/simge";
import "./globals.css";

// Tek yazı tipi: gövde normal, başlıklar geniş (wdth ekseni). Derlemede indirilir, siteden sunulur.
const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-mona", display: "swap" });

export const metadata: Metadata = {
  title: "Staj Yönetim Sistemi",
  description:
    "Balıkesir Üniversitesi Bilgisayar Mühendisliği staj başvurusu, evrak denetimi ve takibi",
  // GR-73: ana ekrana eklenince (iOS) uygulama adı ve durum çubuğu.
  appleWebApp: { title: "Staj", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: THEME_COLOR };

// Sayfa iskeleti (yan menü ya da üst çubuk) bölümlerin kendi layout'undadır: components/kabuk.tsx.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={mona.variable}>
      <body className="min-h-dvh bg-ground font-sans text-ink-900 antialiased">
        {children}
        <Chatbot />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
