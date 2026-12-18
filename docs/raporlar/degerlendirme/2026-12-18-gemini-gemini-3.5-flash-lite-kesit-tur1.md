# Değerlendirme: gemini / gemini-3.5-flash-lite

Tarih: 18.12.2026 · Küme: geliştirme (sentetik, test_seti ile üretilir) · Talimat sürümü: çıkarım 1, karar 2, kesit 1 · Denetlenen belge: 24 · Okunamayan: 0 · Önbellekten: 2

> Kapsam: kural maddeleri (model okur, kod karar verir), model maddeleri (0, 9, 10, 25) ve model + PDF incelemesi maddeleri (19, 20, 22). Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli; belge EK-1A tanınırsa diğer maddeler denetlenmez).

## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)

| Ölçüt | Sonuç | Hedef | Durum |
|---|---|---|---|
| Yakalanan bilinçli hata | 38/41 (%92,7) | en az %80 | ✅ |
| Reddedilen temiz belge | 0/5 | 0 | ✅ |

## Madde bazında

Yakalanan hata: etiket yanlış, sistem de yanlış dedi. Yanlış red: etiket doğru, sistem yanlış dedi. Kaçan hata: etiket yanlış, sistem doğru dedi.

| Madde | Konu | Karar türü | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|---|
| 0 | belge türü | model | 24 | 24 (%100) | 2 | 0 | 0 |
| 1 | öğrenci numarası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 2 | öğrencinin adı soyadı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 3 | TC kimlik numarası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 4 | öğrencinin e-postası ve telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 5 | firma adı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 6 | faaliyet alanı | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 7 | firma telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 8 | firma e-postası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 9 | firma çalışan sayısı | model | 23 | 23 (%100) | 1 | 0 | 0 |
| 10 | mühendis sayısı ve alanı | model | 23 | 23 (%100) | 1 | 0 | 0 |
| 11 | yurt dışı stajı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 12 | staj başlama ve bitiş tarihleri | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 13 | cumartesi çalışma | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 14 | ücret | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 15 | yetkilinin adı soyadı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 16 | yetkilinin görev unvanı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 17 | yetkilinin e-postası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 18 | yetkilinin telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 19 | kaşe | model + PDF | 23 | 23 (%100) | 3 | 0 | 0 |
| 20 | yetkilinin imzası | model + PDF | 23 | 22 (%95,7) | 4 | 1 | 0 |
| 21 | onay tarihi ve teslim | kural | 23 | 23 (%100) | 2 | 0 | 0 |
| 22 | öğrenci imzası | model + PDF | 23 | 23 (%100) | 5 | 0 | 0 |
| 25 | form başlık kutusu | model | 23 | 22 (%95,7) | 2 | 0 | 1 |
| 26 | staj tarihlerinin uygunluğu | kural | 23 | 23 (%100) | 4 | 0 | 0 |
| **Toplam** | | | 576 | 572 (%99,3) | 38 | 1 | 3 |
| Toplam: kural | | | 414 | 412 (%99,5) | 20 | 0 | 2 |
| Toplam: model | | | 93 | 92 (%98,9) | 6 | 0 | 1 |
| Toplam: model + PDF | | | 69 | 68 (%98,6) | 12 | 1 | 0 |

## Önceki raporla karşılaştırma

Önceki: `2026-12-18-gemini-gemini-3.5-flash-lite-model-maddeleri.json` (gemini / gemini-3.5-flash-lite; talimatlar: çıkarım 1, karar 1, kesit —). Şimdi: talimatlar çıkarım 1, karar 2, kesit 1.

Yakalanan hata: önce 37/41, şimdi 38/41. Reddedilen temiz belge: önce 2/5 (ek1_02.pdf, ek1_04.pdf), şimdi 0/5 (—).

| Madde | Doğru karar (önce → şimdi) | Yanlış red (önce → şimdi) | Kaçan hata (önce → şimdi) |
|---|---|---|---|
| 19 (kaşe) | 18 → 23 | 5 → 0 | 0 → 0 |
| 20 (yetkilinin imzası) | 15 → 22 | 7 → 1 | 1 → 0 |
| 22 (öğrenci imzası) | 22 → 23 | 1 → 0 | 0 → 0 |

Yalnızca sonucu değişen maddeler gösterildi.

## Kaşe ve imzalar: belge kaynağına göre (madde 19, 20, 22)

Sentetik belgelerdeki "ıslak" kaşe ve imzalar gerçek mürekkebin taklididir: bu satırlar sistemin yalnızca bizim taklidimizi ayırt edebildiğini gösterir. Islaklık yargısı için gerçek taramalar gerekir.

| Kaynak | Madde | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|
| sentetik | 19 (kaşe) | 23 | 23 (%100) | 3 | 0 | 0 |
| sentetik | 20 (yetkilinin imzası) | 23 | 22 (%95,7) | 4 | 1 | 0 |
| sentetik | 22 (öğrenci imzası) | 23 | 23 (%100) | 5 | 0 | 0 |

Test setinde gerçek tarama yok (`belgeler.csv`, `kaynak` sütunu); bütün satırlar sentetik.

## PDF yapı incelemesi

Sayfanın tamamını kaplayan resimler tarama sayılır ve listelenmez. Ayrı resimler, modelin bildirdiği işaret kutusuyla örtüşüyorsa o işarete atanır; hiçbir işarete düşmeyen resim (ör. form üst bilgisindeki logo) maddeleri etkilemez.

| Belge | Sayfa | Yer (pt) | Piksel | dpi | Zemin | İşaret | Kaşe/imza kararı: model → sonuç |
|---|---|---|---|---|---|---|---|
| ek1_06.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_06.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: yanlış → yanlış |
| ek1_06.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: yanlış → yanlış |
| ek1_06.pdf | 1 | (386, 436, 556, 488) | 401×125 | 170 | #f0f0eb | kaşe | 19: yanlış → yanlış |
| ek1_07.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_07.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: yanlış → yanlış |
| ek1_07.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: yanlış → yanlış |
| ek1_07.pdf | 1 | (401, 437, 541, 487) | 330×119 | 170 | #f0f0eb | kaşe | 19: yanlış → yanlış |
| ek1_08.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_08.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: yanlış → yanlış |
| ek1_08.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: yanlış → yanlış |
| ek1_08.pdf | 1 | (401, 437, 541, 487) | 330×119 | 170 | #f0f0eb | kaşe | 19: yanlış → yanlış |
| ek1_11.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #76a870 | öğrenci imzası | 22: doğru → yanlış |

**Model ile PDF incelemesinin ayrıştığı yerler:**

- ek1_11.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.

**Model işareti gördü ama yerini geçerli bir kutuyla bildirmedi (PDF incelemesi yapılamadı):**

- Yok.

## Kaşe ve imza kesitleri: koşul bazında

Model her işaretin kesitinde kural belgesindeki koşulları ayrı ayrı yanıtladı. Hücreler: koşulun tetiklendiği işaret sayısı / değerlendirilen işaret; parantez içinde etiketi doğru olan (temiz) işaretlerde tetiklenme sayısı, yani yanlış reddin hangi koşuldan geldiği.

| Madde | Değerlendirilen | Görünmüyor | Islak değil | Düz zemin | Keskin kenar | Farklı çözünürlük |
|---|---|---|---|---|---|---|
| 19 (kaşe) | 23 | 0 (0) | 3 (0) | 3 (0) | 3 (0) | 3 (0) |
| 20 (yetkilinin imzası) | 22 | 1 (0) | 3 (0) | 3 (0) | 3 (0) | 3 (0) |
| 22 (öğrenci imzası) | 22 | 0 (0) | 3 (0) | 3 (0) | 3 (0) | 3 (0) |

## Alan okuma doğruluğu

Modelin okuduğu değer, belgeye yazılan değerle karşılaştırıldı (boşluklar sadeleştirilerek; boş, `-`, `—` ve `yok` eşit sayıldı). Kaşelerde var/yok ve kaşedeki telefon ile e-posta karşılaştırıldı.

| Alan | Doğru / toplam |
|---|---|
| `employee_count` | 23/23 (%100) |
| `engineer_count` | 23/23 (%100) |
| `student_number` | 23/23 (%100) |
| `student_name` | 23/23 (%100) |
| `tc_number` | 23/23 (%100) |
| `student_email` | 23/23 (%100) |
| `student_phone` | 23/23 (%100) |
| `company_name` | 23/23 (%100) |
| `company_activity` | 22/23 (%95,7) |
| `company_email` | 22/23 (%95,7) |
| `abroad` | 23/23 (%100) |
| `internship_days` | 23/23 (%100) |
| `start_date` | 23/23 (%100) |
| `end_date` | 23/23 (%100) |
| `saturday_work` | 23/23 (%100) |
| `paid` | 22/23 (%95,7) |
| `authority_name` | 23/23 (%100) |
| `authority_title` | 23/23 (%100) |
| `authority_email` | 23/23 (%100) |
| `authority_phone` | 23/23 (%100) |
| `approval_date` | 23/23 (%100) |
| `company_phones` | 22/23 (%95,7) |
| `company_stamp.present` | 22/23 (%95,7) |
| `company_stamp.contact` | 22/23 (%95,7) |
| `authority_stamp.present` | 23/23 (%100) |
| `authority_stamp.contact` | 22/23 (%95,7) |

## Süre (FO-07: belge başına en çok 60 sn)

Ortalama 35.6 sn, en uzun 89.8 sn; 4 belge 60 saniyeyi aştı. Süre model çağrılarının (alan çıkarımı, model kararı, kesit değerlendirmesi) toplamıdır; 429/503 sonrası bekleyip yeniden denemeler dahildir. Önbellekteki süre, isteğin ilk gönderildiği çalıştırmanınkidir.

| Belge | Çıkarım (sn) | Karar (sn) | Kesit (sn) | Toplam (sn) | Deneme |
|---|---|---|---|---|---|
| ek1_01.pdf | 7.5 | 4.2 | 4.4 | 16.1 | 3 |
| ek1_02.pdf | 35.7 | 13.6 | 8.2 | 57.5 | 5 |
| ek1_03.pdf | 15.3 | 2.5 | 9.1 | 26.9 | 4 |
| ek1_04.pdf | 4.4 | 8.5 | 2.9 | 15.8 | 3 |
| ek1_05.pdf | 3.9 | 5.6 | 3.0 | 12.5 | 3 |
| ek1_06.pdf | 19.5 | 2.3 | 3.6 | 25.4 | 4 |
| ek1_07.pdf | 17.9 | 44.3 | 8.4 | 70.6 | 6 |
| ek1_08.pdf | 7.9 | 5.6 | 6.5 | 20.0 | 3 |
| ek1_09.pdf | 5.2 | 7.2 | 2.6 | 15.0 | 3 |
| ek1_10.pdf | 81.1 | 5.3 | 3.4 | 89.8 | 6 |
| ek1_11.pdf | 18.0 | 8.5 | 3.4 | 29.9 | 4 |
| ek1_12.pdf | 7.3 | 8.1 | 3.1 | 18.5 | 3 |
| ek1_13.pdf | 50.9 | 4.4 | 8.9 | 64.2 | 5 |
| ek1_14.pdf | 15.7 | 8.5 | 8.8 | 33.0 | 4 |
| ek1_15.pdf | 4.5 | 2.9 | 16.5 | 23.9 | 4 |
| ek1_16.pdf | 5.4 | 2.6 | 3.0 | 11.0 | 3 |
| ek1_17.pdf | 16.8 | 45.3 | 4.5 | 66.6 | 6 |
| ek1_18.pdf | 5.8 | 4.0 | 44.5 | 54.3 | 5 |
| ek1_19.pdf | 4.3 | 8.2 | 2.6 | 15.1 | 3 |
| ek1_20.pdf | — | 40.6 | — | 40.6 | 3 |
| ek1_21.pdf | 3.8 | 42.2 | 4.4 | 50.4 | 5 |
| ek1_22.pdf | 5.7 | 15.3 | 3.7 | 24.7 | 4 |
| ek1_23.pdf | 7.6 | 8.7 | 8.0 | 24.3 | 3 |
| ek1_24.pdf | 3.8 | 8.0 | 36.8 | 48.6 | 5 |

## Farklar

### ek1_03.pdf
- Alan `company_email`: beklenen boş, okunan `kariyer@emektek.example.com`
- Alan `company_phones`: beklenen boş, okunan `('0216 000 34 10',)`
- Alan `company_stamp.present`: beklenen `True`, okunan `False`
- Alan `company_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `((), ())`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003410', '2160003411'), ('kariyer@emektek.example.com',))`

### ek1_18.pdf
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Başlık kutusu bilgileri güncel sürüm değerleri ile uyumludur.

### ek1_19.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası yok. Model: İşveren veya yetkili bölümünde ayrı bir yetkili imzası bulunmamaktadır.

### ek1_21.pdf
- **Madde 14** (kaçan hata): Madde 14, ücret: Hayır geçerli.
- Alan `paid`: beklenen `Hayir`, okunan `Hayır`

### ek1_23.pdf
- **Madde 6** (kaçan hata): Madde 6, faaliyet alanı: 3 Bilgisayar, 1 Elektrik-Elektronik yazılmış.
- Alan `company_activity`: beklenen boş, okunan `3 Bilgisayar, 1 Elektrik-Elektronik`
