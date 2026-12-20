# Aşama 12: Defter, sicil fişi ve danışmana aktarım

Tarih: 21.12.2026 · Geliştirme sırası adımı: 12 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Staj bitince öğrencinin defterini tek PDF olarak (GR-40) ve video bağlantısını (GR-44) yüklemesi; yapay zekânın defteri özetlemesi (GR-41) ve kontrol etmesi (GR-42); komisyonun sayfa reddetmesi (GR-43), sicil fişini yüklemesi (GR-45), stajı onaylayıp toplu olarak danışmana aktarması (GR-50, GR-52); arşiv (GR-46); danışmanın "not girildi" demesi ve listeyi Excel'e alması (GR-51, GR-53). Kabul kriteri 5: 20 sayfalık sahte defterin özeti ve imzası eksik sayfaların sayfa numarasıyla gösterilmesi.

## Kararlar (kullanıcıyla, 20–21.12.2026)

| No | Konu | Karar |
|---|---|---|
| 1 | Sayfa sayısı | Kapak ve son sayfa sayılmadan günlük sayfa sayısı iş günü sayısına **eşit ya da fazla** (Bilgi Merkezi 14. adım: "her iş günü için en az bir sayfa"). |
| 2 | Yapay zekânın etkisi | Defter kendiliğinden reddedilmez; sonuç komisyona ve öğrenciye uyarı olarak gösterilir, kararı komisyon verir (GR-43). Öğrenci incelemedeyken düzeltilmiş defteri yeniden yükleyebilir. |
| 3 | Sayfa reddinden sonra | Öğrenci defterin **tamamını** yeniden yükler (GR-40: tek PDF); yapay zekâ yeniden çalışır. |
| 4 | Video | Geçerli http(s) bağlantısı aranır; en az 10 dakika olduğunu komisyon izleyerek denetler. Son sayfadan okunan link girilen linkle karşılaştırılır. |
| 5 | Sicil fişi | Yalnızca komisyon görür; öğrenci "alındı" bilgisini görür (belge ucu öğrenciye kapalı). |
| 6 | Onay ve aktarım | "Stajı onayla" tek tek (defter kabul, video, sicil fişi tamam); "Danışmana aktar" toplu (onaylı stajlar). |
| 7 | Not girildi | Aktarım TRANSFERRED yapar; danışmanın "not girildi" işareti `gradedAt` alanını doldurur ve öğrenciye bildirim gider, durum değişmez. GRADE_PENDING enum'da kalır, kullanılmaz; demo kaydı TRANSFERRED + not girildi yapıldı. |
| 8 | Yükleme boyutu | 4 MB sınırı kalır (Vercel); öğrenciye "150 dpi, gri tonlama" denir. |
| 9 | Sahte defterler | `python -m test_seti.defter` üç defter üretir; demo öğrencisi bunlardan seçer. Komisyon demosundaki 6 başvurunun defter sonuçları etiketlerden kurulan sabit sonuçlardır. |
| 10 | Demoda deftere ulaşma | Günlük geçişlere "bitiş tarihi geçti → LOGBOOK_PENDING" eklendi; geçmiş tarihli stajda SGK işareti başvuruyu aynı anda "Stajda" ve "Defter bekleniyor"a götürür. GR-47 (sayaç, iyi olur) kapsam dışı. |
| — | İmza ve kaşe için kesit (21.12.2026) | Tek çağrıda 22 sayfa birlikte gönderilince model eksik imza ve kaşeleri göremedi (aşağıda). Günlük sayfaların alt %30'u 200 dpi kesilip **ikinci bir çağrıda** yalnızca "imza var mı, kaşe var mı" diye sorulur (EK-1'deki kesit yaklaşımı). Varsayım: imza ve kaşe sayfanın alt kısmındadır; başka yere atılmışsa "eksik" görünebilir (uyarı, karar komisyonda). |

## Yapılanlar

### Denetim servisi (`services/denetim/denetim/defter/`)

- `POST /defter` (API anahtarı): istek JSON, PDF base64, bağlam `is_gunu`, `video_linki`. En çok 40 sayfa, 8 MB.
- İki model çağrısı (`VisionProvider`'a eklendi; Ollama da sunumdan önce uygulamalı):
  - `review_logbook(pages)`: bütün sayfalar 150 dpi; sayfa türü (kapak, günlük, son sayfa, diğer), yazılı tarih, günlük özet, son sayfadaki video linki ve karekod, genel özet, teknolojiler. Talimat `defter/istem.py` (`LOGBOOK_PROMPT_VERSION`).
  - `judge_logbook_marks(crops)`: günlük sayfaların alt kesitleri 200 dpi; imza ve kaşe var mı (`LOGBOOK_MARKS_PROMPT_VERSION`).
- Kod kararları (`defter/karar.py`, saf): sayfa sayısı, imzası ve kaşesi olmayan sayfalar, son sayfada link ve karekod, link eşleşmesi (normalleştirilerek), kopya sayfa. Kopya sayfa modelsizdir: sayfa gövdesinin algısal özeti (dHash, 10. adımdaki kod); farklı sayfalar arasında en az 18 bit, kopyada 0; eşik 6.
- Sonuç `kontroller` listesi: her biri `dogru` / `yanlis` / `bilinmiyor`, gerekçe ve sayfa numaraları.

### Test seti (`services/denetim/test_seti/defter.py`, `test-data/defter/`)

| Defter | Sayfa | Bilinçli hatalar |
|---|---|---|
| defter_01 | 22 | yok (kapak, 20 günlük sayfa, son sayfada link ve karekod) |
| defter_02 | 22 | 6. ve 13. sayfada imza yok, 18. sayfada kaşe yok |
| defter_03 | 21 | 19 günlük sayfa, 10. sayfa 9. sayfanın kopyası, son sayfada karekod yok |

Kişi, firma ve link uydurmadır (Deniz Demo, Kurgu Yazılım A.Ş., 03.08–28.08.2026). Karekod gerçek QR değil, ona benzeyen bir desendir. Islak imza ve kaşe EK-1 test setindeki çizimlerle aynıdır (gerçek mürekkebin taklidi). Defterler 1,2–1,3 MB.

### Web

- Migration `defter_ve_aktarim`: `internships.rejectedPages`, `logbookAcceptedAt`, `gradedAt`, `gradedById`; `logbook_checks`; `demo_samples.kind`; olay türü `GRADE_ENTERED`.
- `src/lib/defter-denetimi.ts`: `/defter` çağrısı `after()` ile arka planda; sonuç `logbook_checks`'e, hata belgeye yazılır; "yeniden denet".
- `src/lib/defter-kurallari.ts` (saf, testli): sayfa listesi ayrıştırma ("3, 5-7"), video linki, sayfa reddi, staj onayı ve aktarım koşulları, not girildi, danışman Excel'i.
- `src/lib/takip.ts`: IN_INTERNSHIP → LOGBOOK_PENDING (bitişin ertesi günü); cron bu durumu da izler.
- Eylemler `src/app/eylemler/defter.ts`: defter yükle / demoda örnek seç, yeniden denet, sayfa reddi, defter kabul, sicil fişi yükle / demoda sahte sicil fişi, stajı onayla, toplu aktar, not girildi. Hepsi denetim kaydına yazılır.
- Ekranlar:
  - Öğrenci: "Staj defteri ve video" bölümü (yükleme, reddedilen sayfalar, yapay zekâ özeti ve kontrolleri, gün gün tablo). Tamamlanmış staj artık kendi özetiyle görünür; yeni başvuru formu altındadır.
  - Komisyon inceleme: defter kartı (önerilen red sayfaları yapay zekânın eksik bulduklarıyla dolu gelir), sicil fişi kartı, "Stajı onayla".
  - Komisyon listesi: "Defter incelemede", "Sicil fişi bekleniyor", "Danışmana aktarılacak" (seçimli toplu aktarım), "Danışmana aktarıldı" filtreleri; ana sayfada üç yeni sayaç.
  - `/komisyon/arsiv` (GR-46): yıl, ad, numara, firma.
  - Danışman: "Not girildi" düğmesi, not bekleyen sayısı, Excel (GR-53, `/api/danisman/excel`).
- Bildirimler: sayfa reddi metni "defterin tamamını yeniden yükleyin" der; "Danışmanınız staj notunuzu girdi".
- Demo: 3 sahte defter örneği; komisyon demosuna 6 yeni başvuru (2 defter incelemede, 2 sicil fişi bekleyen, 2 aktarılacak). Sabit defter sonuçları `prisma/demo-defter-sonuclari.ts`'te (yayında test-data olmadığı için koda gömülü; `etiketler.csv` ile aynı olduğu testle denetlenir).

## Değerlendirme (Gemini, kabul kriteri 5)

`docs/raporlar/degerlendirme/2026-12-20-gemini-gemini-3.5-flash-lite-defter.json`. Model `gemini-3.5-flash-lite`, düşünme LOW.

| Yöntem | defter_01 | defter_02 | defter_03 | Süre (defter başına) |
|---|---|---|---|---|
| Tek çağrı (sayfa gözlemleri dahil) | 7/7 | 5/7: eksik imza (6, 13) ve kaşe (18) görülmedi | 7/7 | 13–14 sn, 1 istek |
| İki çağrı (alt kesitlerde imza/kaşe) | 7/7 | 7/7 | 7/7 | 17–19 sn, 2 istek |

İkinci çağrıda 21 kontrolün 21'i etiketle aynı; eksik imza ve kaşeler sayfa numarasıyla doğru. Kesit talimatı genel kaldı, test defterlerine özgü ipucu eklenmedi. Sınır: bu üç defter tek bir şablonla üretildi; gerçek taramalarda imza yeri, el yazısı ve tarama kalitesi farklıdır.

## Doğrulama

- Servis: `pytest` 466 test (yeni: kod kararları, etiketler, link normalleştirme, kesitler, sayfa sınırı, `POST /defter` sahte sağlayıcıyla).
- Web: `vitest` 222 test, `eslint`, `tsc`, `next build` temiz.
- Tarayıcıda (yerel):
  - Komisyon: defter_02'li başvuruda kontroller doğru, red alanına 6, 13, 18 önerildi, sayfa reddi → LOGBOOK_PENDING. Temiz defterli başvuruda kabul → örnek sicil fişi → onay → APPROVED. "Danışmana aktarılacak"tan 3 staj toplu aktarıldı. Arşivde yıl ve firmaya göre arama.
  - Danışman: aktarılanlar ve bildirimleri; "Not girildi"; Excel indirme geçerli .xlsx.
  - Öğrenci (gerçek denetim servisi ve Gemini, 2 istek): SGK işareti başvuruyu "Defter bekleniyor"a götürdü; defter_02 seçildi; yaklaşık 26 sn sonra özet, teknolojiler, gün gün tablo ve "İmzası olmayan sayfalar: 6, 13", "Kaşesi olmayan sayfalar: 18".
- Doğrulamada bulunup düzeltilenler: build'de demo eyleminin çalışma anında `test-data`'dan okuduğu ortaya çıktı (yayında yok); sabit sonuçlar koda alındı. Defter aşamasında başlıkta "onaylı" etiketi görünüyordu; yükleme tarihi kaydın oluşturulma anıydı.

## Yayına alma (kullanıcıda)

1. Neon: `npm run db:deploy` ve `npm run db:seed` (doğrudan adresle; `Read-Host` sorunca yapıştırın). Seed 3 sahte defteri (yaklaşık 4 MB) ve 6 yeni demo başvurusunu kurar.
2. Render: denetim servisi `main`'den yeniden kurulur (`POST /defter`); ortam değişkeni değişmedi.
3. Vercel: yeni ortam değişkeni yok.

## Bilinen sınırlar ve kalanlar

- İmza ve kaşe kesiti sayfanın alt %30'u; imzası başka yerde olan defterde yanlış uyarı çıkabilir.
- Kopya sayfa yalnızca birebir aynı taramayı yakalar; aynı sayfanın yeniden taranmış fotokopisi kaçabilir.
- Videonun süresi ve içeriği doğrulanmaz; karekodun gerçekten linke gittiği okunmaz (yalnızca var olup olmadığı).
- 4 MB yükleme sınırı; doğrudan depolamaya yükleme yok.
- GR-47 (teslim sayacı) yapılmadı; teslim süresi kaynaklarda çelişiyor (GEREKSINIMLER, hocaya sorulacaklar).
- Ollama sağlayıcısı sunumdan önce `review_logbook` ve `judge_logbook_marks`'ı da uygulamalı.
