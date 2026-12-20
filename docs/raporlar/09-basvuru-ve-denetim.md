# Aşama 9: Başvuru ve denetim entegrasyonu

Tarih: 20.12.2026 · Geliştirme sırası adımı: 9 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Öğrencinin başvuru formunu doldurup KVKK onayıyla evraklarını yüklemesi, EK-1'in denetim servisinde yapay zekâyla denetlenmesi, yanlış madde varsa öğrencinin madde ve gerekçeyi görüp yalnızca hatalı belgeyi yeniden yüklemesi ya da gerekçeli itirazla göndermesi.

Tasarım: `docs/superpowers/specs/2026-12-20-basvuru-ve-denetim-design.md`; plan: `docs/superpowers/plans/2026-12-20-basvuru-ve-denetim.md`.

## Kararlar (kullanıcıyla, 20.12.2026)

| Konu | Karar |
|---|---|
| Dosya depolama | Depolama arayüzü (`src/lib/depolama.ts`: `putFile`, `getFile`); sürücü PostgreSQL tablosu `stored_files`. Yeni bağımlılık ve hesap yok. Defterler (12. adım) için S3 gerekirse arayüze sürücü eklenir. |
| Denetimin çalışması | Gönderimde durum `AI_CHECK`; denetim `after()` ile yanıttan sonra çalışır, sayfa 5 sn'de bir yenilenir. Servis meşgul ya da ulaşılamazsa hata görünür, "yeniden denet". |
| Yayındaki demo | Demo biriminde dosya yükleme yok; sahte test setinden örnek seçilir (24 belge). Örneğin yükleme zamanı `belgeler.csv`'deki zamandır (madde 21); demoda başvuru dönemi denetlenmez; form örneğin bilgileriyle dolar. Yayına hiçbir zaman sahte olmayan belge girmez. |

Uygulamada verilen kararlar:

- **Servis isteği JSON, PDF base64:** FastAPI'nin dosya yüklemesi `python-multipart` bağımlılığını istiyor; bağımlılık eklememek için. Boyut yaklaşık üçte bir artar, 4 MB sınırla sorun değil.
- **Depolama her yerde PostgreSQL:** tasarımda "yerelde disk" yazıyordu. Demo örnekleri seed ile geliştiricinin makinesinden hangi veritabanına bağlıysa ona yazılır; disk sürücüsü Neon'daki kayıtları yerel dosyalara bağlardı.
- **"Yine de gönder":** yanlış bulunan **her** maddeye en az 10 karakterlik gerekçe gerekir. Tek maddeye itirazla gönderim, itiraz edilmemiş yanlış maddeleri geçirirdi (GR-15).
- **Okunamayan PDF:** servis 422 dönerse başvuru `NEEDS_FIX`'e geçer (yalnızca yeniden yüklemeyle düzelir); meşgul / ulaşılamıyor durumunda `AI_CHECK`'te kalır.
- **Demoda ücretli staj yok:** EK-2 ve EK-3'ün sahte örneği yok.

## Yapılanlar

### Denetim servisi (`services/denetim/denetim/api.py`)

`POST /denetim` (API anahtarı): `{"belge": <base64 PDF>, "baglam": {"yukleme_zamani", "takvim", "bilinen_isaretler"}}`. Yanıt: CLAUDE.md'deki madde listesi + `isaretler` (bu belgenin kaşe/imza özetleri) + `okunan_alanlar` (GR-18: öğrenci no, ad soyad, firma, tarihler ISO) + `model` (sağlayıcı, model, istem sürümleri; FO-10). Sağlayıcı meşgul → 503, diğer sağlayıcı hatası → 502, okunamayan PDF / bozuk base64 / saat dilimsiz zaman → 422, 6 MB üstü → 413. Servis veritabanına yazmaz.

### Veri (migration'lar `basvuru`, `belge_kayit_ani`)

- `internships`: firma şehri, telefonu, e-postası; sorumlu mühendis adı ve unvanı; `submittedAt`; `hasObjection` (GR-16).
- `documents`: `createdAt` (sıralama; demoda `uploadedAt` örneğin zamanıdır), `sampleName`, `checkStartedAt`, `checkError`.
- `check_results.readFields` (GR-18), yeni `stored_files`, `objections`, `demo_samples`.

### Web

- `/ogrenci/basvuru`: duruma göre form, evraklar (KVKK aydınlatma metni + açık rıza; demoda örnek seçici), gönder, denetim bekleniyor, sonuç, düzelt, itiraz. Öğrenci panelinde "Başvuru yap / Başvurumu gör".
- Eylemler (`src/app/eylemler/basvuru.ts`): `basvuruKaydet`, `belgeYukle`, `ornekSec`, `basvuruGonder`, `yenidenDenet`, `duzeltmeyeBasla`, `itirazlaGonder`. Hepsi öğrencinin kendi stajına dokunur; durum geçişleri koşullu (`changeStatus`, `status_history`), çift gönderim tek denetim üretir.
- `src/lib/denetim.ts`: servis istemcisi, takvim ve bilinen işaretlerin hazırlanması (aynı başvurunun önceki sürümleri ve demoda aynı örnekten üretilen belgeler hariç), sonucun yazılması.
- `/api/belgeler/[id]`: öğrenci kendi belgesini, komisyon kendi biriminin belgelerini görür; her görüntüleme `audit_logs`'a; `Cache-Control: private, no-store`.

| Gereksinim | Karşılanma |
|---|---|
| GR-10 | Dönem dışında başvuru açılmaz (demo hariç); ayarlardan |
| GR-11, GR-12 | Tür (yaz / dönem içi, yurt dışı, ücretli), firma, sorumlu mühendis, tarihler; iş günü tarihlerden hesaplanır |
| GR-13 | Yaz → EK-1, dönem içi → EK-1A, ücretli → + EK-2, EK-3; eksikle gönderilemez |
| GR-14, FO-01 | Aydınlatma metni + açık rıza; `consent_records` metin sürümüyle |
| GR-15 | Tek yanlış madde → `NEEDS_FIX`, madde ve gerekçe gösterilir; EK-1A → komisyon elle inceler |
| GR-16 | Her yanlış maddeye gerekçeyle "itirazlı" gönderim |
| GR-17 | Düzeltmede yalnızca ana form yeniden yüklenir, staj türü kilitli |
| GR-18 (İ) | Form ile okunan değerler karşılaştırılır; uyarıdır, reddetmez |
| FO-03, FO-04 | Tahmin edilemez anahtar, yetki denetimli uç, görüntüleme kaydı |
| FO-07 | Uçtan uca denemede 9,3 sn (temiz belge) |
| FO-10 | Sağlayıcı, model, istem sürümleri, kural seti sürümü saklanır |

## Doğrulama

- Testler: web 129 (yeni: başvuru kararları 24, servis istemcisi 6, form 4, tarih 1), servis 428 (yeni: uç nokta 8). Lint, tür denetimi temiz; `DATABASE_URL` boşken build geçiyor.
- Bağımsız gözden geçirme (bütün dal): kritik bulgu yok. Düzeltilenler, her biri önce başarısız olan testle: düzeltmede ücret bilgisinin de kilitlenmesi (değişirse öğrenci EK-2/EK-3'ü yükleyemeyip kilitleniyordu); denetlenmiş belgenin yeniden gönderilememesi (model kararı tekrar tekrar denenip ücretsiz kota tüketilemesin); tamamlanmamış herhangi bir staj varken yeni başvuru açılamaması; servisin yalnızca gerçekten açılamayan PDF için 422 dönmesi (başka bir hata "dosya bozuk" diye bildirilmesin).
- Uçtan uca (yerel servis + Gemini, iki istek):
  - `ek1_01` (temiz) → 25 maddenin hepsi doğru → "Komisyon onayı"; 9,3 sn. GR-18 uyarıları göründü (demo öğrencinin adı örnektekinden farklı).
  - `ek1_10` → madde 7 (kısa telefon) ve madde 20 (yetkili imzası yok) yakalandı → "Düzeltme bekleniyor"; itirazla → "Komisyon onayı · itirazlı"; düzelt → taslak, tür kilitli, yalnızca ana form.
- Gerçek yükleme (yerelde geçici BIL öğrencisi, sonra silindi): kapalı yaz dönemi engellendi ve girilen değerler korundu; dönem içi taslak; PDF olmayan dosya reddedildi; sahte EK-1A yüklendi, rıza kaydedildi.
- Belge ucu: girişsiz 401, başkasının belgesi 404, kendi belgesi 200.

## Yayına alma (kullanıcıda)

1. **Neon** (merge'ten önce, doğrudan adresle): `npm run db:deploy` ve `npm run db:seed`. Seed demo örneklerini (24 PDF, ~15 MB) Neon'a yükler.
2. **Denetim servisi:** `services/denetim` Docker imajı bir Python barındırma platformunda çalıştırılır. Ortam: `DENETIM_API_KEY` (yeni üretilen), `VISION_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `GEMINI_THINKING_LEVEL=LOW`.
3. **Vercel:** `DENETIM_API_URL` (servisin adresi) ve `DENETIM_API_KEY` (aynı anahtar), Production ve Preview.
4. Servis kurulmadan yayındaki demoda başvuru gönderilirse "Denetim servisi ayarlanmamış" hatası görünür; başvuru `AI_CHECK`'te kalır.

## Ek (20.12.2026): demo öğrencide yeniden deneme

Yayındaki demo öğrenci hesabı herkesin ortak hesabı. Önizlemede görüldü: bir ziyaretçi başvuru gönderince hesap o başvuruda ("Komisyon onayı") kalıyor, sonraki ziyaretçi başka bir örneği deneyemiyordu. Başvuru sayfasına yalnızca demo biriminde görünen **"Demo başvurusunu sil ve baştan başla"** düğmesi eklendi (`demoBasvurusunuSifirla`). Düğme öğrencinin demo stajlarını (belgeler, denetim sonuçları, itirazlar, durum geçmişi; cascade), belge dosyalarını ve rıza kaydını siler; KVKK adımı yeniden görünür. Örnek belgelere ve diğer demo hesaplarına dokunmaz; işlem `audit_logs`'a yazılır (`demo.basvuru_sifirlandi`). Gerçek birimlerde eylem çalışmaz. Yerelde denendi: "Komisyon onayı"ndaki demo başvurusu silindi, sayfa örnek seçimine döndü.

## Bilinen sınırlar ve kalanlar

- **Komisyon tarafı** (liste, itirazlı filtre, madde madde sonuç, onay/red; GR-20…GR-22) 11. adımda. Şimdilik komisyon belgeyi yalnızca `/api/belgeler/[id]` ile açabilir.
- **Bildirimler** 10. adımda `status_history` kayıtlarından.
- **`after()` en iyi çabadır:** sunucu denetim sırasında durursa başvuru `AI_CHECK`'te kalır; 5 dakika sonra "yeniden denet" çıkar.
- **Staj türü ile belge türü karşılaştırılmıyor:** dönem içi başvuruya EK-1 yüklenirse kurallar EK-1 olarak işler; komisyon görür.
- **Küçük kalanlar (gözden geçirmeden):** iki denetim aynı anda biterse (bayat sahiplenme) ikinci bir sonuç satırı yazılabilir; iki sekmeden aynı anda "başvuruyu aç" iki taslak açabilir; 4–5 MB arası dosyada Vercel kendi 413 hatasını verir (tarayıcıda boyut denetimi yok); servis base64 metnini çözmeden önce boyutunu sınırlamıyor; yükleme sonrası belge kaydı başarısız olursa dosya artık kalır; gönderim formundaki eski hata iletisi form kaydedildikten sonra da görünür.
- **Ollama sağlayıcısı** sunumdan önce.
- Sonraki adım: 10, bildirimler.
