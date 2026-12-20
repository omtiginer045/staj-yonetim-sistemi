// Çevrimdışı sayfası (GR-73): service worker ağ yokken sayfa gezintilerinde bunu gösterir. Oturum ve veritabanı
// okumaz; derlemede statik üretilir ve önbelleğe alınan tek sayfadır.
import { PageTitle } from "@/components/ui";

export const metadata = { title: "Çevrimdışı · Staj Yönetim Sistemi" };

export default function OfflinePage() {
  return (
    <>
      <PageTitle subtitle="İnternet bağlantınız yok gibi görünüyor.">Çevrimdışısınız</PageTitle>
      <p className="text-slate-700">Bağlantınız gelince sayfayı yenileyin. Başvurunuz ve belgeleriniz güvenlik için cihazınızda saklanmaz.</p>
    </>
  );
}
