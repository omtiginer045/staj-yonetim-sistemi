import type { Metadata } from "next";
import { TopBar } from "@/components/ust-bar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Staj Yönetim Sistemi",
  description:
    "Balıkesir Üniversitesi Bilgisayar Mühendisliği staj başvurusu, evrak denetimi ve takibi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body className="min-h-dvh bg-slate-50 text-slate-900 antialiased">
        <TopBar />
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
