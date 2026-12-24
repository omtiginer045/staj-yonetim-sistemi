// Çevrimdışı sayfası (GR-73): service worker ağ yokken sayfa gezintilerinde bunu gösterir. Oturum ve veritabanı
// okumaz; derlemede statik üretilir ve önbelleğe alınan tek sayfadır.
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Çevrimdışı · Staj Yönetim Sistemi" };

export default function OfflinePage() {
  return (
    <>
      <PageTitle subtitle="İnternet bağlantın yok gibi görünüyor.">Çevrimdışısın</PageTitle>
      <p className="text-ink-700">Bağlantın gelince sayfayı yenile. Başvurun ve belgelerin güvenlik için cihazında saklanmaz.</p>
    </>
  );
}
