"use client";
// Service worker kaydı (GR-73). Yalnızca üretim derlemesinde. Geliştirmede kayıtlı bir service worker (aynı adreste
// daha önce `next start` denendiyse) kaldırılır: önbellekteki eski dosyalar sıcak yeniden yüklemeyi bozmasın.
import { useEffect } from "react";

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) void registration.unregister();
      });
      void caches.keys().then((keys) => keys.filter((key) => key.startsWith("staj-")).forEach((key) => void caches.delete(key)));
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Kayıt başarısızsa site PWA özellikleri olmadan çalışmaya devam eder.
    });
  }, []);
  return null;
}
