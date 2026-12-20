# Aşama 14: Durum çizelgesi, PWA ve yayın kontrolü

Tarih: 21.12.2026 · Geliştirme sırası adımı: 14 (CLAUDE.md, "Geliştirme sırası")

## Amaç

GEREKSINIMLER 4.8 "Bildirimler ve durum takibi"nde GR-70, GR-71 ve GR-72 10. adımda yapılmıştı; GR-04 ("Şu an N. adımdasınız") Bilgi Merkezi'nde çalışıyordu. Eksik olan GR-73'tü (PWA, iyi olur). Ayrıca mevcut zaman çizelgesi yalnızca geçmişi gösteriyordu: öğrenci sırada ne olduğunu görmüyor, komisyon da bütün stajların hangi aşamada olduğunu tek bakışta göremiyordu. Bu adım üç şeyi ekler: bütün yolu gösteren durum çizelgesi (kabul kriteri 1 ve 7'nin sunumu), komisyonun durum dağılımı ve PWA. Adım canlı sitenin kontrolüyle kapanır. Bu kontrol kesin son değildir: zorunlu eksiklerden (GR-80, GR-81, GR-82) ve Ollama'dan sonra kısa bir kontrol daha yapılacak.

Tasarım: `docs/superpowers/specs/2026-12-21-durum-cizelgesi-design.md`. Plan: `docs/superpowers/plans/2026-12-21-durum-cizelgesi.md`.

## Kararlar (kullanıcıyla, 21.12.2026: "önerilerle onayla")

| No | Konu | Karar |
|---|---|---|
| 1 | Kapsam | Öğrencinin durum çizelgesi ve komisyonun durum dağılımı. |
| 2 | PWA | Manifest, simgeler ve küçük bir service worker. Service worker yalnızca statik dosyaları ve çevrimdışı sayfasını önbelleğe alır. Web push yok: `web-push` bağımlılığı ve VAPID anahtarları gerekir, Telegram bu işi görüyor. |
| 3 | Canlı deneme | Merge ve yayından sonra canlı demoda bir kez yapılır (yaklaşık 6 Gemini isteği). |
| 4 | Telegram webhook'u | Kurulu olup olmadığı bilinmiyor; kontrol listesinde kullanıcının adımı olarak yer alır. |

Uygulamada verilen kararlar:

- **Çizelgenin yeri:** çizelge sayfanın en üstüne konmadı, formu aşağı itmesin diye. Mevcut zaman çizelgesinin yerinde "Durum çizelgesi" ve "Geçmiş" olarak durur; geniş ekranda ikisi yan yana görünür.
- **"Düzeltme bekleniyor" sayacı:** komisyon ana sayfasındaki eski "Düzeltmede / denetimde" sayacı artık yalnızca düzeltme bekleyenleri sayıyor. Böylece sayaç, bağlandığı listeyle aynı sayıyı gösteriyor. Yapay zekâ kontrolündekiler dağılımda ayrı satırda.
- **SGK uyarısının bağlantısı:** "SGK işaretlenmedi" uyarısı artık bütün büro sonrası başvurulara değil, yalnızca SGK kontrolündekilere gider.
- **Çevrimdışı sayfası çerezsiz önbelleğe alınır:** sayfanın üst çubuğu oturumu okuduğu için, önbellekteki kopyada kimsenin adı yer almaz.
- **Geliştirmede service worker silinir:** aynı adreste `next start` denendikten sonra `npm run dev` açılırsa, eski önbellek sıcak yeniden yüklemeyi bozmasın diye.
- **"Yapım aşamasında" rozeti:** 1. adımdan kalan bu rozet ana sayfadan kaldırıldı.

## Yapılanlar

### Durum çizelgesi

- **`src/lib/durum-cizelgesi.ts`** (`statusChart`; saf, 12 test). Yol: Taslak, Yapay zekâ kontrolü, Komisyon onayı, Staj bürosuna gönderildi, SGK kontrolü, Stajda, Defter ve video bekleniyor, Defter incelemede, Sicil fişi bekleniyor, Staj onaylandı, Danışmana aktarıldı, Not girildi.
  - Tamamlanan aşamalar, o duruma son girilen günle (Türkiye saati) gösterilir.
  - Şu anki aşamanın yanında bir "sıradaki iş" ipucu durur. İpuçları `STATUS_HINTS` olarak `durumlar.ts`'e taşındı; chatbot da oradan okuyor.
  - Onaylı ama gönderilmemiş başvuruda onay tarihi gösterilir. Defterde sayfa reddi varsa ret notu görünür.
  - Düzeltme bekleyen başvuruda, başvurunun döndüğü aşama (yapay zekâ ya da komisyon) kırmızıyla işaretlenir.
  - Yurt dışı stajda SGK aşaması gösterilmez.
  - GRADE_PENDING, TRANSFERRED gibi davranır. "Not girildi" aşaması `gradedAt` dolunca tamamlanır.
  - **Tahmini tarihler yalnızca kurallardan çıkar** (`takip.ts`): SGK başlangıçtan 3 gün önce, staj başlangıçta, defter bitişin ertesi günü. Defter teslim süresi kaynaklarda çeliştiği için gösterilmez (GR-47).
- **`src/components/durum-cizelgesi.tsx`**: dikey liste. Ekran okuyucu için her aşamanın durumu da yazılır ("tamamlandı", "şu an", "düzeltme bekleniyor", "sırada"); şu anki aşama `aria-current="step"` taşır.
- **Kullanıldığı yerler:** `/ogrenci/basvuru` ve `/komisyon/basvurular/[id]`.

### Komisyonun durum dağılımı

- **`statusDistribution`** (`src/lib/komisyon.ts`, testli): 11 satır, yol sırasıyla, taslaklar hariç.
  - Komisyon onayı satırının altında "N onaylı", danışmana aktarıldı satırının altında "N not girildi" yazar.
  - Her satırın çubuğu en büyük sayıya göre oranlanır; hiç staj yokken bütün çubuklar sıfırdır.
- **`/komisyon`**: "Durum dağılımı" kartı. Her satır süzülmüş listeye gider.
- **Yeni liste süzgeçleri:** `komisyonda`, `denetimde`, `buro`, `sgk`, `stajda`, `defter-bekleniyor`. `duzeltme` artık yalnızca NEEDS_FIX.

### PWA (GR-73)

- **Manifest** (`src/app/manifest.ts`, `/manifest.webmanifest`): "Staj Yönetim Sistemi", kısa adı "Staj", açılışta `/panel`, `standalone`, tema rengi teal.
- **Simgeler** `next/og` ile kodda çizilir (bağımlılıksız; `src/lib/simge.tsx`): sekme simgesi (`/icon`), Apple simgesi (`/apple-icon`) ve manifest için `/simge/192`, `/simge/512`, `/simge/512-maskable`. Hepsi derlemede statik üretilir.
- **`public/sw.js`:**
  - Önbelleğe yalnızca `/_next/static/`, `/simge/` ve `/cevrimdisi` girer.
  - Sayfa gezintisi her zaman ağdan yapılır; ağ yoksa `/cevrimdisi` gösterilir.
  - API, sunucu eylemi, RSC ve belge isteklerine dokunulmaz.
  - `next.config.ts`, `sw.js` için önbelleksiz başlık verir.
- **Kayıt** (`src/components/sw-kayit.tsx`): yalnızca üretimde.
- **Yerelde deneme:** `.claude/launch.json`'a `web-prod` ayarı eklendi (`npm run start`). Bu dosya commit edilmez.

### Belgeler

- README'ye canlı adresler ve demo girişi eklendi, klasör yapısı güncellendi.
- CLAUDE.md'de klasör yapısı, "Bildirimler"e durum çizelgesi notu, "Arayüz"e PWA notu ve geliştirme sırasına 15–18. adımlar eklendi.

## Doğrulama

- **Testler:** `vitest` 18 dosya, 262 test (yeni: çizelge 12, dağılım ve süzgeçler 4). `pytest` 480 test (servis değişmedi). `eslint`, `tsc`, `next build` (`DATABASE_URL` boşken) temiz. Derleme çıktısında `/manifest.webmanifest`, `/icon`, `/apple-icon`, `/simge/*` statik, `/cevrimdisi` kısmi önceden üretilmiş.
- **Tarayıcıda, yerelde üretim sunucusu (`next start`) ve demo:**
  - Service worker etkin. Manifest okunuyor, tema rengi meta etiketi var, simgeler 200 PNG dönüyor; bilinmeyen boyut 404. `sw.js` başlıkları doğru.
  - Önbellekte yalnızca `/cevrimdisi`, simgeler ve statik dosyalar var. Demo öğrenci ve komisyonla gezindikten sonra da oturumlu bir sayfa önbelleğe girmedi; önbellekteki çevrimdışı sayfasında oturum izi yok.
  - Sunucu kapalıyken `/komisyon/basvurular`'a gidilince "Çevrimdışısınız" sayfası açıldı.
  - Demo komisyonda durum dağılımı sayılarla doğru çizildi. "Defter incelemede" satırının süzgeci, listeyi 2 başvuruyla açtı.
  - İnceleme sayfasında çizelge doğru göründü: yedi aşama tamamlanmış (SGK ve staj tarihleri dahil), "Defter incelemede" şu an, kalanlar sırada. 375 px genişlikte düzen bozulmadı.
  - Ardından geliştirme sunucusunda eski service worker ve önbellek silindi.
- **Denenmeyenler:**
  - Öğrenci sayfasındaki çizelge tarayıcıda görülmedi: demo öğrencinin başvurusu yoktu, örnek seçmek denetim isteği gönderirdi. Bileşen komisyon sayfasındakiyle aynıdır.
  - "Ana ekrana ekle" telefonda denenmedi (canlı denemeye bakın).
- **Gemini'ye bu adımda istek gitmedi.**

## Yayına alma ve yayın kontrolü (kullanıcıda)

**Bu dalda şema değişikliği yok:** Neon'da migration ve seed gerekmez. Yeni ortam değişkeni yok.

Merge'den sonra Vercel kendiliğinden yeniden yayınlar. Ardından kontrol listesi:

1. **Vercel → Settings → Environment Variables (Production):** şu değişkenler tanımlı olmalı: `DATABASE_URL`, `AUTH_SECRET`, `APP_URL` (yayın adresi), `DEMO_MODE=true`, `REGISTRATION_ENABLED=false`, `DENETIM_API_URL` (Render adresi), `DENETIM_API_KEY`, `CRON_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`. `SMTP_URL` bilerek tanımsız (rapor 10, karar 5).
2. **Vercel → Settings → Cron Jobs:** `/api/cron/gunluk` her gün 03:00 UTC'de çalışacak şekilde görünmeli.
3. **Render:** son yayın `main`'in son commit'inden olmalı; `/health` 200 dönmeli.
4. **Telegram yayın botunun webhook'u.** 21.12.2026'da denetlendi, kurulu: `@baun_staj_bildirim_bot` `/start`'a cevap veriyor, yerelde dinleyici çalışmıyorken. Bot değişirse ya da webhook kaldırılırsa, `apps/web` içinde, yayın botunun değerleriyle bir kez çalıştırılır. Aşağıdaki her `Read-Host` satırında **tırnak içindeki metin yalnızca sorudur**: satırı çalıştırınca soru çıkar, değeri Enter'dan sonra yapıştırıp yeniden Enter'a basarsınız. Değerler `.env.local`'deki geliştirme botunun yerine geçer; pencere kapanınca kaybolur, son satır da onları siler.

   ```powershell
   $env:TELEGRAM_BOT_TOKEN = Read-Host "Yayın botunun token'ı"
   ```
   ```powershell
   $env:TELEGRAM_WEBHOOK_SECRET = Read-Host "Vercel'deki TELEGRAM_WEBHOOK_SECRET"
   ```
   ```powershell
   $env:TELEGRAM_BOT_USERNAME = "baun_staj_bildirim_bot"
   ```
   ```powershell
   $env:APP_URL = "https://staj-yonetim-sistemi-web.vercel.app"
   ```
   ```powershell
   npm run telegram:webhook
   ```
   ```powershell
   Remove-Item Env:TELEGRAM_BOT_TOKEN, Env:TELEGRAM_WEBHOOK_SECRET, Env:TELEGRAM_BOT_USERNAME, Env:APP_URL
   ```

   Çıktı `@baun_staj_bildirim_bot: webhook https://staj-yonetim-sistemi-web.vercel.app/api/telegram` ile başlamalı. Komut bekleyen eski güncellemeleri siler; zararsızdır, yeniden çalıştırılabilir.

5. **Komisyon hesabının şifresi (Neon'daki gerçek birim):** 21.12.2026'da belirlendi; canlı sitede `komisyon@example.com` ile giriş çalışıyor. Yeniden gerekirse (hesap şifresizse) seed her çalıştığında yeni bir şifre belirleme bağlantısı basar. Bağlantının yayın adresine gitmesi için `APP_URL` seed'den önce ayarlanır. `apps/web` içinde, `Read-Host` satırında yine tırnak içi yalnızca sorudur; Neon'un doğrudan (pooler'sız) adresini Enter'dan sonra yapıştırırsınız:

   ```powershell
   $env:DATABASE_URL = Read-Host "Neon adresi"
   ```
   ```powershell
   $env:APP_URL = "https://staj-yonetim-sistemi-web.vercel.app"
   ```
   ```powershell
   npm run db:seed
   ```
   ```powershell
   Remove-Item Env:DATABASE_URL, Env:APP_URL
   ```

   Çıktıdaki bağlantı 48 saat geçerlidir ve tek kullanımlıktır; açıp şifreyi belirleyin. Bağlantı gizli tutulmalı, kimseyle paylaşılmamalı. Seed `.env.local`'deki `SEED_ADMIN_EMAIL`'i kullanır.
6. **Canlı uçtan uca deneme (kabul kriteri 1):** merge ve yayından sonra tarayıcı panelinden, demo düğmeleriyle yapılır; şifre girilmez. Yapılacaklar:
   - Demo öğrenci örnek seçip gönderir ve EK-1 denetimi çalışır.
   - Demo komisyon onaylar ve büroya gönderir.
   - Defter ve aktarım akışı demo başvurularıyla gösterilir.
   - Chatbot'a bir soru sorulur.
   - PWA kurulabilirliği denetlenir.

   Sonuç aşağıda ("Canlı deneme").

## Canlı deneme (21.12.2026, merge ve yayından sonra)

PR #17 merge edildi; Vercel yeni sürümü yayına aldı (`/manifest.webmanifest`, `/sw.js`, `/simge/192` 200; Render `/health` 200). Deneme tarayıcı panelinden, demo düğmeleriyle yapıldı; şifre girilmedi.

| Adım | Rol | Sonuç |
|---|---|---|
| Örnek seçimi (ek1_01, temiz) ve KVKK onayı | Öğrenci | Taslak açıldı. Durum çizelgesinde Taslak "şu an", tahmini tarihler SGK 31.07, staj 03.08, defter 29.08.2026. |
| Denetime gönderme | Öğrenci | Yaklaşık 20 sn'de bitti (`gemini-3.5-flash-lite`). 25 maddenin hepsi doğru; başvuru Komisyon onayı'na geçti. Formla belge arasındaki iki fark (numara, ad) komisyona gösterildi; bunlar demo öğrencinin örnek belgeyle eşleşmemesinden kaynaklanıyor (rapor 11). |
| Onay | Komisyon | Onaylandı; durum Komisyon onayı'nda kaldı (rapor 11, karar 1). |
| Staj bürosuna gönderim | Komisyon | "1 başvuru staj bürosuna gönderildi … Demo ortamı: e-posta gönderilmez."; Excel bağlantısı göründü. |
| Defter kabulü, sahte sicil fişi, stajı onaylama | Komisyon | Demo başvurusu Seda Defterci: Defter incelemede → Sicil fişi bekleniyor → Staj onaylandı. Defter kontrolleri (20 günlük sayfa, imza, kaşe, video linki, karekod, kopya yok) seed'deki sabit sonuçlardan. |
| Danışmana aktarım | Komisyon | "1 staj danışmanlara aktarıldı; danışmanlara ve öğrencilere bildirim gitti." Durum dağılımı güncellendi. |
| Danışman paneli | Danışman | Seda Defterci listede ("Not girildi" düğmesiyle); "Yeni staj aktarıldı" bildirimi geldi, e-posta demoda atlandı. |
| Bildirimler | Öğrenci | Dört bildirim: başvuru alındı, denetim tamamlandı (hata yok), komisyon onayı, staj bürosuna gönderildi; e-posta demoda atlandı. |
| Chatbot | Öğrenci | "Staj defterinin her sayfasında imza ve kaşe gerekli mi?" Yaklaşık 2,5 sn'de, üç kaynakla (Bilgi Merkezi 14. adım, el kitabı s. 11, yönerge s. 2) cevaplandı. |
| PWA | — | Manifest canlıda doğru (ad, `/panel`, `standalone`, 3 simge); `sw.js` doğru başlıklarla 200. Service worker tarayıcı panelinde kaydolmadı ("An unknown error occurred when fetching the script"); aynı panelde squoosh.app'in service worker'ı da kaydolmadı. Yani bu, panelin uzak sitelerdeki bir kısıtı. **Gerçek tarayıcıda doğrulandı (21.12.2026, kullanıcı, masaüstü Chrome):** DevTools → Application → Service workers: `sw.js` "activated and is running"; Manifest hatasız. |

**Gemini'ye giden istekler:** yaklaşık 4. EK-1 denetimi 3 çağrı (judge, alan çıkarımı, judge_marks; yeniden deneme olduysa daha fazla), chatbot 1. Defter sonuçları demoda sabit olduğu için deftere istek gitmedi.

Kabul kriteri 1 canlıda gösterildi: başvurudan büroya gönderime kadar demo öğrencinin kendi başvurusuyla, defterden danışmana aktarıma kadar demo başvurusuyla. Staj tarihleri cronla ilerlediği için tek bir başvuru bir oturumda baştan sona yürütülemez.

Not: demo hesapları ortaktır. Denemeden sonra demo öğrencinin başvurusu "Staj bürosuna gönderildi" durumunda kaldı; sonraki ziyaretçi "Demo başvurusunu sil ve baştan başla" ile yeniden başlayabilir, demo komisyon "Demo başvurularını yeniden kur" ile başvuruları baştan kurabilir.

## Bilinen sınırlar ve kalanlar

- **Çizelgedeki not metinleri öğrenciye göre yazılmıştır.** Komisyonun inceleme sayfasında da aynı metin görünür (ör. "Defteriniz komisyon incelemesinde.").
- **PWA:** service worker ve manifest canlıda masaüstü Chrome'da doğrulandı. "Ana ekrana ekle" telefonda denenmedi; sunum öncesi kontrolde bakılabilir. Claude'un tarayıcı paneli uzak sitelerde service worker kaydetmez, PWA orada denetlenemez.
- **Çevrimdışında yalnızca bilgi sayfası var.** Başvuru ve belgeler bilerek cihazda saklanmaz.
- **GR-32 ve GR-47 yapılmadı** (iyi olur; GR-47 için kaynaklar çelişiyor).
- **Sonraki adımlar:** zorunlu eksikler (GR-80, GR-81, GR-82), Ollama sağlayıcısı (FO-06, kabul kriteri 8), zaman kalırsa CI ve chatbot geri bildirimi, sunum öncesi son kontrol.
