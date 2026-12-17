import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Staj Yönetim Sistemi",
  description:
    "Balıkesir Üniversitesi Bilgisayar Mühendisliği staj başvurusu, evrak denetimi ve takibi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
