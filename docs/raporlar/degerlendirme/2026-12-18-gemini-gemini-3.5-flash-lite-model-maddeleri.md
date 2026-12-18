# Değerlendirme: gemini / gemini-3.5-flash-lite

Tarih: 18.12.2026 · Talimat sürümü: çıkarım 1, karar 1 · Denetlenen belge: 24 · Okunamayan: 0 · Önbellekten: 2

> Kapsam: kural maddeleri (model okur, kod karar verir), model maddeleri (0, 9, 10, 25) ve model + PDF incelemesi maddeleri (19, 20, 22). Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli; belge EK-1A tanınırsa diğer maddeler denetlenmez).

## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)

| Ölçüt | Sonuç | Hedef | Durum |
|---|---|---|---|
| Yakalanan bilinçli hata | 37/41 (%90,2) | en az %80 | ✅ |
| Reddedilen temiz belge | 2/5 (ek1_02.pdf, ek1_04.pdf) | 0 | ❌ |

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
| 19 | kaşe | model + PDF | 23 | 18 (%78,3) | 3 | 5 | 0 |
| 20 | yetkilinin imzası | model + PDF | 23 | 15 (%65,2) | 3 | 7 | 1 |
| 21 | onay tarihi ve teslim | kural | 23 | 23 (%100) | 2 | 0 | 0 |
| 22 | öğrenci imzası | model + PDF | 23 | 22 (%95,7) | 5 | 1 | 0 |
| 25 | form başlık kutusu | model | 23 | 22 (%95,7) | 2 | 0 | 1 |
| 26 | staj tarihlerinin uygunluğu | kural | 23 | 23 (%100) | 4 | 0 | 0 |
| **Toplam** | | | 576 | 559 (%97,0) | 37 | 13 | 4 |
| Toplam: kural | | | 414 | 412 (%99,5) | 20 | 0 | 2 |
| Toplam: model | | | 93 | 92 (%98,9) | 6 | 0 | 1 |
| Toplam: model + PDF | | | 69 | 55 (%79,7) | 11 | 13 | 1 |

## Kaşe ve imzalar: belge kaynağına göre (madde 19, 20, 22)

Sentetik belgelerdeki "ıslak" kaşe ve imzalar gerçek mürekkebin taklididir: bu satırlar sistemin yalnızca bizim taklidimizi ayırt edebildiğini gösterir. Islaklık yargısı için gerçek taramalar gerekir.

| Kaynak | Madde | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|
| sentetik | 19 (kaşe) | 23 | 18 (%78,3) | 3 | 5 | 0 |
| sentetik | 20 (yetkilinin imzası) | 23 | 15 (%65,2) | 3 | 7 | 1 |
| sentetik | 22 (öğrenci imzası) | 23 | 22 (%95,7) | 5 | 1 | 0 |

Test setinde gerçek tarama yok (`belgeler.csv`, `kaynak` sütunu); bütün satırlar sentetik.

## PDF yapı incelemesi

Sayfanın tamamını kaplayan resimler tarama sayılır ve listelenmez. Ayrı resimler, modelin bildirdiği işaret kutusuyla örtüşüyorsa o işarete atanır; hiçbir işarete düşmeyen resim (ör. form üst bilgisindeki logo) maddeleri etkilemez.

| Belge | Sayfa | Yer (pt) | Piksel | dpi | Zemin | İşaret | Kaşe/imza kararı: model → sonuç |
|---|---|---|---|---|---|---|---|
| ek1_06.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_06.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: doğru → yanlış |
| ek1_06.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: doğru → yanlış |
| ek1_06.pdf | 1 | (386, 436, 556, 488) | 401×125 | 170 | #f0f0eb | kaşe | 19: doğru → yanlış |
| ek1_07.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_07.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: doğru → yanlış |
| ek1_07.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: doğru → yanlış |
| ek1_07.pdf | 1 | (401, 437, 541, 487) | 330×119 | 170 | #f0f0eb | kaşe | 19: doğru → yanlış |
| ek1_08.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_08.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: doğru → yanlış |
| ek1_08.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: doğru → yanlış |
| ek1_08.pdf | 1 | (401, 437, 541, 487) | 330×119 | 170 | #f0f0eb | kaşe | 19: doğru → yanlış |
| ek1_11.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #76a870 | öğrenci imzası | 22: doğru → yanlış |

**Model ile PDF incelemesinin ayrıştığı yerler:**

- ek1_02.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_04.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_04.pdf, madde 20: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_06.pdf, madde 19: model ıslak dedi, PDF'te ayrı resim var.
- ek1_06.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_06.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 19: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 19: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_11.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_16.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_17.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_17.pdf, madde 20: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_17.pdf, madde 22: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_24.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_24.pdf, madde 20: model yapıştırılmış dedi, PDF'te ayrı resim yok.

**Model işareti gördü ama yerini geçerli bir kutuyla bildirmedi (PDF incelemesi yapılamadı):**

- Yok.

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

Ortalama 38.2 sn, en uzun 96.6 sn; 6 belge 60 saniyeyi aştı. Süre iki model çağrısının (alan çıkarımı ve model kararı) toplamıdır; 429/503 sonrası bekleyip yeniden denemeler dahildir. Önbellekteki süre, isteğin ilk gönderildiği çalıştırmanınkidir.

| Belge | Çıkarım (sn) | Karar (sn) | Toplam (sn) | Deneme |
|---|---|---|---|---|
| ek1_01.pdf | 7.5 | 3.6 | 11.1 | 2 |
| ek1_02.pdf | 35.7 | 44.3 | 80.0 | 5 |
| ek1_03.pdf | 15.3 | 3.4 | 18.7 | 3 |
| ek1_04.pdf | 4.4 | 17.9 | 22.3 | 3 |
| ek1_05.pdf | 3.9 | 3.2 | 7.1 | 2 |
| ek1_06.pdf | 19.5 | 48.6 | 68.1 | 5 |
| ek1_07.pdf | 17.9 | 18.2 | 36.1 | 4 |
| ek1_08.pdf | 7.9 | 7.9 | 15.8 | 2 |
| ek1_09.pdf | 5.2 | 83.7 | 88.9 | 5 |
| ek1_10.pdf | 81.1 | 7.1 | 88.2 | 5 |
| ek1_11.pdf | 18.0 | 25.7 | 43.7 | 4 |
| ek1_12.pdf | 7.3 | 4.1 | 11.4 | 2 |
| ek1_13.pdf | 50.9 | 18.4 | 69.3 | 5 |
| ek1_14.pdf | 15.7 | 6.1 | 21.8 | 3 |
| ek1_15.pdf | 4.5 | 28.4 | 32.9 | 3 |
| ek1_16.pdf | 5.4 | 21.9 | 27.3 | 3 |
| ek1_17.pdf | 16.8 | 7.2 | 24.0 | 3 |
| ek1_18.pdf | 5.8 | 90.8 | 96.6 | 5 |
| ek1_19.pdf | 4.3 | 4.7 | 9.0 | 2 |
| ek1_20.pdf | — | 47.9 | 47.9 | 3 |
| ek1_21.pdf | 3.8 | 6.5 | 10.3 | 2 |
| ek1_22.pdf | 5.7 | 45.2 | 50.9 | 4 |
| ek1_23.pdf | 7.6 | 18.4 | 26.0 | 3 |
| ek1_24.pdf | 3.8 | 5.7 | 9.5 | 2 |

## Farklar

### ek1_02.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor. Model: İşveren veya yetkili bölümünde resim olarak yapıştırılmış bir kaşe bulunmaktadır.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası yok. Model: Yetkili imzası bulunmamaktadır.

### ek1_03.pdf
- Alan `company_email`: beklenen boş, okunan `kariyer@emektek.example.com`
- Alan `company_phones`: beklenen boş, okunan `('0216 000 34 10',)`
- Alan `company_stamp.present`: beklenen `True`, okunan `False`
- Alan `company_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `((), ())`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003410', '2160003411'), ('kariyer@emektek.example.com',))`

### ek1_04.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor. Model: İşveren kaşesi resim olarak yapıştırılmış görünmektedir.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası ıslak görünmüyor; yetkilinin imzası resim olarak yapıştırılmış görünüyor. Model: Yetkili imzası resim olarak yapıştırılmış görünmektedir.

### ek1_09.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası yok. Model: Yetkili imzası belirtilen alanda bulunmamaktadır.

### ek1_10.pdf
- **Madde 20** (kaçan hata): Madde 20, yetkilinin imzası: Yetkilinin imzası var, ıslak; PDF içinde ayrı resim yok. Model: İşveren bölümünde yetkiliye ait ıslak imza bulunmaktadır.

### ek1_14.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası yok. Model: Yetkili imzası tespit edilememiştir.

### ek1_16.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor. Model: İşveren kaşesi resim olarak yapıştırılmış görünmektedir.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası yok. Model: Yetkili imzası bulunmamaktadır.

### ek1_17.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor. Model: Yetkili bölümünde yer alan kaşe dijital olarak yapıştırılmış görünmektedir.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası ıslak görünmüyor; yetkilinin imzası resim olarak yapıştırılmış görünüyor. Model: Yetkili bölümündeki imza dijital olarak eklenmiş görünmektedir.
- **Madde 22** (yanlış red): Madde 22, öğrenci imzası: Öğrenci imzası ıslak görünmüyor; öğrenci imzası resim olarak yapıştırılmış görünüyor. Model: Öğrenci onayı kısmındaki imza dijital olarak yapıştırılmış görünmektedir.

### ek1_18.pdf
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Başlık kutusundaki bilgiler güncel sürümle tam uyumludur.

### ek1_21.pdf
- **Madde 14** (kaçan hata): Madde 14, ücret: Hayır geçerli.
- Alan `paid`: beklenen `Hayir`, okunan `Hayır`

### ek1_23.pdf
- **Madde 6** (kaçan hata): Madde 6, faaliyet alanı: 3 Bilgisayar, 1 Elektrik-Elektronik yazılmış.
- Alan `company_activity`: beklenen boş, okunan `3 Bilgisayar, 1 Elektrik-Elektronik`

### ek1_24.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor. Model: İşveren bölümünde kaşe bulunmaktadır ancak resim olarak yapıştırılmış görünmektedir.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası ıslak görünmüyor; yetkilinin imzası resim olarak yapıştırılmış görünüyor. Model: Yetkili imzası mevcuttur ancak resim olarak yapıştırılmış görünmektedir.
