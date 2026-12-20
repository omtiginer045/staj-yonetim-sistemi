# Aşama 13: Staj soru-cevap chatbot'u

Tarih: 20.12.2026 · Geliştirme sırası adımı: 13 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Her sayfada sağ altta açılan bir staj asistanı (GR-60). Asistan yalnızca yönerge, el kitabı, Bilgi Merkezi, akademik takvim ve tatillerden cevap verir (GR-61). Tarih uydurmaz, tarihi takvimden hesaplar (GR-62). Staj dışı soruları reddeder (GR-63). Cevaplayamadığı soruyu komisyona iletir ve komisyon cevaplayınca öğrenciye bildirim gider (GR-64). Komisyon yapay zekânın cevaplarını doğrular ya da düzeltir (GR-65). Doğrulanan cevaplar bilgi tabanına girer (GR-66). Öğrenci kendi başvuru durumunu da sorabilir (GR-67). Ayrıca kabul kriteri 6 ve SSS (GR-09, iyi olur) bu adımda yapıldı.

Tasarım: `docs/superpowers/specs/2026-12-20-chatbot-design.md`.

## Kararlar (kullanıcıyla, 20.12.2026: "önerilerle onayla")

| No | Konu | Karar |
|---|---|---|
| 1 | Model çağrısı | Denetim servisinde `POST /sohbet`; sağlayıcı arayüzüne `answer_question()` eklendi. Böylece model SDK'sı tek yerden çağrılmaya devam eder ve Ollama'ya geçiş chatbot'u da kapsar. Chat için en çok 2 deneme ve en çok 4 sn bekleme var; servis yoğunsa öğrenci "şu an yoğun" mesajını görür, soru komisyona gitmez. Panel açılınca `/health` çağrılır ve Render'daki servis uyanır. |
| 2 | Yönerge ve el kitabı | PDF'lerin ikisi de metin PDF'i çıktı (yönerge 3 sayfa, el kitabı 16 sayfalık sunum). Metin PyMuPDF ile çıkarılıp elle gözden geçirildi ve `data/kaynaklar/yonerge.md` ile `el_kitabi.md`'ye yazıldı. Her "## başlık (s. N)" bir parçadır: yönergede 10, el kitabında 12 parça var. Seed bu parçaları birim bazında `knowledge_chunks`'a yazar; çalışma anında `data/` okunmaz. |
| 3 | Bağlam | Parçalar kelime köküyle puanlanır (ilk beş harf, Türkçe karakterler katlanır; ek bağımlılık yok) ve `CHAT_CONTEXT_CHARS` sınırına kadar gönderilir (varsayılan 60 000). Demo biriminin bütün kaynakları 51 parça, yaklaşık 29 000 karakter (7–8 bin token) olduğu için Gemini'ye hepsi gider. "Sistem kuralları" ve "takvimdeki yıllar" parçaları her soruda gider. Aynı sohbetin 30 dakika içindeki son 2 turu da eklenir; başvuru durumu cevapları kişisel veri taşıdığı için eklenmez. |
| 4 | Kim kullanır | Düğme her sayfada görünür. Giriş yapmış her rol soru sorabilir, ama yalnızca öğrencinin cevaplanamayan sorusu komisyona iletilir. Girişsiz ziyaretçi giriş ve demo çağrısı görür. |
| 5 | Kota | Ayarlarda `sohbet.kisi_gunluk` 30, `sohbet.birim_gunluk` 500; demo biriminde 200. Gün Türkiye saatine göre sayılır. |
| 6 | Bildirim | Yeni enum değeri yok. `CHAT_ANSWERED` payload'ına `sonuc` (`cevaplandi` / `dogrulandi` / `duzeltildi`) ve cevap eklendi; bildirimin bağlantısı `/ogrenci/sorularim`. `CHAT_UNANSWERED` bildiriminin bağlantısı `/komisyon/chatbot`. |
| 7 | Ölçüm | Elle yazılmış 22 sahte soru (`test-data/sohbet/sorular.csv`). `npm run sohbet:degerlendir` bunları bir kez çalıştırdı (22 istek). |
| 8 | SSS (GR-09) | Komisyon doğruladığı cevaba "SSS'de göster" işareti koyabilir; bu cevaplar Bilgi Merkezi'nin "Sık sorulan sorular" bölümünde listelenir. |

Uygulamada verilen karar:

- **Kaynak önceliği:** kaynaklar birbiriyle çelişiyor. El kitabı "1 gün fazla olsa da olur" ve "en geç 15 gün önce" diyor, yönerge "en az 10 gün önce" diyor. Denetim kuralları ise madde 26'da tam 20 iş günü, madde 21'de en az 20 gün önce istiyor. CLAUDE.md'ye göre çelişkide denetim kuralları kazanır. Bu yüzden ayarlardan bir "Sistem kuralları" parçası üretilir (başvuru dönemleri, madde 21 ve 26). Talimattaki öncelik sırası: sistem kuralları ve Bilgi Merkezi, sonra komisyonun cevapları, sonra el kitabı, en son yönerge. Demo seed'deki düzeltilmiş örnek cevap da bu çelişkiyi gösteriyor ("1 gün fazla" → "tam 20 iş günü").

## İlke: model okur ve yazar, kod karar verir

Model her soruda şu yapıyı döndürür: `{ tur, cevap, kaynaklar, hesap }`. Öğrenciye neyin gösterileceğine `src/lib/sohbet/karar.ts` karar verir (saf ve testli):

| Tür | Kod | Gereksinim |
|---|---|---|
| `cevap` | Cevap ve kaynak bağlantıları gösterilir. Önce iki denetim yapılır. **Tarih denetimi:** cevaptaki her tarih gönderilen parçalarda geçmeli; geçmeyen varsa cevap gösterilmez ve soru komisyona gider. **Kaynak denetimi:** kaynak göstermeyen cevap da komisyona gider. | GR-61, GR-62 |
| `tarih_hesabi` | Model yalnızca başlangıç tarihini ve cumartesi bilgisini okur. Bitiş tarihi, bayramlar ve uyarılar `planSummerInternship` ile hesaplanır (Bilgi Merkezi'nin hesaplayıcısıyla aynı fonksiyon). Takvimi olmayan yılda hesaplayıcının uyarısı aynen gösterilir. | GR-62 |
| `konu_disi` | Sabit metin. | GR-63 |
| `bilinmiyor` | "Kaynaklarda bulamadım, komisyona ilettim." Aynı transaction'da `CHAT_UNANSWERED` olayı üretilir. | GR-64 |
| `basvuru_durumu` | Cevap veritabanından kurulur: durum, ipucu, düzeltme bekleyen maddeler, Bilgi Merkezi adımı. Modele öğrencinin verisi gitmez. | GR-67 |

Her soru `chat_questions`'a yazılır: soru, gösterilen cevap, modelin yazdığı cevap, kodun gerekçesi, kaynaklar, sağlayıcı, model, talimat sürümü ve süre (FO-10).

## Yapılanlar

### Denetim servisi (`services/denetim/denetim/sohbet/`)

- `POST /sohbet` (API anahtarıyla). İstekte soru, en çok 400 parça, en çok 4 geçmiş tur ve bugünün tarihi gelir. Cevapta, modelin uydurduğu kaynak kimlikleri atılır.
- Talimat `istem.py` içinde (`CHAT_PROMPT_VERSION` 1), şema `sema.py` içinde (`ChatReading`; önce kaynaklar, sonra tür, sonra cevap).
- `VisionProvider.answer_question(prompt)` eklendi; Gemini'de yalnızca metin gönderilir ve yapılandırılmış JSON alınır. `_generate` artık deneme sayısını ve en uzun beklemeyi parametre olarak alıyor; denetim ve defter için değerler değişmedi.

### Web

- **Migration `sohbet`:**
  - `knowledge_chunks` tablosu: kaynak (`YONERGE`, `EL_KITABI`), başlık, sayfa, metin.
  - `chat_questions` tablosu: cevap türü `ChatOutcome` (`ANSWERED`, `OFF_TOPIC`, `UNKNOWN`, `CALCULATION`, `STATUS`, `ERROR`); inceleme durumu `ChatReview` (`PENDING`, `VERIFIED`, `CORRECTED`, `ANSWERED`, `DISMISSED`); bilgi tabanı ve SSS işaretleri.
- **`src/lib/sohbet/`:**

  | Dosya | Ne yapar |
  |---|---|
  | `kaynak-metni.ts` | Markdown'ı parçalara ayırır |
  | `metin.ts` | Metni katlar, kök çıkarır |
  | `parcalar.ts` | Kurallar, adımlar, evraklar, duyurular, takvim, tatiller, yönerge, el kitabı ve komisyon cevaplarından parça üretir |
  | `secim.ts` | Parçaları puanlayıp bütçeye göre seçer |
  | `tarihler.ts` | Tarih denetimi (GG.AA.YYYY, ISO ve "3 Ağustos 2026" biçimleri; yılsız "1 Haziran") |
  | `karar.ts` | Kararlar ve metinler |
  | `istemci.ts` | `POST /sohbet` çağrısı ve servisi uyandırma |
  | `veri.ts` | Parçaları, geçmişi, kotayı ve başvuru durumunu okur |
  | `sor.ts` | Soruyu baştan sona işler (kaydetmez; değerlendirme betiği de kullanır) |

- **Eylemler** (`src/app/eylemler/sohbet.ts`):
  - `soruSor`: kota denetimi, kayıt ve `CHAT_UNANSWERED` olayı.
  - `sohbetGecmisi`: son 10 soru; servisi de uyandırır.
  - `soruIncele` (komisyon): doğrula, düzelt, cevapla, gerek yok, bilgi tabanında kaydet, bilgi tabanından çıkar. Her biri `audit_logs`'a yazılır; öğrencinin sorusuysa `CHAT_ANSWERED` olayı üretilir.
- **Ekranlar:**
  - **Sohbet paneli** (`src/components/sohbet/`, layout'ta): geniş ekranda sağ altta kart, telefonda tam ekran. Kaynak etiketleri Bilgi Merkezi bölümüne ya da PDF sayfasına (`#page=N`) gider. Cevap beklenirken "yazıyor…" görünür. Panelde "kişisel bilgi yazmayın" notu var; Escape paneli kapatır.
  - **`/komisyon/chatbot`:** "Cevaplanamayan", "İncelenmemiş cevaplar", "Konu dışı", "Bilgi tabanı" ve "Bütün sorular" listeleri, her birinin sayısıyla. Her soruda modelin yazıp gösterilmeyen cevabı ve kodun gerekçesi de görünür. Komisyon bilgi tabanına girecek soru metnini düzenleyebilir; öğrencinin yazdığı kişisel bilgi böylece çıkarılır. Komisyon ana sayfasına "Chatbot: cevaplanamayan soru" sayacı eklendi; üst çubukta "Chatbot" bağlantısı var.
  - **`/ogrenci/sorularim`:** öğrencinin soruları ve komisyonun cevapları. Üst çubukta "Sorularım" bağlantısı var.
  - **Bilgi Merkezi:** "Sık sorulan sorular" bölümü (GR-09).
- **Demo:**
  - Seed sabit metinli 5 örnek soru kurar (doğrulanmış, düzeltilmiş, incelenmemiş, cevaplanamayan, konu dışı) ve demo komisyona bir bildirim yazar. Bunun için Gemini'ye istek gitmez.
  - "Başvurumu sıfırla" ziyaretçinin sorularını siler; seed örneklerini (`provider = "demo"`) bırakır. `demo:reset` hepsini baştan kurar.
- **Ayarlar ve ortam:** iki kota ayarı eklendi; `.env.example`'a isteğe bağlı `CHAT_CONTEXT_CHARS` eklendi.

## Değerlendirme (kabul kriteri 6)

Rapor: `docs/raporlar/degerlendirme/2026-12-20-gemini-gemini-3.5-flash-lite-sohbet.md` (ve `.json`). Model `gemini-3.5-flash-lite`, düşünme LOW, kaynaklar demo biriminin içeriği.

| Beklenen | Doğru |
|---|---|
| Kaynaktan cevap | 12/12 (12'sinde beklenen bilgi cevapta geçiyor) |
| Konu dışı (e-posta, kod yardımı, hava durumu) | 3/3 |
| Bilinmiyor (2029 güzü, 2030 bayramı, yıllık izin) | 3/3 |
| Tarih hesabı (03.08 → 28.08.2026; cumartesi dahil 20.07 → 11.08.2026) | 2/2 |
| Başvuru durumu | 2/2 |

Toplam 22/22 doğru. Süre ortanca 2,0 sn, en uzun 4,6 sn. Tarih denetimi bu çalıştırmada hiç devreye girmedi (model tarih uydurmadı); birim testleri uydurma tarihi yakaladığını gösteriyor.

**Sınırlar:**
- Soru seti küçük ve sahte.
- Etiketleri bu raporun yazarı yazdı; sorular talimata bakılarak seçilmedi.
- Talimat bu sete göre değiştirilmedi.
- "İçerik" sütunu yalnızca bir anahtar ifadenin cevapta geçip geçmediğine bakar.

## Doğrulama

- **Servis:** `pytest` 480 test. Yeni testler: istem kurma, `POST /sohbet` (anahtar, uydurma kaynak, hesap isteği, geçmiş, 503/502, geçersiz istekler), Gemini'nin chat yeniden deneme sınırı.
- **Web:** `vitest` 17 dosya, 246 test. Yeni testler: kaynak metni (iki gerçek dosya dahil), katlama ve kök, parçalar, seçim ve bütçe, tarih denetimi, kararlar, tarih hesabı ve başvuru durumu metinleri, chatbot bildirim metinleri. `eslint`, `tsc`, `next build` (`DATABASE_URL` boşken) temiz.
- **Tarayıcıda (yerel, gerçek denetim servisi ve Gemini):**
  - Demo öğrenci kaynaklı bir soru sordu: 4 sn'de iki kaynak bağlantısıyla cevap geldi.
  - 2028 güzünü sordu: "bulamadım, komisyona ilettim" cevabı geldi ve demo komisyona bildirim düştü.
  - Tarih hesabı ve başvuru durumu kodla cevaplandı.
  - Demo komisyon `/komisyon/chatbot`'ta soruyu cevapladı: soru bilgi tabanına girdi, öğrenciye "Sorunuz cevaplandı" bildirimi gitti (`/ogrenci/sorularim`).
  - Aynı soru yeniden sorulunca "Komisyonun cevabı" kaynağıyla cevaplandı (GR-66).
  - 375 px genişlikte panel tam ekran açıldı. Konsolda ve sunucuda hata yok.
  - Ardından `demo:reset` çalıştırıldı.
- Gemini'ye bu adımda giden istekler: tarayıcıda 5, değerlendirmede 23 (bir deneme ve 22 soru).

## Yayına alma (kullanıcıda)

1. **Merge'ten önce, Neon'a migration.** Önce adresi isteyen satırı çalıştırın. Tırnak içindeki metin yalnızca sorudur; Enter'dan sonra Neon'un doğrudan (pooler'sız) adresini yapıştırıp yeniden Enter'a basın:

   ```powershell
   $env:DATABASE_URL = Read-Host "Neon adresi"
   ```
   ```powershell
   npm run db:deploy
   ```
   ```powershell
   Remove-Item Env:DATABASE_URL
   ```
2. **Render:** `main`'den yeniden kurulan denetim servisi `POST /sohbet`'i getirir. Vercel'deki yeni sürüm Render'dan önce yayına çıkarsa, Render güncellenene kadar chatbot "şu an yoğun" der. Ortam değişkeni değişmedi.
3. **Merge ve yayından sonra, seed** (`apps/web` içinde; yönerge ve el kitabı parçaları, kota ayarları, demo soruları). Adres satırı yine aynı şekilde çalışır: tırnak içi yalnızca sorudur, değeri Enter'dan sonra yapıştırırsınız.

   ```powershell
   $env:DATABASE_URL = Read-Host "Neon adresi"
   ```
   ```powershell
   npm run db:seed
   ```
   ```powershell
   Remove-Item Env:DATABASE_URL
   ```

   Seed çıktısında `chatbot kaynağı: 22 parça` görünmeli. Seed çalışmadan da chatbot çalışır, ama yönerge ve el kitabı kaynaklarda yer almaz.
4. **Vercel:** yeni bir ortam değişkeni zorunlu değil; `CHAT_CONTEXT_CHARS` isteğe bağlı.

## Bilinen sınırlar ve kalanlar

- **Ollama:** `answer_question` yöntemi, sağlayıcının tamamıyla birlikte sunumdan önce yazılacak. Chatbot yalnızca metin istediği için makinedeki `llama3` yeterli olur. Küçük bağlam için `CHAT_CONTEXT_CHARS` düşürülür.
- **Kaynak çelişkileri:** defterin elle mi bilgisayarla mı yazılacağı (yönerge: mürekkepli kalem, el kitabı: 12 punto yazı tipi) gibi çelişkili konularda model iki kaynağı birlikte aktarabiliyor. Hangisinin geçerli olduğu GEREKSINIMLER.md'de hocaya sorulacaklar arasında. Komisyon bu tür cevapları düzeltip bilgi tabanına ekleyebilir.
- **Kaynak metni panelden düzenlenmiyor:** yönerge veya el kitabının yeni sürümü için `data/kaynaklar/*.md` güncellenir ve seed çalıştırılır. Ayarlardaki PDF adresi değişse bile metin kendiliğinden değişmez.
- **Tarih denetiminin kapsamı:** yalnızca gün içeren tarihleri yakalar; "Eylül 2027" gibi gün içermeyen ifadeleri yakalamaz.
- **Ortak demo hesabı:** demo öğrencinin soruları, aynı hesabı kullanan bütün ziyaretçilere görünür (başvurularda da durum aynı). "Başvurumu sıfırla" bu soruları siler.
- **Kotalar panelden düzenlenmiyor:** değerler ayarlar tablosunda duruyor; düzenleme ekranı GR-80 ile birlikte yapılabilir.
- **Akış hâlinde cevap ve gömme ile arama yapılmadı:** kaynak küçük olduğu için şimdilik gerekmiyor.
- **Sonraki adım:** 14, durum çizelgesi ve son yayın.
