# 14. adım: durum çizelgesi ve yayın — tasarım

Tarih: 21.12.2026 · Onay: kullanıcı, 21.12.2026 ("önerilerle onayla")

## Amaç ve neden

GEREKSINIMLER 4.8 "Bildirimler ve durum takibi"nde GR-70, GR-71, GR-72 yapıldı; GR-04 ("Şu an N. adımdasınız") Bilgi Merkezi'nde çalışıyor. Eksik olan GR-73 (PWA, iyi olur). Mevcut zaman çizelgesi (GR-71) yalnızca geçmişi gösteriyor: öğrenci sırada ne olduğunu ve yolun ne kadarının kaldığını görmüyor; komisyon bütün stajların hangi aşamada olduğunu tek bakışta görmüyor. Kabul kriteri 1 (bütün akış uygulama içinden) ve 7 (zaman çizelgesi) sunumda bu iki görünümle gösterilir. Adım, canlı sitenin uçtan uca kontrolüyle kapanır (bu kesin son yayın değil; Z eksikleri ve Ollama'dan sonra kısa bir kontrol daha yapılacak).

## Hedefler

1. **Öğrencinin durum çizelgesi:** bütün yol; tamamlanan aşamalar tarihli, şu anki aşama vurgulu ve "sıradaki iş" ipucuyla, gelecek aşamalar soluk ve hesaplanabiliyorsa tahmini tarihli.
2. **Komisyonun durum dağılımı:** `/komisyon`'da her aşamadaki staj sayısı, oransal çubuk ve süzülmüş listeye bağlantı.
3. **PWA (GR-73):** kurulabilir uygulama, simgeler, çevrimdışı sayfası.
4. **Yayın kontrolü:** README, rapor 14'te kontrol listesi, canlı demoda kabul kriteri 1'in bir kez yürütülmesi.

## Hedef dışı

- Web push (yeni bağımlılık `web-push` ve VAPID gerekir; Telegram bu işi görüyor).
- Defter teslim süresi sayacı (GR-47; kaynaklar çelişiyor).
- Şema değişikliği: bu adımda migration ve seed yok.
- GRADE_PENDING durumunun kullanılması (rapor 12: kullanılmaz).

## Anti-hedefler

- Service worker oturumlu sayfaları, API cevaplarını ya da belgeleri önbelleğe alırsa (KVKK; demo hesabı ortak) başarısızdır.
- Tahmini tarih kurallarda olmayan bir hesapla üretilirse (ör. defter teslim tarihi) başarısızdır.

## Yaklaşımlar

| Konu | Seçenekler | Seçilen |
|---|---|---|
| Çizelgenin kapsamı | (a) yalnızca öğrenci; (b) öğrenci + komisyon dağılımı | (b), kullanıcı kararı |
| PWA derinliği | (a) yalnızca manifest ve simgeler; (b) + statik önbellek ve çevrimdışı sayfası olan küçük service worker; (c) + web push | (b), kullanıcı kararı |
| Canlı uçtan uca deneme | (a) bu adımda bir kez (~6 Gemini isteği); (b) yalnızca sunum öncesi | (a), kullanıcı kararı |
| Simgeler | statik PNG dosyaları; `next/og` `ImageResponse` ile kodda | `ImageResponse` (bağımlılıksız; görüntü aracı yok) |

## Tasarım

### 1. Saf fonksiyon: `src/lib/durum-cizelgesi.ts`

Girdi: durum, yurt dışı mı, başlangıç ve bitiş (YYYY-MM-DD), `approvedAt`, `gradedAt`, durum geçmişi (`fromStatus`, `toStatus`, `createdAt`), bugün. Çıktı: aşama listesi.

```ts
type ChartStage = {
  key: InternshipStatus | "GRADED";
  name: string;               // STATUS_NAMES; "GRADED" → "Not girildi"
  state: "done" | "current" | "upcoming" | "fix";
  date: string | null;        // done: o duruma son giriş; upcoming: tahmini; current: girildiği tarih
  estimated: boolean;         // date tahmini mi
  note: string | null;        // current: sıradaki iş ipucu; fix: "Düzeltme bekleniyor"
};
```

Yol (sırayla): DRAFT, AI_CHECK, COMMISSION_REVIEW, SENT_TO_OFFICE, SGK_CHECK (yurt dışında yok), IN_INTERNSHIP, LOGBOOK_PENDING, LOGBOOK_REVIEW, RECORD_PENDING, APPROVED, TRANSFERRED, GRADED.

Kurallar:
- Şu anki durumun yoldaki sırası `i` ise `< i` olanlar `done`, `i` `current`, `> i` olanlar `upcoming`.
- **NEEDS_FIX** yolda yoktur: son geçişin kaynağı (AI_CHECK ya da COMMISSION_REVIEW; bilinmiyorsa AI_CHECK) `fix` olarak işaretlenir, sonraki aşamalar `upcoming`. Not: "Düzeltme bekleniyor".
- **Defter sayfa reddi:** durum LOGBOOK_PENDING ve son geçiş LOGBOOK_REVIEW → LOGBOOK_PENDING ise LOGBOOK_PENDING `current`, notu "Komisyon bazı sayfaları reddetti; defterin tamamını yeniden yükleyin."
- **TRANSFERRED / GRADE_PENDING:** `gradedAt` varsa her şey `done` (GRADED tarihi `gradedAt`); yoksa TRANSFERRED `current`, GRADED `upcoming`.
- **COMMISSION_REVIEW + `approvedAt`:** `current`, not "Komisyon onayladı (tarih); staj bürosuna gönderilmesi bekleniyor."
- `done` tarihleri: geçmişte o duruma son giriş. Geçmişte hiç yoksa (ör. atlanan aşama) tarih `null`.
- **Tahmini tarihler** (`upcoming` ve yalnızca bunlar): SGK_CHECK = başlangıç − `SGK_REMINDER_DAYS`; IN_INTERNSHIP = başlangıç; LOGBOOK_PENDING = bitiş + 1 gün (`takip.ts` kurallarıyla aynı). Diğerleri `null`.
- İpucu metinleri chatbot'un `STATUS_HINTS`'iyle aynıdır: metinler `src/lib/durumlar.ts`'e taşınır, iki yer de oradan okur.

Birim testleri (`durum-cizelgesi.test.ts`): taslak; yapay zekâ reddi; komisyon reddi; onaylı bekleyen; yurt dışında SGK yok; tahmini tarihler; defter sayfa reddi; aktarılmış ve not girilmiş; bilinmeyen kaynakla NEEDS_FIX.

### 2. Bileşen: `src/components/durum-cizelgesi.tsx`

Dikey liste (her genişlikte; mobilde aynı). Simge sütunu: `done` ✓ (teal), `current` dolu daire + "şu an" etiketi, `fix` kırmızı ünlem, `upcoming` boş gri daire. Sağda ad ve tarih ("tahmini" önekiyle), altında not. Erişilebilirlik: `<ol>`, durum metni görünmez yazıyla da verilir (`sr-only`: "tamamlandı", "şu an", "düzeltme bekleniyor", "sırada").

Kullanım:
- `/ogrenci/basvuru`: "Durum çizelgesi" bölümü; mevcut "Zaman çizelgesi" bölümünün adı "Geçmiş" olur ve altında kalır.
- `/komisyon/basvurular/[id]`: aynı bileşen, geçmişin üstünde (not metni öğrenciye göre yazılmıştır; komisyon için de anlaşılır).

### 3. Komisyon durum dağılımı

- `/komisyon`'a "Durum dağılımı" kartı: `internship.groupBy({ by: ["status"], where: { unitId, status: { not: "DRAFT" } } })` ve TRANSFERRED/GRADE_PENDING içinde `gradedAt` dolu olanların sayısı.
- Satırlar (yol sırası): Yapay zekâ kontrolü, Düzeltme bekleniyor, Komisyon onayı (alt metin: "N onaylı"), Staj bürosuna gönderildi, SGK kontrolü, Stajda, Defter ve video bekleniyor, Defter incelemede, Sicil fişi bekleniyor, Staj onaylandı, Danışmana aktarıldı (alt metin: "N not girildi"). Sıfır sayılı satırlar da görünür.
- Çubuk genişliği en büyük sayıya göre oransal (CSS genişliği, grafik kütüphanesi yok). Satırın tamamı bağlantı.
- Satırları kuran saf fonksiyon `statusDistribution(counts, gradedCount, approvedCount)` `src/lib/komisyon.ts`'te, testli.
- `REVIEW_FILTERS`'a eksik süzgeçler: `buro` (SENT_TO_OFFICE), `sgk` (SGK_CHECK), `stajda` (IN_INTERNSHIP), `defter-bekleniyor` (LOGBOOK_PENDING), `denetimde` (AI_CHECK), `komisyonda` (COMMISSION_REVIEW, onaylı ve onaysız); `duzeltme` yalnızca NEEDS_FIX olur, mevcut "Düzeltmede / denetimde" sayacı `duzeltme` ve `denetimde`'yi birlikte saymaya devam eder ve `duzeltme`'ye bağlanır. Liste sayfasındaki süzgeç seçimi yeni anahtarları gösterir.

### 4. PWA (GR-73)

- `src/app/manifest.ts`: `name` "Staj Yönetim Sistemi", `short_name` "Staj", `lang` "tr", `start_url` "/panel", `scope` "/", `display` "standalone", `background_color` "#f8fafc", `theme_color` "#0f766e", simgeler 192 ve 512 (`purpose: "any"` ve 512 için `"maskable"`).
- Simgeler `next/og` `ImageResponse` ile: `src/app/icon.tsx` (32), `src/app/apple-icon.tsx` (180), manifest için `src/app/simge/[boyut]/route.ts` (192, 512; başka boyut 404). Görsel: teal zemin üzerinde beyaz "S" ve küçük onay işareti; maskable için kenar boşluğu.
- `layout.tsx`: `viewport.themeColor`, `appleWebApp` (başlık "Staj", `statusBarStyle: "default"`).
- `public/sw.js` (elle, bağımlılıksız):
  - `install`: `/cevrimdisi` sayfasını önbelleğe alır; `activate`: eski sürüm önbelleklerini siler.
  - `fetch`: yalnızca GET. `/_next/static/` ve simgeler: önce önbellek (dosya adları içerik özetli). Sayfa gezintileri (`request.mode === "navigate"`): her zaman ağ; ağ hatasında `/cevrimdisi`. Bunların dışındaki her istek (API, sunucu eylemleri, belgeler, RSC) dokunulmadan ağa gider, önbelleğe yazılmaz.
- `src/app/cevrimdisi/page.tsx`: statik, oturum okumaz: "Çevrimdışısınız; bağlantı gelince sayfayı yenileyin."
- Kayıt: küçük bir istemci bileşeni (`src/components/sw-kayit.tsx`) layout'ta `navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })`; yalnızca üretimde (geliştirmede HMR'yi bozmasın).
- `next.config`: `/sw.js` için `Cache-Control: no-cache` ve `Content-Type` başlıkları (Next PWA rehberindeki gibi).

### 5. Yayın kontrolü ve belgeler

- README: canlı adresler (web, denetim servisi), demo girişi, yerel kurulum özeti, rapor dizini.
- Rapor 14: yapılanlar, doğrulama ve **yayın kontrol listesi** (Vercel ortam değişkenleri; cron kaydı; Render sürümü ve `/health`; Neon'da son migration; Telegram yayın botunun webhook'u kurulu değilse `npm run telegram:webhook`; Neon'daki komisyon hesabının şifresinin belirlenmesi). Kullanıcının yapacağı adımlar, gizli değer gösterilmeden ve `Read-Host` satırlarında tırnak içinin yalnızca soru olduğu belirtilerek yazılır.
- CLAUDE.md: geliştirme sırasında 14 ✅, klasör yapısına yeni dosyalar, "Bildirimler" ya da "Arayüz"e PWA ve durum çizelgesi notu.
- Canlı deneme (merge ve yayından sonra, tarayıcı panelinden, demo düğmeleriyle; şifre girilmez): demo öğrenci örnek seçip gönderir → denetim → demo komisyon onaylar, büroya gönderir → (tarih geçişleri cronla zamana bağlı olduğu için) defter ve aktarım akışı demo başvurularıyla gösterilir → chatbot'a bir soru. PWA kurulabilirliği (manifest, service worker) Chrome'da denetlenir. Gemini'ye giden istekler sayılıp raporlanır.

## Kurucuya kalanlar (benim kararlarım)

- Simgenin görseli ve renk tonları (projenin teal'i).
- Çevrimdışı önbelleğin adı ve sürümü (`staj-v1`).
- Komisyon dağılım kartının ana sayfadaki yeri (sayaçların altında).
- Doğrulamada yerel denetim sırasında Gemini yerine sabit cevap veren sahte servis kullanılır (rapor 10–11'deki gibi); gerçek istekler yalnızca canlı denemede.
