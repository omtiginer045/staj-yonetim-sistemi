# CLAUDE.md — Staj Yönetim Sistemi

Bu dosya, bu repoda çalışan Claude Code için proje bağlamı ve çalışma kurallarını içerir.

## Proje

Balıkesir Üniversitesi Bilgisayar Mühendisliği, **İleri İnternet Programlama** dönem projesi.

Staj sürecini başvurudan danışmana aktarıma kadar tek bir web uygulamasında toplayan sistem:
- **Staj Bilgi Merkezi:** stajla ilgili tüm bilgi, evrak ve 17 adımlık süreç tek sayfada
- Staj başvurusu ve **yapay zekâ ile EK-1 evrak denetimi**
- Komisyon onayı ve staj bürosuna toplu e-posta (tek Excel eki)
- Staj defteri yükleme, yapay zekâ özeti, sicil fişi arşivi
- Danışmana aktarım
- Staj soru-cevap chatbot'u
- Bildirimler ve durum takibi

## Kaynak belgeler (öncelik sırasıyla)

1. `docs/denetim_kurallari.md` (veya `.html`): **EK-1 denetim kuralları, staj komisyonunun resmî listesi.** Evrak denetimiyle ilgili her konuda tek doğru kaynak budur. Diğer belgelerle çeliştiğinde bu kazanır.
2. `docs/GEREKSINIMLER.md`: sistem gereksinimleri (GR-xx, FO-xx). Bir özelliği geliştirmeden önce ilgili numarayı oku ve commit mesajında belirt.

Denetim kurallarında yazmayan bir şeyi kural gibi uygulama. Emin değilsen sor.

## Teknoloji yığını

İki parçalı yapı: **web uygulaması (TypeScript)** + **denetim servisi (Python)**.

| Parça | Teknoloji |
|---|---|
| Web (arayüz + backend) | Next.js (App Router), TypeScript, React, Tailwind CSS |
| Veritabanı | PostgreSQL, ORM: Prisma |
| Giriş | Auth.js (e-posta + şifre, bkz. "Giriş") |
| Dosya depolama | Nesne depolama (S3 uyumlu); yerelde disk |
| E-posta | Nodemailer (SMTP); geliştirmede Mailpit |
| Telegram | Telegram Bot API |
| Denetim servisi | Python, FastAPI; PDF işleme (ör. PyMuPDF), algısal hash |
| Görsel dil modeli | Yayında ve varsayılan: **Gemini Flash** (Google AI Studio, ücretsiz katman). İkinci sağlayıcı: **EVREN** (Türkiye, OpenAI uyumlu API). Ollama ertelendi |

- Web uygulaması veritabanının **tek sahibidir**. Denetim servisi veritabanına yazmaz; PDF alır, madde listesini JSON olarak döndürür.
- Servisler arası istekler paylaşılan bir gizli anahtarla (`DENETIM_API_KEY`) doğrulanır.
- Yukarıdakiler dışında bağımlılık eklemeden önce sor. 7. adımda onaylananlar: `@node-rs/argon2` (şifre özeti), `zod` (form doğrulama), `vitest` (web birim testleri). Prisma 7.10.1 (kararlı; npm'deki "latest" bir RC), `next-auth` 5 beta tam sürümle sabit.
- **Next.js 16 ve Cache Components açık:** oturum ya da veritabanı okuyan bileşen `<Suspense>` içinde olmalı; oturum okuması `getCurrentUser()` içinde `await io()` ile istek anına bırakılır. Middleware'in yeni adı `proxy.ts` (kullanılmıyor; yetki sayfa ve eylemlerde). Sürüme ait belgeler: `apps/web/node_modules/next/dist/docs/`.
- Seed ve demo betikleri `tsx` olmadan Node'un tür ayıklamasıyla çalışır (`--experimental-strip-types`); bu yüzden `src/lib` içindeki, betiklerin de kullandığı dosyalar birbirini `.ts` uzantısıyla içe aktarır. Prisma istemcisi `src/generated/prisma`'ya üretilir (commit edilmez; `postinstall` ve `build` üretir).

## Klasör yapısı

```
apps/web/                     Next.js uygulaması (TypeScript)
  prisma/                     şema, migration'lar, seed.ts, ayarlar.ts, bilgi-merkezi-verisi.ts, demo-verisi.ts, demo-ornekleri.ts, demo-basvurulari.ts, demo-defter.ts (yalnızca seed), demo-defter-sonuclari.ts (çalışma anında da)
  src/lib/                    db, yetki (veri erişim katmanı), doğrulama, token, e-posta, denetim kaydı, depolama, denetim istemcisi, başvuru kararları, telegram
  src/lib/bildirim/           olay (giden kutusu), bildirim servisi, şablonlar (saf), kanallar (site içi, e-posta, Telegram)
  src/lib/                    komisyon (saf kurallar), takip (günlük geçişler), gunluk (cron), xlsx, sahte-pdf, defter-kurallari (saf), defter-denetimi (POST /defter istemcisi)
  src/lib/sohbet/             chatbot: parçalar, seçim, tarih denetimi, kararlar (saf); POST /sohbet istemcisi, veri, sor (13. adım)
  src/lib/                    durum-cizelgesi (saf; 14. adım), simge (PWA simgesinin çizimi)
  src/app/                    manifest.ts, icon.tsx, apple-icon.tsx, simge/[boyut] (PWA simgeleri), cevrimdisi (çevrimdışı sayfası)
  public/sw.js                service worker (yalnızca statik dosyalar ve çevrimdışı sayfası önbellekte)
  src/app/eylemler/           sunucu eylemleri (giriş, yönetim, öğrenci, başvuru, bildirim, komisyon, defter, sohbet)
  scripts/                    Telegram webhook ve yerel dinleyici, günlük cronu elle çalıştırma (npm run cron:gunluk), chatbot değerlendirmesi (npm run sohbet:degerlendir)
  vercel.json                 günlük cron (/api/cron/gunluk, 06:00 TR)
docker-compose.yml            yerel PostgreSQL + Mailpit
services/denetim/             FastAPI denetim servisi (Python); POST /denetim: denetim/api.py
  denetim/kurallar/           ortak tanımlar + madde doğrulayıcıları (saf fonksiyonlar)
  denetim/takvim/             iş günü hesabı
  denetim/model/              VisionProvider ve sağlayıcılar (gemini, evren)
  denetim/defter/             POST /defter: defter özeti ve kontrolleri (şema, istem, kod kararları, sayfa kesitleri)
  denetim/sohbet/             POST /sohbet: chatbot istemi ve şeması (modelin okuması; karar web'de)
  denetim/pdf/                PDF sayfalarını resme çevirme, PDF yapı incelemesi
  denetim/degerlendirme/      değerlendirme komutu (python -m denetim.degerlendirme)
  tests/
  test_seti/                  sentetik EK-1 test setinin üreticisi (python -m test_seti; Docker imajına girmez); defter.py: sahte defterler (python -m test_seti.defter)
data/akademik_takvim.json     akademik takvim ve tatiller (ilk veri; veritabanı buradan doldurulur)
data/bilgi_merkezi.json       Staj Bilgi Merkezi ilk verisi: 17 adım, evraklar, duyuru, kaynak adresleri
data/kaynaklar/               yönerge ve el kitabının PDF'lerden çıkarılmış metni, komisyonun soru-cevap sayfasından yazılan metin (chatbot kaynağı; seed knowledge_chunks'a yazar)
docs/                         kurallar, gereksinimler, kararlar, raporlar
test-data/ek1/sablon/         resmî boş formlar (EK-1 Rev 00 ve 01, EK-1A)
test-data/ek1/belgeler/       SAHTE EK-1 belgeleri (PDF, test_seti ile üretilir)
test-data/ek1/belgeler.csv    her belgenin şablonu, yükleme zamanı, kaynağı ve bilinçli hataları
test-data/ek1/etiketler.csv   her belge × her madde için beklenen doğru/yanlış
test-data/ek1/alanlar.json    her belgede modelin okuması gereken değerler (alan okuma doğruluğu için)
test-data/ek1/sinama/         sınama kümesi: elle doldurulup taranmış SAHTE formlar; CSV'ler elle yazılır (README.md)
test-data/defter/             SAHTE staj defterleri (3 PDF), belgeler.csv, etiketler.csv (test_seti.defter üretir)
test-data/sohbet/sorular.csv  chatbot değerlendirmesinin sahte soruları ve beklenen türleri (elle yazılır)
```

## Yayın (deploy)

Site yayınlanacak; hoca canlı adres üzerinden inceleyecek.
- Web: Vercel, https://staj-yonetim-sistemi-web.vercel.app/ (Root Directory `apps/web`, Application Preset **Next.js**; `main`'e her merge yeniden yayınlar, her PR önizleme adresi alır). Veritabanı ve dosya depolama: ücretsiz katmanı olan bir yönetilen PostgreSQL ve S3 uyumlu depolama.
- Denetim servisi: Docker ile paketlenir; Python barındırabilen bir platformda çalışır.
- **Yayındaki sürüm yalnızca sahte belgelerle çalışır** ve Gemini Flash kullanır. EVREN'e geçiş yalnızca ayarla yapılır (rapor 16).
- Ortam değişkenleri: `.env.example` her iki parça için güncel tutulur.

## Giriş

- Öğrenci kendi kaydını yapar; yalnızca `@ogr.balikesir.edu.tr` uzantılı e-posta kabul edilir ve e-posta doğrulaması yapılır.
- Komisyon ve danışman hesaplarını admin (komisyon) oluşturur; kendi kendine kayıt yoktur.
- **Danışman–öğrenci eşleşmesi:** öğrenci kayıtta (ve sonra profilinde) danışmanını, komisyonun oluşturduğu danışman listesinden seçer. Danışman seçilmeden başvuru yapılamaz. Komisyon bir öğrencinin danışmanını değiştirebilir; değişiklik loglanır.
- Danışman paneli yalnızca kendi öğrencilerinin `TRANSFERRED` ve `GRADE_PENDING` durumundaki stajlarını gösterir (ad, numara, başlangıç–bitiş, firma). Danışman "not girildi" diye işaretleyebilir.
- Bir staj danışmana aktarıldığında **danışmana da bildirim gider** (site içi + e-posta).
- **Demo hesapları:** giriş sayfasında "öğrenci / komisyon / danışman olarak dene" seçenekleri. Bunlar sahte verilerle dolu bir demo ortamına bağlanır ve yalnızca `DEMO_MODE=true` iken görünür. Demo ortamı aynı veritabanında ayrı bir birimdir (`Unit.isDemo`, kısa adı `DEMO`); demo hesaplarının şifresi yoktur, demo biriminde e-posta gönderilmez. Her adım kendi demo verisini `prisma/demo-verisi.ts`'e ekler; `npm run demo:reset` sıfırlar. Demo öğrencisi dosya yüklemez, sahte test setinden örnek seçer (`demo_samples`; yayına gerçek belge girmesin); ortak hesap takılmasın diye kendi demo başvurusunu silip baştan başlayabilir.
- **Uygulama (7. adım, rapor 07):** Auth.js v5 (Credentials, JWT oturumu, 8 saat), şifreler argon2id, tek kullanımlık bağlantılar (e-posta doğrulama 24 saat, şifre belirleme 48 saat) veritabanında yalnızca SHA-256 özetiyle. Komisyon ve danışman hesapları "şifreni belirle" davetiyle açılır; ilk komisyon hesabını `db:seed` oluşturur. Yayında öğrenci kaydı kapalıdır (`REGISTRATION_ENABLED=false`): gerçek öğrenci verisi toplanmaz.
- **Yetki:** her sayfa `requireUser(roller)`, her sunucu eylemi `requireActionUser(roller)` ile başlar (`src/lib/yetki.ts`); kullanıcı her istekte veritabanından okunur (devre dışı hesap oturumu düşer). Komisyon yalnızca kendi biriminin kullanıcılarına dokunur. Giriş, hesap ve danışman işlemleri `audit_logs`'a yazılır.

## Roller

| Rol | Yetki |
|---|---|
| `student` | Kendi başvurusu, evrakları, defteri, bildirimleri, chatbot |
| `commission` | Tüm başvurular, onay/red, toplu gönderim, arşiv, chatbot denetimi, içerik ve ayarlar |
| `advisor` | Yalnızca kendi öğrencilerinin aktarılmış stajları |

Staj bürosu sisteme girmez; yalnızca e-posta alır. Yetki kontrolü her endpoint'te sunucu tarafında yapılır.

## Durum akışı

Staj kaydının durumu tek bir enum'da tutulur. Yeni durum eklemeden önce sor.

```
DRAFT → AI_CHECK → COMMISSION_REVIEW → SENT_TO_OFFICE → SGK_CHECK → IN_INTERNSHIP
      → LOGBOOK_PENDING → LOGBOOK_REVIEW → RECORD_PENDING → APPROVED → TRANSFERRED → GRADE_PENDING

AI_CHECK (yanlış madde var) ─┐
COMMISSION_REVIEW (red) ─────┴→ NEEDS_FIX → DRAFT
LOGBOOK_REVIEW (sayfa reddi) → LOGBOOK_PENDING
```

- Her durum değişikliği `status_history` tablosuna yazılır ve bildirim üretir.
- Yurt dışı stajda `SGK_CHECK` atlanır.
- **Komisyon onayı durum değildir** (11. adım, rapor 11): onay `approvedAt` alanını doldurur, başvuru COMMISSION_REVIEW'da kalır; büroya toplu gönderimle SENT_TO_OFFICE olur. Komisyon reddi (COMMISSION_REVIEW → NEEDS_FIX) gerekçe ve yeniden yüklenecek evrakları (`fixDocuments`) ister; ana form istenmediyse düzeltilen başvuru yapay zekâya gitmeden komisyona döner (DRAFT → COMMISSION_REVIEW).
- Günlük cron (`/api/cron/gunluk`, `CRON_SECRET`): başlangıca 3 gün kala SENT_TO_OFFICE → SGK_CHECK; başlangıç günü öğrenci SGK'yı işaretlediyse SGK_CHECK → IN_INTERNSHIP (yurt dışında doğrudan); bitişin ertesi günü IN_INTERNSHIP → LOGBOOK_PENDING. Kurallar `src/lib/takip.ts`'de (saf, testli).
- **Defter ve aktarım (12. adım, rapor 12):** öğrenci defteri ve video linkini yükler → LOGBOOK_REVIEW (yapay zekâ sonucu uyarıdır, durum değiştirmez). Komisyon sayfa reddeder (→ LOGBOOK_PENDING, `rejectedPages`; öğrenci defterin tamamını yeniden yükler) ya da kabul eder (→ RECORD_PENDING). Sicil fişi yüklenir, "Stajı onayla" (→ APPROVED), toplu "Danışmana aktar" (→ TRANSFERRED). Danışmanın "not girildi" işareti `gradedAt` alanıdır, durum değildir; **GRADE_PENDING kullanılmaz.** Sicil fişini yalnızca komisyon görür.

## Belge denetimi (EK-1)

### Kapsam
- Şimdilik yalnızca **EK-1 Zorunlu Yaz Stajı Kabul Formu (KDYS.FR.0296)**.
- EK-1A (dönem içi) için kural seti henüz yok. Madde 0 belgeyi EK-1A olarak tanırsa sistem onu "kural seti tanımlı değil, komisyon elle inceler" olarak işaretler; reddetmez. Çıktıda madde 0 `yanlis`, belge düzeyinde `belge_turu: "EK-1A"` ve `kural_seti_tanimli: false` olur; diğer maddeler denetlenmez (`denetim/akis.py`).
- Dönem içi staj (EK-1A, KDYS.FR.0297) kaynaklara göre şartlı olarak serbesttir: Staj Yönergesi m.6, devamı gereken dersi olmayan öğrencilerin sınav takvimi dışında ve bölümün belirlediği tarihlerde dönem içinde staj yapabileceğini söyler; bölüm staj sayfası başvuruyu her ayın 10'una kadar alır.
- 7+1 İşletmede Mesleki Eğitim, bölüm sayfasına göre stajdan ayrı bir müfredat dersidir; GEREKSINIMLER.md'de yer almaz.

### Karar biçimi
- Her madde için sonuç **yalnızca `dogru` ya da `yanlis`**. Her sonuçla birlikte bir **gerekçe** yazılır.
- Çıktı yapılandırılmış JSON:
  ```json
  { "madde": 19, "sonuc": "yanlis", "gerekce": "Kaşe çevresinde düz renkli dikdörtgen zemin var; PDF içinde ayrı resim olarak eklenmiş.", "okunan_deger": null, "karar_turu": "model_pdf" }
  ```
- Bir belgede tek bir `yanlis` madde varsa başvuru `NEEDS_FIX` olur ve öğrenciye **hangi madde, neden** gösterilir.
- Öğrenci bir maddeye itiraz edebilir (GR-16); itirazlı başvuru komisyona işaretli gider.

### Üç karar türü (mimarinin temeli)

| Tür | Kod | Nasıl çalışır |
|---|---|---|
| Kuralla karar | `kural` | Model **yalnızca alandaki değeri okur** (ör. TC numarasını metin olarak çıkarır). Doğru/yanlış kararını **kod** verir. Bu doğrulayıcılar saf fonksiyondur ve birim testi yazılır. |
| Modelle karar | `model` | Görsel dil modeli belgeye bakıp mantıksal değerlendirmeyle karar verir. |
| Model ve PDF incelemesi | `model_pdf` | Model kararına ek olarak PDF'in iç yapısı incelenir (gömülü resimler, çözünürlük, başka belgelerde aynı görüntünün tekrarı). |

Uç nokta (9. adım): `POST /denetim`, API anahtarıyla; istek JSON, PDF base64 (çok parçalı form için yeni bağımlılık gerekmesin), bağlam: yükleme zamanı, takvim, bilinen işaretler. Web uygulaması denetimi `after()` ile arka planda çağırır, sonucu `check_results`'a yazar (`src/lib/denetim.ts`).

Akış: `PDF → (1) model kararları (judge): 0, 9, 10, 25 ve kaşe/imzaların varlığı ve yeri → (2) alan çıkarımı: model, alan başına ham değer → (3) kural doğrulayıcıları: kod → (4) kaşe ve imza kesitleri (judge_marks): ıslaklık ve yapıştırma → (5) PDF yapı incelemesi → madde listesi` (`denetim/akis.py`).

**Kural türündeki maddelerde modelden doğru/yanlış kararı isteme.** Model okur, kod karar verir.

### Aktif maddeler

| No | Konu | Tür |
|---|---|---|
| 0 | Belge EK-1 yaz stajı formu mu | model |
| 1 | Öğrenci numarası (`YYYY13709NNN`, yıl 2015…bu yıl) | kural |
| 2 | Öğrenci ad soyad | kural |
| 3 | TC kimlik numarası (algoritma; 99 ile başlıyorsa uyruk) | kural |
| 4 | Öğrenci e-posta ve telefonu (telefon yalnızca cep) | kural |
| 5 | Firma adı | kural |
| 6 | Faaliyet alanı (yalnızca doluluk) | kural |
| 7 | Firma telefonu | kural |
| 8 | Firma e-postası | kural |
| 9 | Çalışan sayısı | model |
| 10 | Mühendis sayısı **ve alanı** | model |
| 11 | Yurt dışı stajı (E/H) | kural |
| 12 | Başlama ve bitiş tarihleri | kural |
| 13 | Cumartesi çalışma (E/H) | kural |
| 14 | Ücret (E/H) | kural |
| 15 | Yetkili ad soyad (unvan ve "H." kısaltması kabul) | kural |
| 16 | Yetkili görev unvanı | kural |
| 17 | Yetkili e-postası | kural |
| 18 | Yetkili telefonu (firma no varsa dahili kabul) | kural |
| 19 | Kaşe: var, ıslak, resim olarak yapıştırılmamış | model_pdf |
| 20 | Yetkili imzası: var, ıslak, yapıştırılmamış | model_pdf |
| 21 | Onay tarihi ve teslim (yükleme ≥ 20 gün önce) | kural |
| 22 | Öğrenci imzası: var, ıslak, yapıştırılmamış | model_pdf |
| 25 | Form başlık kutusu (iki geçerli sürümden biri) | model |
| 26 | Staj tarihleri uygun mu (tam 20 iş günü, takvim) | kural |

Madde 23 ve 24 **kaldırıldı**; uygulama. Numaralar korunur (23, 24 boşluk olarak kalır), yeniden numaralandırma yapma.

Maddeler veritabanında tutulur (no, başlık, tür, aktif mi, kural seti sürümü). Her denetim sonucu hangi kural seti sürümüyle üretildiğini kaydeder.

**Panelden yönetim (15b, rapor 15b):**
- **Kontrol maddeleri (GR-82, `/komisyon/maddeler`):** birim bazında açılır, kapatılır, başlığı değişir; her yayımlama yeni kural seti sürümüdür (`Unit.rulesetVersion`). Madde 0 kapatılamaz; kural mantığı ve yeni madde panelden eklenmez. Açık maddeler istekle gider (`aktif_maddeler`). Kurallar `src/lib/kural-seti.ts`, veri `src/lib/kurallar-veri.ts`.
- **Form sürümleri (GR-81, `/komisyon/sablonlar`):** `form_versions`; EK-1'in başlık kutusu değerleri istekle gider (`form_surumleri`). Madde 25'in talimatı yürürlükteki sürümlerden kurulur (`build_judge_prompt`), karar modelin; kod yalnızca pasif sürümü tanıyıp reddeder (`denetim/kurallar/form_surumleri.py`). Varsayılan iki sürümün metni testte sabittir; şablon değişirse `JUDGE_PROMPT_VERSION` artar. Boş form `/api/sablonlar/[id]`'den herkese açık iner.

### Ortak tanımlar (doğrulayıcılar bunları paylaşır)

Her biri tek bir yardımcı fonksiyon olarak yazılır; maddeler bunları çağırır.

- **Boş değer:** hiçbir şey yazılmamış ya da yalnızca `-`, `—`, `yok`.
- **E/H alanı:** `E`, `H`, `Evet`, `Hayır` doğru; boş yanlış.
- **Tarih:** gün-ay-yıl sırası; ayraç `.` `/` `-`; ay yazıyla da olabilir (`3 Ağustos 2026`); takvimde gerçekten var olmalı.
- **E-posta:** tek `@`, öncesi boş değil, alan adında en az bir nokta, boşluk yok.
- **Telefon:** boşluk/tire/parantez ve baştaki `+90`/`90`/`0` atılır; kalan 10 hane ve 2, 3, 4, 5 ya da 850 ile başlar; ya da 444 ile başlayan 7 hane.
- **Kaşe istisnası:** ilgili bölüme kaşe basılmışsa ve kaşede o bilgi yazıyorsa alan boş kalabilir; alan doluysa değer yine kurala uymalı.
- **Islak:** mürekkep koyuluğu ve çizgi kalınlığı değişken, kenarlar hafif dağınık, matbu yazıyla üst üste biner.
- **Resim olarak yapıştırılmamış:** çevresinde düz renkli dikdörtgen zemin yok; kenarları keskin değil, çözünürlüğü belgenin geri kalanıyla aynı; PDF içinde ayrı resim olarak eklenmemiş; aynı görüntü başka belgelerde birebir tekrar etmiyor.

Kurallarda yazmayan durumlar için verilen kararlar (büyük/küçük harf, iki haneli yıl, telefonda nokta, dahili numara, unvanlar, tireli adlar, 20 günün hesabı) `docs/raporlar/02-kural-dogrulayicilari.md` dosyasındadır. Yeni bir yorum gerekirse kullanıcıya sor ve oraya ekle.

### Madde 26: iş günü hesabı
- "Gün Sayısı" alanında 20 yazmalı ve tarihler arasındaki iş günü **tam 20** olmalı (eksik de fazla da yanlış).
- Pazar sayılmaz. Cumartesi, madde 13 `E`/`Evet` ise sayılır.
- Resmî ve dinî bayramlar sayılmaz. 28 Ekim yarım gün.
- Staj bahar bütünleme sınavları bittikten sonra başlar, sonraki güz yarıyılı başlamadan biter.
- Tatiller ve akademik takvim **kodda sabit yazılmaz**; `academic_calendar` ve `holidays` tablolarından okunur. İkisi de birim bazındadır. İlk veri `data/akademik_takvim.json` dosyasındadır (denetim kuralları belgesindeki akademik takvim bölümünden aktarıldı); seed yalnızca takvimi boş birimi doldurur, komisyonun girdiğini ezmez.
- **Takvim yönetimi (GR-80, rapor 15a):** komisyon `/komisyon/takvim`'de düzenler. Değişiklik önce taslaktır (`calendar_drafts`), "Onayla ve yayımla" ile tablolara geçer; hesaplar yalnızca yayımdakini kullanır (`src/lib/takvim.ts`, kurallar `src/lib/takvim-taslagi.ts`).
- Denetim servisi veritabanına dokunmadığı için takvimi **denetim isteğiyle alır** (`CheckContext.calendar`, biçimi `data/akademik_takvim.json` ile aynı; `calendar_from_dict`). Web uygulaması takvimi tablolardan okuyup gönderir.
- İş günü hesabı iki yerde aynı kurallarla yazılıdır: denetim servisinde `denetim/takvim/is_gunu.py`, web'de Bilgi Merkezi'nin tarih hesaplayıcısı için `apps/web/src/lib/is-gunu.ts`. Biri değişirse öteki de değişir; iki test dosyası aynı örnekleri kullanır.
- Takvimi olmayan ya da güz başlangıcı henüz yayımlanmamış bir yaz için madde 26 `yanlis` olur; gerekçe takvimin eksik olduğunu söyler. Komisyon takvimi yayımlayınca bu başvurular takvim sayfasında listelenir; "Yeniden denetle" ile NEEDS_FIX → AI_CHECK olur (kendiliğinden denetlenmez, Gemini kotası). Gerekçedeki "takvimi girince belge yeniden denetlenecek" ifadesi web'de tanınır (`MISSING_CALENDAR_TEXT`); değişirse iki yerde değişir.
- Tatil verisi şu an yalnızca yaz dönemine düşen bayramları içerir (kural belgesindeki liste). Dönem içi staj (EK-1A) kuralları eklendiğinde yıl boyu bütün resmî ve dinî bayramlar (Ramazan Bayramı, 1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs vb.) veriye eklenmeli.

### Madde 21: teslim zamanı
- Belgenin **yükleme zaman damgası** her yüklemede saklanır; bu madde onu kullanır.
- Onay tarihi yükleme tarihinden sonra olamaz; yükleme staj başlangıcından **en az 20 gün** önce olmalı.

### Madde 19, 20, 22: PDF yapı incelemesi
- PDF içindeki gömülü resimler çıkarılır; imza/kaşe kutusu bölgesine düşen ayrı bir resim varsa işaretlenir.
- Kaşe ve imza görüntülerinin algısal özeti (perceptual hash) saklanır; başka bir belgede birebir aynısı varsa yapıştırma şüphesi olarak işaretlenir.
- Bu özetler kişisel veri sayılır; yalnızca karşılaştırma için tutulur.
- Denetim servisi veritabanına yazmadığı için özetleri web uygulaması saklar ve denetim isteğiyle gönderir (`CheckContext.known_marks`); servis bu belgede işaretlere düşen resimlerin özetlerini cevapta döndürür. Aynı başvurunun düzeltilip yeniden yüklenen sürümleri gönderilmez.
- Hangi gömülü resmin hangi işarete (kaşe, imza) düştüğünü modelin bildirdiği konum (`box_2d`) belirler; sayfanın tamamını kaplayan resim taramadır, form üst bilgisindeki logo hiçbir işarete düşmez.
- Kesitler: model her işaretin yerini bildirir; o bölge çevresiyle birlikte 300 dpi PNG olarak kesilip ayrı bir çağrıyla (`judge_marks`) gönderilir. Model kesitte ıslaklığı ve "Resim olarak yapıştırılmamış" tanımının görsel koşullarını (düz renkli dikdörtgen zemin, keskin kenar, farklı çözünürlük) ayrı ayrı yanıtlar; koşullardan biri bile sağlanmıyorsa madde `yanlis`. Kural belgesinden sapılmaz (kullanıcı kararı, 18.12.2026).
- Birleştirme: model işaretin yokluğunu, ıslak olmadığını ya da yapıştırılmış göründüğünü söylerse **veya** PDF incelemesi işarete düşen ayrı bir resim ya da tekrar bulursa madde `yanlis`. PDF incelemesi modelin `yanlis` kararını `dogru`ya çeviremez.
- Algısal özet yeni bağımlılık olmadan PyMuPDF ile hesaplanır (dHash, 256 bit; `denetim/pdf/yapi.py`).

### Model
- Varsayılan sağlayıcı: **Gemini Flash** (Google AI Studio ücretsiz katmanı). Model adı `.env` içinde (`GEMINI_MODEL`); kodda sabit yazılmaz.
- Tüm model çağrıları tek bir sağlayıcı arayüzünden geçer (`VisionProvider.extract_fields()`, `judge()`, `judge_marks()`, `review_logbook()`, `judge_logbook_marks()`, `answer_question()`). Sağlayıcı `.env` ile seçilir (`VISION_PROVIDER=gemini|evren`). Kodun başka yerinde doğrudan model SDK'sı çağrılmaz.
- Ücretsiz katmanda gönderilen veriler sağlayıcı tarafından ürün geliştirmede kullanılabilir. Bu yüzden projede **yalnızca sahte belgeler** kullanılır; gerçek bir öğrencinin belgesi asla gönderilmez.
- Gerçek kullanımda hedef mimari yerel modeldir (komisyonun sistemiyle aynı: veriler kurum dışına çıkmaz). FO-06 ve kabul kriteri 8 (sağlayıcı yalnızca ayarla değişir) **EVREN** ile karşılanır; Ollama ertelendi (kullanıcı kararı, 24.12.2026).
- **EVREN (16. adım, rapor 16):** `denetim/model/evren.py`, `httpx2` ile doğrudan istek. Ayarlar: `EVREN_API_KEY`, `EVREN_BASE_URL`, `EVREN_MODEL` (`qwen3-vl-30b`), `EVREN_CHAT_MODEL` (`qwen3.8-flash-next`). Şemada bütün alanlar zorunlu gönderilir (yoksa model alanı atlıyor), defter 5'er sayfalık gruplarla gider, qwen3-vl kutuları x önce döndürür. Hesap başına en çok 8 eşzamanlı istek. İşaretler ayrı isteklerde ve çoğunluk oyuyla, alanlar formun satır sırasıyla sorulur (rapor 16b; belge başına 9-12 istek). Cevapları turdan tura değişir: ölçüm en az iki tur yapılır. Temiz belgede 1/5 ret, 33/41 yakalama: canlıda varsayılan Gemini kalır.
- **Gerçek belge kilidi (KVKK):** web `demo` alanını gönderir; demo dışı belge, sağlayıcı `REAL_DOCUMENT_PROVIDERS` listesinde (varsayılan boş) değilse modele gitmez (`denetim/kilit.py`, HTTP 451), başvuru komisyona elle inceleme için geçer. EVREN'in şartları (madde 4g) kişisel veri gönderilmesini yasaklar: EVREN bu listeye yazılmaz. Chatbot soruları kilidin dışındadır.
- Alan çıkarımında model her değeri **yazıldığı gibi** okur; düzeltmez, tamamlamaz, biçimlendirmez. Kaşeler iki yerde ayrı okunur: firma bölümü (`company_stamp`) ve İmza/Kaşe kutusu (`authority_stamp`). Talimat `denetim/model/istem.py` içindedir; metin değişirse `PROMPT_VERSION` artırılır.
- Mevcut model: `gemini-3.5-flash-lite` (`.env`; kullanıcı kararı, 18.12.2026). `gemini-3.8-flash` aynı belgeyi kusursuz okudu ama yoğunluk nedeniyle 135 sn sürdü (FO-07: en çok 60 sn); Flash-Lite 7,5 sn. Düşünme düzeyi `GEMINI_THINKING_LEVEL=LOW`, sayfalar JPEG olarak gönderilir. 503 (yoğunluk) ve 429 (istek sınırı) hatalarında artan aralıklarla 6 kez denenir; Google bekleme süresi önerirse ona uyulur.
- Ücretsiz katmanın istek sınırları vardır: istekler sıraya alınır, 429 hatasında bekleyip yeniden denenir, kota dolarsa öğrenciye "denetim sırada" durumu gösterilir.
- İki sağlayıcıyla karşılaştırma tablosu isteğe bağlıdır (kullanıcı kararı, 18.12.2026); değerlendirme raporunun JSON çıktısı buna hazırdır.

### Değerlendirme
- `test-data/ek1/etiketler.csv`: her satır `belge, madde, beklenen (dogru/yanlis)`.
- `test-data/ek1/belgeler.csv`: her belgenin yükleme zamanı (madde 21 bunu kullanır) ve kaynağı (`sentetik` ya da `gercek_tarama`). Değerlendirme raporu ıslaklık maddelerini (19, 20, 22) kaynağa göre ayrı gösterir: sentetik "ıslak" kaşe ve imzalar gerçek mürekkebin taklididir.
- Test seti `services/denetim/test_seti/` ile üretilir ve elle düzenlenmez; belge eklemek ya da değiştirmek için `test_seti/belgeler.py` değiştirilip `python -m test_seti` çalıştırılır. Üretim belirleyicidir (aynı girdi, aynı dosyalar). Bu küme **geliştirme kümesidir**: talimatlar bunun üzerinde denenir.
- **Sınama kümesi** `test-data/ek1/sinama/`: elle doldurulup taranmış sahte formlar (`kaynak` `gercek_tarama`). Taramalar üretilemediği için CSV'leri elle yazılır; "elle düzenlenmez" kuralının tek istisnasıdır. Talimat bu kümeye bakılarak değiştirilmez; sonucu ayrı raporlanır (`--kume sinama`).
- Bir değerlendirme komutu tüm test belgelerini denetler ve **madde bazında** doğruluk, yanlış pozitif ve yanlış negatif sayılarını raporlar. Sonuçlar `docs/raporlar/` altına yazılır.
- Etiketi olmayan madde değerlendirme dışında kalır (komisyonun uzlaşmadığı maddelerin dışarıda bırakılmasıyla aynı mantık).
- Komut: `python -m denetim.degerlendirme` (services/denetim içinde). Raporu `docs/raporlar/degerlendirme/<tarih>-<sağlayıcı>-<model>.md` ve `.json` olarak yazar: kabul kriteri 2, madde bazında yakalanan hata / yanlış red / kaçan hata, alan okuma doğruluğu (`alanlar.json`'a göre), belge başına süre (FO-07) ve farklar.
- Modelin okumaları `services/denetim/.cache/` altında önbelleğe alınır (commit edilmez); aynı belge, model ve talimat sürümü için ikinci kez istek gitmez. `--sadece-onbellek` hiç istek göndermeden raporu yeniden üretir; `--belge ek1_07.pdf` tek belgeyi çalıştırır; `--karsilastir onceki.json` madde sonuçlarını önceki raporla yan yana koyar; `--ad-eki` aynı gün yazılmış başka bir raporun üstüne yazmayı önler.

## Defter denetimi (12. adım)

- `POST /defter` (denetim servisi): iki model çağrısı. `review_logbook`: bütün sayfalar, sayfa türü, tarih, günlük özet, son sayfadaki video linki ve karekod, genel özet, teknolojiler. `judge_logbook_marks`: günlük sayfaların alt %30'unun 200 dpi kesitlerinde imza ve kaşe var mı (tek çağrıda 20+ sayfanın imzası güvenilir gözlenemedi; rapor 12).
- **Model gözlemler, kod karar verir** (`denetim/defter/karar.py`): günlük sayfa sayısı ≥ iş günü (kapak ve son sayfa sayılmaz), her günlük sayfada imza ve kaşe, son sayfada video linki ve karekod, link girilenle aynı, kopya sayfa (algısal özet, modelsiz). Kurallar GR-42 ve Bilgi Merkezi 14., 16. adımdan; yorumlar rapor 12'de.
- Talimatlar `denetim/defter/istem.py`; metin değişirse `LOGBOOK_PROMPT_VERSION` / `LOGBOOK_MARKS_PROMPT_VERSION` artar. Her sağlayıcı bu iki yöntemi de uygular.
- Sahte defterler `python -m test_seti.defter` ile üretilir, elle düzenlenmez. Demo defter sonuçları `prisma/demo-defter-sonuclari.ts`'e gömülüdür (yayında test-data yoktur); `etiketler.csv` ile aynı olduğu testle denetlenir.

## Chatbot (13. adım, rapor 13)

- **Model okur ve yazar, kod karar verir.** `POST /sohbet` (denetim servisi, `answer_question()`) modelin okumasını döndürür: `tur` (cevap / konu_disi / bilinmiyor / tarih_hesabi / basvuru_durumu), cevap, kaynak kimlikleri, hesap girdisi. Gösterilecek cevabı `src/lib/sohbet/karar.ts` seçer: kaynaksız ya da kaynakta geçmeyen tarihli cevap gösterilmez ve komisyona gider (GR-61, GR-62); tarih hesabı `planSummerInternship` ile (GR-62); konu dışına sabit metin (GR-63); başvuru durumu veritabanından, modele öğrencinin verisi gitmez (GR-67).
- Kaynaklar (GR-61): ayarlardan üretilen "Sistem kuralları" (madde 21, 26, başvuru dönemleri), Bilgi Merkezi, akademik takvim ve tatiller her soruda canlı okunur; yönerge, el kitabı ve komisyonun sayfası `knowledge_chunks`'tan (ilk veri `data/kaynaklar/*.md`); komisyonun doğruladığı cevaplar `chat_questions`'tan (GR-66). Çelişkide öncelik: sistem kuralları ve Bilgi Merkezi, komisyonun cevabı, komisyon sayfası, el kitabı, yönerge (talimatta yazılı).
- **Komisyon sayfası** (https://staj.civa.gen.tr/bilgi, rapor 17a): soru başlıklı parçaları Bilgi Merkezi'nin SSS bölümünde de görünür (`faqItems`). Sistemle çelişen bilgiler (ör. "10 gün önce"; madde 21 gereği 20 gün) ve bizde olmayan özellikler bilerek alınmadı.
- Talimat `denetim/sohbet/istem.py`; metin değişirse `CHAT_PROMPT_VERSION` artar. Chat'te en çok 2 deneme (öğrenci bekliyor); yoğunlukta "şu an yoğun", soru komisyona gitmez. Bağlam sınırı `CHAT_CONTEXT_CHARS` (Ollama'da düşürülür).
- Cevaplanamayan öğrenci sorusu `CHAT_UNANSWERED` üretir (GR-64). Komisyon `/komisyon/chatbot`'ta cevaplar, doğrular ya da düzeltir (GR-65); `CHAT_ANSWERED` payload'ı `sonuc` taşır. İncelenen cevap bilgi tabanına girer; "SSS'de göster" Bilgi Merkezi'nde listeler (GR-09). Günlük kota ayarlarda (`sohbet.kisi_gunluk`, `sohbet.birim_gunluk`).
- Değerlendirme: `npm run sohbet:degerlendir` (yalnızca yerel; her soru bir model isteği), rapor `docs/raporlar/degerlendirme/<tarih>-<sağlayıcı>-<model>-sohbet.md`.

## Bildirimler

Kanallar: **site içi** (her zaman açık), **e-posta**, **Telegram**. WhatsApp yapılmayacak.

- Durum değişikliği bir **olay** üretir; bildirim kodu durum değiştiren kodun içine yazılmaz.
- Bir bildirim servisi olaya göre şablonu seçer ve öğrencinin açtığı kanallara gönderir. Her kanal ayrı bir adaptördür (`InAppChannel`, `EmailChannel`, `TelegramChannel`).
- Gönderim arka planda yapılır; bir kanal hata verirse diğerleri etkilenmez ve hata loglanır.
- Telegram bağlama: öğrenci profilinde "Telegram'ı bağla" → bota tek kullanımlık kodlu bağlantı (`t.me/<bot>?start=<kod>`) → bot gelen `chat_id`'yi hesaba bağlar. Kod 15 dakikada geçersiz olur.
- Öğrenci profilinden e-posta ve Telegram'ı açıp kapatabilir.
- Danışman ve komisyon da bildirim alır (site içi + e-posta): danışmana "yeni staj aktarıldı", komisyona "yeni başvuru / itirazlı başvuru / düzeltilen başvuru / chatbot cevaplayamadı".
- Öğrenci bildirim olayları: başvuru alındı, denetim sonucu (yanlış maddeler ve gerekçeleriyle), komisyon onayı/reddi, staj bürosuna gönderildi, SGK hatırlatması (stajdan 3 gün önce), defter bekleniyor, sayfa reddi, staj onaylandı, danışmana aktarıldı, chatbot sorusu cevaplandı.
- **Uygulama (10. adım, rapor 10):** `changeStatus` aynı transaction'da `notification_events`'e (giden kutusu) bir olay yazar (`src/lib/bildirim/olay.ts`); `processEvents()` (`servis.ts`) olayı `after()` ile yanıttan sonra işler. Yarıda kalan olay giriş yapmış birinin bir sonraki sayfa açılışında toplanır. Durum dışı olaylar (`SGK_REMINDER`, `CHAT_ANSWERED`, `CHAT_UNANSWERED`) aynı yoldan üretilir: `emitEvent(tx, …)`. Yeni bir olay ya da geçiş için metin `sablonlar.ts`'e yazılır (saf fonksiyon, birim testli); yazılmazsa genel metin gider.
- `changeStatus` ile yapılan **her** geçiş öğrenciye site içi bildirim ve e-posta üretir (GR-70). Komisyon "yeni / itirazlı başvuru"yu, danışman aktarımı alır. Bildirim metni saklanır; gönderimler `notification_deliveries`'te (gönderildi / gönderilemedi / atlandı ve nedeni).
- Demo biriminde e-posta gönderilmez; gönderim "atlandı" kaydedilir ve `/bildirimler`'de e-postanın metni önizlenir. Demoda Telegram açıktır (ortak hesap: "başvurumu sıfırla" bağlantıyı kaldırır).
- Telegram: yayın botu webhook'la (`/api/telegram`, `TELEGRAM_WEBHOOK_SECRET`), geliştirme botu yerelde `npm run telegram:dinle` ile. Geliştirme makinesinin ağında Telegram'a IPv6 ile ulaşılamıyor: Telegram'a istek atan yerel süreçler `--dns-result-order=ipv4first` ile çalışır (betiklerde var; web sunucusu için `.claude/launch.json`'daki `web-ipv4`). PR önizlemeleri Vercel girişi istediği için Telegram'a açık değildir. Yalnızca öğrenci bağlar; bot engellenirse bağlantı kaldırılır.
- `olay.ts` `next/server`'ı içe aktarır: `changeStatus` düz Node betiklerinden (seed) çağrılamaz.
- **Durum çizelgesi (14. adım, rapor 14):** öğrencinin başvuru sayfasında ve komisyonun inceleme sayfasında bütün yol (`statusChart`, `src/lib/durum-cizelgesi.ts`): tamamlanan aşamalar o duruma son giriş tarihiyle, şu anki aşama "sıradaki iş" ipucuyla (`STATUS_HINTS`, `src/lib/durumlar.ts`; chatbot da kullanır), gelecek aşamalar yalnızca `takip.ts` kurallarıyla hesaplanabiliyorsa tahmini tarihli (SGK, başlangıç, defter). NEEDS_FIX yolda yoktur, döndüğü aşama işaretlenir; yurt dışında SGK yoktur; son aşama `gradedAt` ("Not girildi"). Yanında GR-71'in geçmişi ("Geçmiş") durur. Komisyon panelinde bütün aşamalar tek şeritte (`pipelineStages`) ve karar bekleyenler listesi (`decisionBadge`); her aşama süzülmüş listeye gider (rapor 14b).

## KVKK ve güvenlik

- **Gerçek öğrenci verisi kullanma ve commit etme.** `test-data/` içindeki her şey sahtedir.
- Belge yüklemeden önce açık rıza alınır; rıza kaydı (metin sürümü, tarih) saklanır.
- API anahtarları ve şifreler yalnızca `.env` içinde; `.env` commit edilmez, `.env.example` güncel tutulur.
- Öğrenci yalnızca kendi dosyalarına erişir; dosya URL'leri tahmin edilemez olmalı.
- Belge görüntüleme ve onay/red işlemleri loglanır.

## Staj bürosuna gönderim (11. adım)

- Onaylı başvurular seçilip tek Excel ekiyle gönderilir (GR-23). Excel bağımlılıksız yazılır (`src/lib/xlsx.ts`); sütunlar `src/lib/komisyon.ts` `OFFICE_COLUMNS`. **TC kimlik numarası toplanmaz.**
- Büro adresi ve yöntemi ayarlarda (`staj_burosu.eposta`, `staj_burosu.yontem`: `eposta` | `indir`). **Gerçek büro adresi seed'e, varsayılana ya da test verisine yazılmaz**; demoda `staj-burosu@example.com`.
- Her gönderim `office_dispatches`'e yazılır. Demoda ve "indir" yönteminde e-posta gitmez, gönderim geçerlidir; gerçek birimde e-posta gönderilemezse durumlar değişmez.
- Demoda dosya yüklenmez: onay belgesi için sahte PDF üretilir (`src/lib/sahte-pdf.ts`). Demo komisyon 12 sahte başvuruyu "Demo başvurularını yeniden kur" ile baştan kurar (`prisma/demo-basvurulari.ts`).

## Diğer kurallar

Kurallar ayarlar tablosundan okunur, kodda sabit yazılmaz.
- Yaz başvurusu 1 Haziran–15 Temmuz; dönem içi her ayın 10'una kadar (10'u dahil).
- Yaz stajı 20 iş günü (madde 26).
- Başvuru staj başlangıcından en az 20 gün önce (madde 21; formdaki ifade esas alınır).

## Arayüz

- Arayüz dili Türkçe. Kod, değişken ve tablo adları İngilizce; madde numaraları kuralların numaralarıyla aynı.
- Mobil uyumlu.
- **Görünüm (rapor 14b):** renkler `apps/web/src/app/globals.css` içindeki adlardan gelir, Tailwind'in hazır renkleri (teal, slate…) kullanılmaz: `brand` eylem, `wait` (sarı) bekleyen iş, `ok` (yeşil) tamam, `fix` (pembe) düzeltme, `ink` yazı, `navy` menü, `ground` zemin. İskelet `components/kabuk.tsx` (yan menü, telefonda alt menü), ortak parçalar `components/ui.tsx`. Açık sayfalar `src/app/(acik)/` altında.
- Kullanıcıya **"sen"** diye hitap edilir (KVKK metni ve staj bürosuna giden e-posta resmî kalır).
- **PWA (GR-73, 14. adım):** manifest ve simgeler Next'in metadata dosyalarıyla (`next/og` ile kodda çizilir, bağımlılıksız). `public/sw.js` yalnızca `/_next/static/`, `/simge/` ve çerezsiz alınmış `/cevrimdisi`'yi önbelleğe alır; sayfa gezintisi her zaman ağdan, ağ yoksa `/cevrimdisi`. **Oturumlu sayfa, API, sunucu eylemi, RSC ve belge önbelleğe alınmaz** (KVKK, ortak demo hesabı). Service worker yalnızca üretimde kaydolur; geliştirmede kayıtlı olanı ve önbelleği siler. Yerelde denemek için `.claude/launch.json`'da `web-prod` (`npm run start`, önce `next build`). Web push yok (Telegram var).
- Hata mesajı öğrenciye maddeyi ve gerekçeyi söyler: "Madde 7, firma telefonu: 612 1400 kısa numara; 10 haneli numara yazılmalı."

## Çalışma şekli

- **Git iş bölümü:** Her adım için Claude güncel `main`'den yeni bir dal açar, işi o dalda yapar ve değişiklikleri commit'e hazır hale getirir (`git add`). **Commit, push, PR açma ve merge kullanıcıdadır**; Claude bunları yapmaz, yalnızca commit başlığı/açıklaması ve PR başlığı/açıklaması yazar. Bir dalda tek commit tercih edilir.
- Commit ve PR metinlerine imza satırı (`Co-Authored-By: Claude …`, "Generated with Claude Code") eklenmez.
- Commit mesajı Türkçe ve numaralı: `M26: iş günü hesaplayıcı` veya `GR-23: staj bürosuna toplu e-posta`.
- Büyük bir değişiklikten önce planı yaz ve onay bekle.
- Her aşamanın sonunda `docs/raporlar/` altına kısa rapor: ne yapıldı, hangi maddeler/gereksinimler karşılandı, ne kaldı.
- Yeni bağımlılık eklemeden önce sor.
- Kural doğrulayıcılarının her biri için, kural belgesindeki doğru/yanlış örnekleriyle birim testi yaz (ör. `202313709045` doğru, `201213709045` yanlış).

## Geliştirme sırası (MVP)

Her adımın raporu `docs/raporlar/` altındadır.

1. ✅ Repo iskeleti: `apps/web` ve `services/denetim` çalışır halde, boş bir sayfa Vercel'de yayında (yayın erkenden test edilir)
2. ✅ Kural doğrulayıcıları ve ortak tanımlar (saf fonksiyonlar + birim testleri; model gerekmez)
3. ✅ Akademik takvim ve tatil verisi, iş günü hesaplayıcı (madde 26)
4. ✅ Sahte EK-1 test seti ve `etiketler.csv`
5. ✅ Alan çıkarımı (görsel dil modeli) ve değerlendirme komutu
6. ✅ Model ve PDF maddeleri (0, 9, 10, 19, 20, 22, 25)
7. ✅ Veritabanı şeması, roller, giriş, demo hesapları
8. ✅ Staj Bilgi Merkezi
9. ✅ Başvuru ve denetim entegrasyonu
10. ✅ Bildirimler: site içi + e-posta, ardından Telegram (yayın botunun webhook'u yayından sonra kurulur)
11. ✅ Komisyon paneli ve toplu e-posta
12. ✅ Defter, sicil fişi, danışmana aktarım
13. ✅ Chatbot
14. ✅ Durum çizelgesi, PWA ve yayın kontrolü (canlıda uçtan uca deneme ve PWA doğrulaması 21.12.2026; rapor 14)
    Arayüz yenileme (rapor 14b): ✅
15. Zorunlu eksikler: ✅ GR-80 (akademik takvim, tatiller, sınav haftaları panelden; komisyon onayı; rapor 15a), ✅ GR-81 (evrak şablonu sürümleri; pasif sürüm reddedilir, madde 25) ve GR-82 (kontrol maddelerini panelden açma, kapatma, düzenleme; rapor 15b)
16. ✅ EVREN sağlayıcısı (FO-06, kabul kriteri 8) ve gerçek belge kilidi (rapor 16); yanlış retlerin azaltılması (rapor 16b). Ollama ertelendi
17. ✅ 17a: komisyonun soru-cevap sayfası (GR-09, GR-61; rapor 17a). Zaman kalırsa: GitHub Actions CI; chatbot cevabına geri bildirim
18. Sunumdan önce son kısa yayın kontrolü
