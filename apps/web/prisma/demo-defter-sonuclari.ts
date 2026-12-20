// Demo defterlerinin sabit yapay zekâ sonuçları (12. adım): komisyon demosundaki başvurular için etiketlerden kurulur
// ("demo verisi"; modele istek gitmez). Dosya sistemi kullanmaz: seed'in yanında çalışma anında da çağrılır.
export type LabelRow = { belge: string; kontrol: string; beklenen: string; sayfalar: string };

/**
 * test-data/defter/etiketler.csv'nin kopyası. Bu modül çalışma anında da kullanılır ("Demo başvurularını yeniden
 * kur"); yayında test-data klasörü yoktur. Etiketler değişirse buraya da yansıtılır (demo-defter-sonuclari.test.ts denetler).
 */
export const LOGBOOK_LABELS: LabelRow[] = [
  ...["sayfa_sayisi", "imza", "kase", "video_linki", "karekod", "link_eslesmesi", "kopya_sayfa"].map((kontrol) => ({ belge: "defter_01.pdf", kontrol, beklenen: "dogru", sayfalar: "" })),
  { belge: "defter_02.pdf", kontrol: "sayfa_sayisi", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_02.pdf", kontrol: "imza", beklenen: "yanlis", sayfalar: "6 13" },
  { belge: "defter_02.pdf", kontrol: "kase", beklenen: "yanlis", sayfalar: "18" },
  { belge: "defter_02.pdf", kontrol: "video_linki", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_02.pdf", kontrol: "karekod", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_02.pdf", kontrol: "link_eslesmesi", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_02.pdf", kontrol: "kopya_sayfa", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "sayfa_sayisi", beklenen: "yanlis", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "imza", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "kase", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "video_linki", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "karekod", beklenen: "yanlis", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "link_eslesmesi", beklenen: "dogru", sayfalar: "" },
  { belge: "defter_03.pdf", kontrol: "kopya_sayfa", beklenen: "yanlis", sayfalar: "9 10" },
];

const TITLES: Record<string, string> = {
  sayfa_sayisi: "Günlük sayfa sayısı",
  imza: "Her günlük sayfada imza",
  kase: "Her günlük sayfada kaşe",
  video_linki: "Son sayfada video linki",
  karekod: "Son sayfada karekod",
  link_eslesmesi: "Defterdeki link girilen linkle aynı",
  kopya_sayfa: "Birbirinin kopyası sayfa",
};

const DAY_SUMMARIES = [
  "Geliştirme ortamı kuruldu, ekip ve kodlama kuralları tanındı.", "Git dal ve birleştirme isteği akışı öğrenildi.",
  "PostgreSQL tablo ilişkileri ve eksik indeksler incelendi.", "Django REST sipariş servisi Postman ile denendi.",
  "Sipariş durumu için PATCH uç noktası yazıldı.", "Uç nokta için pytest birim testleri hazırlandı.",
  "Kod incelemesindeki yorumlar düzeltildi.", "React ile sipariş tablosu bileşeni yazıldı.",
  "React Query ile önbellekleme öğrenildi.", "Sipariş formuna istemci doğrulaması eklendi.",
  "docker compose yapılandırması düzenlendi.", "GitHub Actions test iş akışı düzeltildi.",
  "Yavaş sorgu bileşik indeksle hızlandırıldı.", "Yapılandırılmış günlük kaydı eklendi.",
  "JWT token yenileme hatası düzeltildi.", "Aylık satış raporu Excel çıktısı yazıldı.",
  "Klavye ve ekran okuyucu erişilebilirliği düzeltildi.", "Müşteri hata kaydı yeniden üretilip düzeltildi.",
  "OpenAPI açıklamaları ve kurulum belgesi güncellendi.", "Staj çalışmaları ekibe sunuldu.",
];

const SUMMARY =
  "Öğrenci staj süresince Kurgu Yazılım A.Ş.'de web geliştirme alanında çalışmıştır. Git, Docker ve PostgreSQL ile geliştirme ortamı kurmuş; " +
  "Django REST Framework ve React ile API uç noktaları ve arayüz bileşenleri geliştirmiştir. Birim testleri, CI, performans iyileştirme, " +
  "kimlik doğrulama ve hata ayıklama konularında pratik yapmıştır. (Demo verisi: sabit sonuç.)";
const TECHNOLOGIES = ["Git", "Docker", "PostgreSQL", "Django REST Framework", "React", "React Query", "pytest", "GitHub Actions", "JWT", "OpenAPI"];

function workdays(count: number): string[] {
  const days: string[] = [];
  for (const d = new Date(Date.UTC(2026, 7, 3)); days.length < count; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) days.push(`${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`);
  }
  return days;
}

const pagesOf = (text: string) => (text ? text.split(" ").map(Number) : []);

function reasonFor(row: LabelRow, dailyCount: number): string {
  const pages = pagesOf(row.sayfalar).join(", ");
  const ok = row.beklenen === "dogru";
  switch (row.kontrol) {
    case "sayfa_sayisi": return ok ? `${dailyCount} günlük sayfa var; iş günü sayısı 20.` : `${dailyCount} günlük sayfa var, en az 20 olmalı (her iş günü için en az bir sayfa).`;
    case "imza": return ok ? "Bütün günlük sayfalarda imza var." : `İmzası olmayan sayfalar: ${pages}.`;
    case "kase": return ok ? "Bütün günlük sayfalarda kaşe var." : `Kaşesi olmayan sayfalar: ${pages}.`;
    case "video_linki": return "Son sayfadaki link: https://youtu.be/sahte-staj-vlogu-01.";
    case "karekod": return ok ? "Son sayfada bir karekod var." : "Son sayfada karekod görülmedi.";
    case "link_eslesmesi": return "Defterdeki link girilen video linkiyle aynı.";
    case "kopya_sayfa": return ok ? "Birbirinin kopyası olan günlük sayfa yok." : `Birebir aynı görünen sayfalar: ${pages.replace(", ", " ve ")}.`;
    default: return "";
  }
}

/** Etiketlerden kurulan sabit defter sonucu (servis cevabıyla aynı biçim). */
export function demoLogbookCheck(name: string) {
  const labels = LOGBOOK_LABELS.filter((r) => r.belge === name);
  const dailyCount = labels.find((r) => r.kontrol === "sayfa_sayisi")?.beklenen === "dogru" ? 20 : 19;
  const noSignature = pagesOf(labels.find((r) => r.kontrol === "imza")?.sayfalar ?? "");
  const noStamp = pagesOf(labels.find((r) => r.kontrol === "kase")?.sayfalar ?? "");
  const qr = labels.find((r) => r.kontrol === "karekod")?.beklenen === "dogru";
  const dates = workdays(dailyCount);
  const pages = [
    { sayfa: 1, tur: "kapak", tarih: null, imza: null, kase: null, gozlem: null },
    ...dates.map((tarih, i) => ({
      sayfa: i + 2, tur: "gunluk", tarih, imza: !noSignature.includes(i + 2), kase: !noStamp.includes(i + 2), gozlem: "Demo verisi.",
    })),
    { sayfa: dailyCount + 2, tur: "son_sayfa", tarih: null, imza: null, kase: null, gozlem: null },
  ];
  return {
    provider: "demo",
    model: "sabit-sonuc",
    promptVersions: {},
    pageCount: pages.length,
    summary: { genel: SUMMARY, teknolojiler: TECHNOLOGIES, gunler: dates.map((tarih, i) => ({ sayfa: i + 2, tarih, ozet: DAY_SUMMARIES[i] })) },
    pages,
    lastPage: { video_linki: "https://youtu.be/sahte-staj-vlogu-01", karekod: qr },
    checks: labels.map((r) => ({ kod: r.kontrol, baslik: TITLES[r.kontrol] ?? r.kontrol, sonuc: r.beklenen, gerekce: reasonFor(r, dailyCount), sayfalar: pagesOf(r.sayfalar) })),
  };
}

