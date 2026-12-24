// Service worker (GR-73, PWA). Bilerek küçük: yalnızca derlemenin değişmez dosyalarını ve simgeleri önbelleğe alır,
// ağ yokken sayfa gezintisinde /cevrimdisi sayfasını gösterir. Oturumlu sayfalar, API'ler, sunucu eylemleri, RSC
// istekleri ve belgeler HİÇBİR ZAMAN önbelleğe alınmaz (KVKK; demo hesabını birden çok kişi kullanıyor).
const CACHE = "staj-v2";
const OFFLINE_URL = "/cevrimdisi";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Çerezsiz istenir: önbelleğe giren sayfada oturumun hiçbir izi (ör. üst çubuktaki ad) bulunmaz.
      const response = await fetch(new Request(OFFLINE_URL, { credentials: "omit", cache: "reload" }));
      if (response.ok) await cache.put(OFFLINE_URL, response);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/simge/");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Derlemenin dosyaları içerik özetli adlarla gelir, değişmez: önce önbellek.
  if (isStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  // Sayfa gezintisi: her zaman ağ; ağ yoksa çevrimdışı sayfası. Cevap önbelleğe yazılmaz.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cached = await caches.match(OFFLINE_URL);
          return cached ?? new Response("Çevrimdışısınız.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }
      })(),
    );
  }
  // Geri kalan her istek (API, sunucu eylemi, RSC, belge) dokunulmadan ağa gider.
});
