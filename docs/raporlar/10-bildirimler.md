# Aşama 10: Bildirimler

Tarih: 20.12.2026 · Geliştirme sırası adımı: 10 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Her durum değişikliğinde öğrenciye site içi bildirim ve e-posta (GR-70, kabul kriteri 7), başvurunun geçtiği aşamaların tarihli zaman çizelgesi (GR-71), Telegram ile bildirim ve kanal seçimi (GR-72). Komisyon ve danışman da kendi olaylarında bildirim alır (CLAUDE.md "Bildirimler").

## Kararlar (kullanıcıyla, 20.12.2026)

| No | Konu | Karar |
|---|---|---|
| 1 | Olay mekanizması | Giden kutusu tablosu (`notification_events`). Olay, durumu değiştiren transaction'da yazılır; işleme `after()` ile yanıttan sonra. `after()` yarıda kalırsa olay kaybolmaz, sonraki işlemede toplanır. Durum dışı olaylar (SGK hatırlatması, chatbot) aynı yoldan gider. |
| 2 | Hangi geçişler | `changeStatus` ile yapılan **her** geçiş öğrenciye site içi + e-posta (GR-70'in sözüyle; öğrencinin kendi NEEDS_FIX → DRAFT geçişi dahil). Başvurunun ilk açılışı (DRAFT oluşturma) değişiklik sayılmaz; zaman çizelgesinde görünür. |
| 3 | Demoda e-posta | Gönderilmez (CLAUDE.md). Gönderim "Demo ortamı: e-posta gönderilmez." olarak kaydedilir ve `/bildirimler`'de gönderilecek e-postanın metni önizlenir. |
| 4 | Demoda Telegram | Açık. Hesaba tek sohbet bağlanır; yeni bağlantı eskisinin yerine geçer. "Başvurumu sıfırla" ve `demo:reset` bağlantıyı kaldırır. Profilde ortak hesap uyarısı var. |
| 5 | Yayında SMTP | Tanımsız kalır (rapor 07). Yayındaki herkes demo ya da komisyon; kabul kriteri 7 yerelde Mailpit ile gösterilir. |
| 6 | Telegram ortamları | İki bot: yayın botu (webhook ana adreste) ve geliştirme botu (yerelde `npm run telegram:dinle`). PR önizlemeleri Vercel girişi istediği için webhook'a ulaşamaz. |
| 7 | Zamanlanmış işler | SGK hatırlatmasının şablonu hazır; Vercel cron'u ve hatırlatma 11. adımda (SGK_CHECK'e o zaman ulaşılır). PWA (GR-73) 14. adıma kaldı. |

Uygulamada verilen kararlar:

- **Gerekçe metni:** denetim servisinin gerekçesi zaten "Madde 7, firma telefonu: …" biçiminde; bildirimde olduğu gibi kullanılır. Öğrencinin itiraz metnine aynı önek eklenir (`itemLine`).
- **Metin saklanır:** bildirimin başlık ve metni olay işlenirken şablondan üretilip `notifications`'a yazılır; şablon sonradan değişse de geçmiş aynı kalır. E-posta metni bildirimden belirlenimli üretildiği için ayrıca saklanmaz (demo önizlemesi de böyle üretilir).
- **Okundu:** `/bildirimler` açılınca gösterilen okunmamışlar yanıt sonrasında okundu sayılır; o açılışta vurgulu kalırlar. Ayrıca "Tümünü okundu say".
- **Gecikmiş olaylar:** giriş yapmış birinin her sayfa açılışında (üst çubuk) bekleyen olay var mı diye bakılır. Olay 2 dakikadan uzun süre sahiplenilmiş ama işlenmemişse bayat sayılır ve yeniden alınır; tamamlanmış gönderimler tekrarlanmaz (bildirim `eventId + userId`, gönderim `notificationId + channel` benzersiz).
- **Başarısız gönderim yeniden denenmez:** hata `notification_deliveries`'e ve sunucu loguna yazılır. Telegram 403 (bot engellendi) dönerse bağlantı kaldırılır.
- **Komisyon e-postası:** komisyon ve danışman da `/bildirimler`'den e-postayı kapatabilir. Telegram yalnızca öğrencide (CLAUDE.md).

## Yapılanlar

### Veri (migration `bildirimler`)

- `notification_events`: tür (`STATUS_CHANGED`, `SGK_REMINDER`, `CHAT_ANSWERED`, `CHAT_UNANSWERED`), staj, olayı üreten, `payload`, `claimedAt`, `processedAt`.
- `notifications`: kullanıcı, olay, staj (silinince bildirim de silinir), başlık, metin, bağlantı, `readAt`.
- `notification_deliveries`: kanal (`EMAIL`, `TELEGRAM`), durum (`SENT`, `FAILED`, `SKIPPED`), ayrıntı.
- `users`: `emailNotifications` (varsayılan açık), `telegramChatId` (benzersiz), `telegramNotifications`.
- `TokenPurpose.TELEGRAM_LINK` (15 dakika, yalnızca SHA-256 özeti).

### Bildirim servisi (`apps/web/src/lib/bildirim/`)

| Dosya | İş |
|---|---|
| `olay.ts` | `emitEvent(tx, …)`: olayı transaction'da yazar, işlemeyi `after()`'a bırakır. |
| `servis.ts` | `processEvents()`: bekleyen olayları sahiplenir, bağlamı okur (staj, öğrenci, danışman, birimin komisyonu, denetim sonucunun yanlış maddeleri, itirazlar), şablonla bildirimleri üretir, kanallara verir. Bir olayın hatası ötekileri durdurmaz. |
| `sablonlar.ts` | Saf fonksiyonlar: olay + bağlam → alıcı başına başlık, metin, bağlantı. Bilinen her geçişin metni var; bilinmeyen geçiş genel metinle ("Başvurunuzun durumu değişti: A → B") bildirilir. |
| `kanallar.ts` | `InAppChannel` (site içi kayıt), `EmailChannel`, `TelegramChannel`; `deliverAll` kanalları `Promise.allSettled` ile ayrı dener. Kanal kararları saf fonksiyon (`emailSkipReason`, `telegramDecision`). |

`changeStatus` (`src/lib/staj-durumu.ts`) yalnızca olay üretir; bildirim kodu içermez. `runCheck` olaya denetim sonucunun kimliğini ekler; öğrenciye yanlış maddeler gerekçeleriyle gider.

Olay → alıcı:

| Olay | Öğrenci | Komisyon | Danışman |
|---|---|---|---|
| DRAFT → AI_CHECK | Başvurunuz alındı | | |
| AI_CHECK → COMMISSION_REVIEW | Hata bulunmadı (EK-1A: komisyon elle inceler) | Yeni başvuru | |
| AI_CHECK → NEEDS_FIX | Yanlış maddeler tek tek, ya da "belge denetlenemedi" | | |
| NEEDS_FIX → DRAFT | Düzeltmeye başladınız | | |
| NEEDS_FIX → COMMISSION_REVIEW | İtirazınız iletildi | İtirazlı başvuru (gerekçelerle) | |
| COMMISSION_REVIEW → NEEDS_FIX / SENT_TO_OFFICE, LOGBOOK_REVIEW → LOGBOOK_PENDING, SGK_CHECK … GRADE_PENDING | Metinleri hazır; olayları 11–12. adımlar üretecek | | |
| → TRANSFERRED | GR-52 metni | | Yeni staj aktarıldı |
| SGK_REMINDER / CHAT_ANSWERED / CHAT_UNANSWERED | Hazır (11. ve 13. adım üretecek) | Chatbot cevaplayamadı | |

### Arayüz

- Üst çubuk: bütün rollerde "Bildirimler" bağlantısı ve okunmamış sayısı.
- `/bildirimler`: son 50 bildirim, ilgili sayfanın bağlantısı, kanal başına gönderim durumu, demoda e-posta önizlemesi; bildirim tercihleri (e-posta; öğrencide Telegram).
- `/ogrenci/basvuru`: "Zaman çizelgesi" kartı (GR-71): durum, tarih-saat (İstanbul), kim (siz / komisyon / sistem), not. Bileşen `src/components/zaman-cizelgesi.tsx`, 11. adımda komisyon ekranında da kullanılabilir.
- `/ogrenci/profil`: "Telegram'ı bağla" (15 dakikalık `t.me/<bot>?start=<kod>`), "Bağlantıyı kaldır".
- Demo: danışmanın iki aktarılmış öğrencisi için bildirimleri seed'de.

### Telegram (`src/lib/telegram.ts`, `src/app/api/telegram/route.ts`, `scripts/`)

- Yeni bağımlılık yok; Bot API `fetch` ile.
- Webhook `POST /api/telegram`: `X-Telegram-Bot-Api-Secret-Token` başlığı sabit zamanlı karşılaştırılır; bot ayarlı değilse 404. `/start <kod>` hesabı bağlar, `/stop` bağlantıyı kaldırır; gruplar yok sayılır. Bir sohbet tek hesaba bağlıdır.
- `npm run telegram:webhook`: webhook'u `APP_URL/api/telegram`'a kurar (`-- --sil` kaldırır). `npm run telegram:dinle`: yerelde long polling, aynı işleyiciyi kullanır.
- Ortam değişkenleri: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` (`.env.example`).

## Doğrulama

- `npm run test`: 10 dosya, 167 test (yeni: şablonlar ve alıcılar, kanal kararları, bir kanalın hatasının ötekini etkilememesi, Telegram güncelleme ayrıştırma, webhook gizli değeri, bağlama kodu). `npm run lint`, `npm run typecheck`, `next build` temiz.
- E-posta (kabul kriteri 7): gerçek birimde sahte bir öğrenci için olay işlendi, "Staj Yönetim Sistemi: Başvurunuz alındı" Mailpit'e düştü (gönderim `SENT`). Deneme kaydı sonra silindi.
- Tarayıcıda (yerel, demo): öğrenci örnek seçti ve gönderdi → "Başvurunuz alındı"; denetim (Gemini'ye istek gitmesin diye sabit cevap veren sahte servisle) madde 7'yi yanlış buldu → öğrenciye madde ve gerekçe; itirazla gönderdi → öğrenciye "İtirazınız iletildi", demo komisyona "İtirazlı başvuru" itiraz gerekçesiyle. Zaman çizelgesi üç aşamayı gösterdi. Demoda e-posta "gönderilmedi" ve önizleme doğru; tercih kaydı çalışıyor; demo sıfırlama bildirimleri ve olayları sildi; bekleyen olay kalmadı. Mobil görünüm düzgün, konsol ve sunucu hatası yok.
- Telegram (geliştirme botu `@baun_staj_gelistirme_bot`, yerelde `telegram:dinle`): kodsuz `/start` tanıtım cevabı aldı; `/start <kod>` demo öğrenciyi bağladı ("hesabınız bağlandı"); demo başvurusu gönderilince "Başvurunuz alındı" Telegram'a gitti (gönderim `SENT`, e-posta demoda `SKIPPED`).
- Canlı denemede iki sorun çıktı ve düzeltildi:
  - **IPv6:** geliştirme makinesinin ağında Telegram'a IPv6 ile ulaşılamıyor; Node önce IPv6'yı denediği için istek zaman aşımına düşüyordu. Telegram betiklerine `--dns-result-order=ipv4first` eklendi. Yerel web sunucusu için aynı bayrakla başlatılmalı (`node --dns-result-order=ipv4first node_modules/next/dist/bin/next dev`). Vercel'de bu sorun beklenmiyor.
  - **Bağlantı başka sohbete gitti:** `t.me/...?start=<kod>` bağlantısı Telegram istemcisinde botun sohbetini açmadı, kod BotFather'a gitti. Profil artık bağlantının yanında kopyalanabilir `/start <kod>` mesajını ve botun adını da gösteriyor.

## Yayına alma (kullanıcıda)

1. Neon'a migration: `npm run db:deploy` (doğrudan adresle), ardından `npm run db:seed` (demo danışman bildirimleri).
2. Telegram (isteğe bağlı, karar 6): BotFather'dan yayın botu ve geliştirme botu. Geliştirme botunun değerleri `.env.local`'e; yayın botunun değerleri Vercel Environment Variables'a (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`). Yayından sonra yayın değerleriyle bir kez `npm run telegram:webhook` (APP_URL yayın adresi).
3. Vercel'de yeniden yayınla.

## Bilinen sınırlar ve kalanlar

- Başarısız e-posta / Telegram gönderimi yeniden denenmez (kayıt ve log var).
- `after()` kesilirse olay, giriş yapmış birinin bir sonraki sayfa açılışında işlenir; hiç ziyaret yoksa bekler. 11. adımdaki günlük cron bekleyenleri de toplayacak.
- `olay.ts` `next/server`'ı içe aktarır; `changeStatus` düz Node betiklerinden (seed) çağrılamaz. Gerekirse betik olayı doğrudan yazar.
- Yayın botu ve webhook (`/api/telegram`) henüz kurulmadı; merge ve yayından sonra (yukarıdaki adım 2).
- Komisyon onayı/reddi, staj bürosu, SGK, defter ve aktarım olaylarının metinleri hazır; olayları üreten ekranlar 11–12. adımda.
