# Değerlendirme: evren / qwen3-vl-30b

Tarih: 24.12.2026 · Küme: geliştirme (sentetik, test_seti ile üretilir) · Talimat sürümü: çıkarım 1, karar 2, kesit 1 · Denetlenen belge: 24 · Okunamayan: 0 · Önbellekten: 24

> Kapsam: kural maddeleri (model okur, kod karar verir), model maddeleri (0, 9, 10, 25) ve model + PDF incelemesi maddeleri (19, 20, 22). Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli; belge EK-1A tanınırsa diğer maddeler denetlenmez).

## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)

| Ölçüt | Sonuç | Hedef | Durum |
|---|---|---|---|
| Yakalanan bilinçli hata | 35/41 (%85,4) | en az %80 | ✅ |
| Reddedilen temiz belge | 4/5 (ek1_01.pdf, ek1_02.pdf, ek1_03.pdf, ek1_05.pdf) | 0 | ❌ |

## Madde bazında

Yakalanan hata: etiket yanlış, sistem de yanlış dedi. Yanlış red: etiket doğru, sistem yanlış dedi. Kaçan hata: etiket yanlış, sistem doğru dedi.

| Madde | Konu | Karar türü | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|---|
| 0 | belge türü | model | 24 | 24 (%100) | 2 | 0 | 0 |
| 1 | öğrenci numarası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 2 | öğrencinin adı soyadı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 3 | TC kimlik numarası | kural | 23 | 22 (%95,7) | 1 | 1 | 0 |
| 4 | öğrencinin e-postası ve telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 5 | firma adı | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 6 | faaliyet alanı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 7 | firma telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 8 | firma e-postası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 9 | firma çalışan sayısı | model | 23 | 19 (%82,6) | 0 | 3 | 1 |
| 10 | mühendis sayısı ve alanı | model | 23 | 23 (%100) | 1 | 0 | 0 |
| 11 | yurt dışı stajı | kural | 23 | 21 (%91,3) | 0 | 1 | 1 |
| 12 | staj başlama ve bitiş tarihleri | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 13 | cumartesi çalışma | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 14 | ücret | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 15 | yetkilinin adı soyadı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 16 | yetkilinin görev unvanı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 17 | yetkilinin e-postası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 18 | yetkilinin telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 19 | kaşe | model + PDF | 23 | 18 (%78,3) | 3 | 5 | 0 |
| 20 | yetkilinin imzası | model + PDF | 23 | 12 (%52,2) | 4 | 11 | 0 |
| 21 | onay tarihi ve teslim | kural | 23 | 23 (%100) | 2 | 0 | 0 |
| 22 | öğrenci imzası | model + PDF | 23 | 22 (%95,7) | 4 | 0 | 1 |
| 25 | form başlık kutusu | model | 23 | 21 (%91,3) | 2 | 1 | 1 |
| 26 | staj tarihlerinin uygunluğu | kural | 23 | 22 (%95,7) | 4 | 1 | 0 |
| **Toplam** | | | 576 | 547 (%95,0) | 35 | 23 | 6 |
| Toplam: kural | | | 414 | 408 (%98,6) | 19 | 3 | 3 |
| Toplam: model | | | 93 | 87 (%93,5) | 5 | 4 | 2 |
| Toplam: model + PDF | | | 69 | 52 (%75,4) | 11 | 16 | 1 |

## Önceki raporla karşılaştırma

Önceki: `2026-12-18-gemini-gemini-3.5-flash-lite-kesit-tur1.json` (gemini / gemini-3.5-flash-lite; talimatlar: çıkarım 1, karar 2, kesit 1). Şimdi: talimatlar çıkarım 1, karar 2, kesit 1.

Yakalanan hata: önce 38/41, şimdi 35/41. Reddedilen temiz belge: önce 0/5 (—), şimdi 4/5 (ek1_01.pdf, ek1_02.pdf, ek1_03.pdf, ek1_05.pdf).

| Madde | Doğru karar (önce → şimdi) | Yanlış red (önce → şimdi) | Kaçan hata (önce → şimdi) |
|---|---|---|---|
| 3 (TC kimlik numarası) | 23 → 22 | 0 → 1 | 0 → 0 |
| 5 (firma adı) | 23 → 22 | 0 → 0 | 0 → 1 |
| 6 (faaliyet alanı) | 22 → 23 | 0 → 0 | 1 → 0 |
| 9 (firma çalışan sayısı) | 23 → 19 | 0 → 3 | 0 → 1 |
| 11 (yurt dışı stajı) | 23 → 21 | 0 → 1 | 0 → 1 |
| 13 (cumartesi çalışma) | 23 → 22 | 0 → 0 | 0 → 1 |
| 14 (ücret) | 22 → 23 | 0 → 0 | 1 → 0 |
| 19 (kaşe) | 23 → 18 | 0 → 5 | 0 → 0 |
| 20 (yetkilinin imzası) | 22 → 12 | 1 → 11 | 0 → 0 |
| 22 (öğrenci imzası) | 23 → 22 | 0 → 0 | 0 → 1 |
| 25 (form başlık kutusu) | 22 → 21 | 0 → 1 | 1 → 1 |
| 26 (staj tarihlerinin uygunluğu) | 23 → 22 | 0 → 1 | 0 → 0 |

Yalnızca sonucu değişen maddeler gösterildi.

## Kaşe ve imzalar: belge kaynağına göre (madde 19, 20, 22)

Sentetik belgelerdeki "ıslak" kaşe ve imzalar gerçek mürekkebin taklididir: bu satırlar sistemin yalnızca bizim taklidimizi ayırt edebildiğini gösterir. Islaklık yargısı için gerçek taramalar gerekir.

| Kaynak | Madde | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|
| sentetik | 19 (kaşe) | 23 | 18 (%78,3) | 3 | 5 | 0 |
| sentetik | 20 (yetkilinin imzası) | 23 | 12 (%52,2) | 4 | 11 | 0 |
| sentetik | 22 (öğrenci imzası) | 23 | 22 (%95,7) | 4 | 0 | 1 |

Test setinde gerçek tarama yok (`belgeler.csv`, `kaynak` sütunu); bütün satırlar sentetik.

## PDF yapı incelemesi

Sayfanın tamamını kaplayan resimler tarama sayılır ve listelenmez. Ayrı resimler, modelin bildirdiği işaret kutusuyla örtüşüyorsa o işarete atanır; hiçbir işarete düşmeyen resim (ör. form üst bilgisindeki logo) maddeleri etkilemez.

| Belge | Sayfa | Yer (pt) | Piksel | dpi | Zemin | İşaret | Kaşe/imza kararı: model → sonuç |
|---|---|---|---|---|---|---|---|
| ek1_06.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_06.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: doğru → yanlış |
| ek1_06.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: doğru → yanlış |
| ek1_06.pdf | 1 | (386, 436, 556, 488) | 401×125 | 170 | #f0f0eb | kaşe | 19: yanlış → yanlış |
| ek1_07.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_07.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: doğru → yanlış |
| ek1_07.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: doğru → yanlış |
| ek1_07.pdf | 1 | (401, 437, 541, 487) | 330×119 | 170 | #f0f0eb | kaşe | 19: yanlış → yanlış |
| ek1_08.pdf | 1 | (46, 34, 94, 82) | 133×133 | 200 | saydam | — | — |
| ek1_08.pdf | 1 | (282, 446, 378, 486) | 229×92 | 170 | #fafafa | yetkilinin imzası | 20: doğru → yanlış |
| ek1_08.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #fafafa | öğrenci imzası | 22: doğru → yanlış |
| ek1_08.pdf | 1 | (401, 437, 541, 487) | 330×119 | 170 | #f0f0eb | kaşe | 19: yanlış → yanlış |
| ek1_11.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #76a870 | öğrenci imzası | 22: yanlış → yanlış |

**Model ile PDF incelemesinin ayrıştığı yerler:**

- ek1_01.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_06.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_06.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_10.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_16.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_21.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_22.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.

**Model işareti gördü ama yerini geçerli bir kutuyla bildirmedi (PDF incelemesi yapılamadı):**

- Yok.

## Kaşe ve imza kesitleri: koşul bazında

Model her işaretin kesitinde kural belgesindeki koşulları ayrı ayrı yanıtladı. Hücreler: koşulun tetiklendiği işaret sayısı / değerlendirilen işaret; parantez içinde etiketi doğru olan (temiz) işaretlerde tetiklenme sayısı, yani yanlış reddin hangi koşuldan geldiği.

| Madde | Değerlendirilen | Görünmüyor | Islak değil | Düz zemin | Keskin kenar | Farklı çözünürlük |
|---|---|---|---|---|---|---|
| 19 (kaşe) | 23 | 0 (0) | 1 (1) | 6 (3) | 7 (4) | 0 (0) |
| 20 (yetkilinin imzası) | 23 | 12 (11) | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| 22 (öğrenci imzası) | 23 | 0 (0) | 0 (0) | 1 (0) | 0 (0) | 0 (0) |

## Alan okuma doğruluğu

Modelin okuduğu değer, belgeye yazılan değerle karşılaştırıldı (boşluklar sadeleştirilerek; boş, `-`, `—` ve `yok` eşit sayıldı). Kaşelerde var/yok ve kaşedeki telefon ile e-posta karşılaştırıldı.

| Alan | Doğru / toplam |
|---|---|
| `employee_count` | 16/23 (%69,6) |
| `engineer_count` | 23/23 (%100) |
| `student_number` | 23/23 (%100) |
| `student_name` | 21/23 (%91,3) |
| `tc_number` | 22/23 (%95,7) |
| `student_email` | 23/23 (%100) |
| `student_phone` | 23/23 (%100) |
| `company_name` | 22/23 (%95,7) |
| `company_activity` | 23/23 (%100) |
| `company_email` | 22/23 (%95,7) |
| `abroad` | 21/23 (%91,3) |
| `internship_days` | 0/23 (%0) |
| `start_date` | 23/23 (%100) |
| `end_date` | 23/23 (%100) |
| `saturday_work` | 22/23 (%95,7) |
| `paid` | 23/23 (%100) |
| `authority_name` | 23/23 (%100) |
| `authority_title` | 23/23 (%100) |
| `authority_email` | 23/23 (%100) |
| `authority_phone` | 23/23 (%100) |
| `approval_date` | 23/23 (%100) |
| `company_phones` | 22/23 (%95,7) |
| `company_stamp.present` | 1/23 (%4,3) |
| `company_stamp.contact` | 3/23 (%13,0) |
| `authority_stamp.present` | 23/23 (%100) |
| `authority_stamp.contact` | 17/23 (%73,9) |

## Süre (FO-07: belge başına en çok 60 sn)

Ortalama 23.2 sn, en uzun 64.4 sn; 1 belge 60 saniyeyi aştı. Süre model çağrılarının (alan çıkarımı, model kararı, kesit değerlendirmesi) toplamıdır; 429/503 sonrası bekleyip yeniden denemeler dahildir. Önbellekteki süre, isteğin ilk gönderildiği çalıştırmanınkidir.

| Belge | Çıkarım (sn) | Karar (sn) | Kesit (sn) | Toplam (sn) | Deneme |
|---|---|---|---|---|---|
| ek1_01.pdf | 4.9 | 6.2 | 5.1 | 16.2 | 3 |
| ek1_02.pdf | 4.8 | 6.7 | 5.1 | 16.6 | 3 |
| ek1_03.pdf | 4.8 | 6.5 | 3.9 | 15.2 | 3 |
| ek1_04.pdf | 4.2 | 6.7 | 5.1 | 16.0 | 3 |
| ek1_05.pdf | 5.7 | 7.2 | 6.6 | 19.5 | 3 |
| ek1_06.pdf | 5.1 | 7.2 | 6.2 | 18.5 | 3 |
| ek1_07.pdf | 5.8 | 7.4 | 6.7 | 19.9 | 3 |
| ek1_08.pdf | 6.9 | 8.5 | 5.8 | 21.2 | 3 |
| ek1_09.pdf | 5.6 | 7.1 | 7.5 | 20.2 | 3 |
| ek1_10.pdf | 5.8 | 7.9 | 9.8 | 23.5 | 3 |
| ek1_11.pdf | 5.8 | 8.1 | 6.2 | 20.1 | 3 |
| ek1_12.pdf | 6.6 | 7.8 | 5.7 | 20.1 | 3 |
| ek1_13.pdf | 5.3 | 7.3 | 51.8 | 64.4 | 3 |
| ek1_14.pdf | 5.2 | 8.3 | 7.2 | 20.7 | 3 |
| ek1_15.pdf | 6.3 | 7.8 | 5.0 | 19.1 | 3 |
| ek1_16.pdf | 5.5 | 8.9 | 6.6 | 21.0 | 3 |
| ek1_17.pdf | 3.4 | 6.9 | 4.8 | 15.1 | 3 |
| ek1_18.pdf | 7.3 | 16.1 | 6.4 | 29.8 | 3 |
| ek1_19.pdf | 5.7 | 5.9 | 12.5 | 24.1 | 3 |
| ek1_20.pdf | 8.5 | 13.6 | 6.6 | 28.7 | 3 |
| ek1_21.pdf | 4.7 | 11.4 | 5.8 | 21.9 | 3 |
| ek1_22.pdf | 3.9 | 7.4 | 35.6 | 46.9 | 3 |
| ek1_23.pdf | 5.3 | 10.2 | 4.4 | 19.9 | 3 |
| ek1_24.pdf | 5.1 | 7.6 | 5.5 | 18.2 | 3 |

## Farklar

### ek1_01.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe resim olarak yapıştırılmış görünüyor (çevresinde düz renkli dikdörtgen zemin var, kenarları keskin). Model: İmza / Kaşe kutusunda, 'Kurgu Yazılım A.Ş.' adlı firmanın mühürsüz bir kaşesi yer almaktadır. Görüntüde, bir kaşe (mühür) olarak tanımlanan, mavi renkte, dikdörtgen bir alan içinde matbu metinler içeren bir işaret bulunmaktadır. Bu işaret, kaşe olarak tanımlanır çünkü bir şirketin adı, adresi, iletişim bilgileri ve V.D. numarası gibi bilgileri içerir. Kaşenin üstünde bir imza da görülmektedir, ancak bu imza ayrı bir işaret olarak değerlendirilir. Kaşenin kendisi, kâğıt üzerine basılmış bir işaret olduğu için 'wet' (ıslak) olarak değerlendirilir. Kaşenin kenarları keskin olup, çevresinde düz renkli bir zemin (dikdörtgen) vardır. Çözünürlüğü, belgenin geri kalanıyla aynıdır.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`

### ek1_02.pdf
- **Madde 9** (yanlış red): Madde 9, firma çalışan sayısı: Alan boş değildir. Ancak, 'Yaz stajı / 20 iş günü' bir sayı değil, bir tanımlama ifadesidir. Bu nedenle, 'firma çalışan sayısı' olarak kabul edilemez.
- Alan `employee_count`: beklenen `elli`, okunan `Yaz stajı / 20 iş günü`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_03.pdf
- **Madde 26** (yanlış red): Madde 26, staj tarihlerinin uygunluğu: gün sayısı 120 yazılmış; yaz stajı 20 iş günüdür.
- Alan `company_email`: beklenen boş, okunan `kariyer@ornektek.example.com`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `120`
- Alan `company_phones`: beklenen boş, okunan `('0216 000 34 10',)`

### ek1_04.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`

### ek1_05.pdf
- **Madde 3** (yanlış red): Madde 3, TC kimlik numarası: 99123456740 yabancı kimlik numarası (99 ile başlıyor); uyruk da yazılmalı.
- **Madde 11** (yanlış red): Madde 11, yurt dışı stajı: Azerbaycan geçersiz; E, H, Evet ya da Hayır yazılmalı.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında bir imza bulunmaktadır. Bu imza, yetkili bir kişinin imzasıdır. Görüntüde, yetkilinin imzası olarak belirtilen bir işaret bulunmamaktadır. Görüntüde sadece mühür (kaşe) görülmektedir. Bu nedenle, imza olarak tanımlanacak bir işaret yoktur.
- Alan `tc_number`: beklenen `99123456740 / Azerbaycan`, okunan `99123456740`
- Alan `abroad`: beklenen `H`, okunan `Azerbaycan`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725',), ('ik@modelveri.example.org',))`
- Alan `authority_stamp.contact`: beklenen `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`, okunan `(('2160000725',), ('ik@modelveri.example.org',))`

### ek1_06.pdf
- **Madde 9** (yanlış red): Madde 9, firma çalışan sayısı: Alan boş değildir. Ancak değer '20 iş günü' şeklinde bir sayı değil, bir süre ifadesidir. Bu nedenle, firma çalışan sayısı girilmiş değildir.
- Alan `employee_count`: beklenen `45`, okunan `20 iş günü`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`, okunan `((), ())`

### ek1_07.pdf
- **Madde 9** (yanlış red): Madde 9, firma çalışan sayısı: Alan boş değildir. Ancak değer '20 iş günü' şeklinde bir sayı değil, bir süre ifadesidir. Bu nedenle, bir sayıya karşılık gelmez.
- Alan `employee_count`: beklenen `elli`, okunan `20 iş günü`
- Alan `student_name`: beklenen `Selin Aydın`, okunan `Selin Aydin`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_08.pdf
- Alan `employee_count`: beklenen `elli`, okunan `18`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_09.pdf
- **Madde 22** (kaçan hata): Madde 22, öğrenci imzası: Öğrenci imzası var, ıslak; PDF içinde ayrı resim yok. Model: ÖĞRENCİNİN ONAYI kutusunda, 'Deniz Koç' adlı öğrencinin imzası bulunmaktadır. Bu, bir imza olduğunu gösterir. Görüntüde, öğrencinin imzası (imza) yer almaktadır. Bu imza, kâğıt üzerine mürekkeple yazılmıştır. Mürekkep koyuluğu ve çizgi kalınlığı yer yer değişir, kenarlar hafif dağınıktır ve altındaki matbu yazılarla üst üste biner. Bu, 'wet' (ıslak) bir imza olduğunu gösterir. İmzanın çevresinde düz renkli bir zemin (dikdörtgen) yoktur, kenarları keskin değildir ve çözünürlüğü, belgenin geri kalanıyla aynıdır.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`

### ek1_10.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe resim olarak yapıştırılmış görünüyor (kenarları keskin). Model: İmza / Kaşe kutusunda, 'Hayal Elektronik San. ve Tic. Ltd. Şti.' adlı firmanın mühür (kaşe) bulunmaktadır. Görüntüde, belgenin bir bölümünde mavi renkte, dikdörtgen bir kaşe (mühür) yer almaktadır. Kaşenin içeriği, şirket adı, adres, iletişim bilgileri ve V.D. numarası gibi metinlerden oluşmaktadır. Kaşenin kenarları keskin ve net bir şekilde görünmektedir. Kaşenin etrafında, kâğıt rengiyle aynı olan düz bir arka plan (zemin) yoktur; kaşe, kâğıdın üzerine basılmış gibi görünmektedir. Kaşenin çözünürlüğü, çevresindeki matbu yazılarla aynıdır. Kaşenin üzerindeki metinler, kâğıt üzerinde basılmış gibi görünmektedir. Kaşenin kenarlarında, mürekkep koyuluğu ve çizgi kalınlığı değişiklik göstermemektedir; bu da kaşenin bir kaşe olduğu ve mürekkeple basılmış olduğu anlamına gelir. Ayrıca, kaşenin altındaki matbu yazılarla üst üste biner durumdadır. Bu nedenle, kaşe, 'wet' (ıslak) olarak değerlendirilmelidir.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('3120007890', '3120007891'), ('bilgi@hayalelektronik.example.com',))`

### ek1_11.pdf
- **Madde 11** (kaçan hata): Madde 11, yurt dışı stajı: H geçerli.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, mühürün yanında bir imza bulunmaktadır. Bu imza, 'Gülşen Akın' adlı kişiye aittir ve yetkili bir kişi tarafından yapılmıştır. Görüntüde, 'authority_stamp' ile aynı mühür yer almaktadır. Ancak bu görüntüde 'authority_signature' olarak adlandırılan bir imza görünmemektedir. Görüntüde sadece mühür ve matbu yazılar mevcuttur. Bu nedenle, imza olarak tanımlanacak bir işaret yoktur.
- Alan `abroad`: beklenen boş, okunan `H`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_12.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`

### ek1_13.pdf
- Alan `employee_count`: beklenen `elli`, okunan `20`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004568',), ('info@denemebilisim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`, okunan `(('2320004568',), ('info@denemebilisim.example.com',))`

### ek1_14.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında bir imza bulunmakta olup, bu imza 'Murat Esen' isimli bir kişiye aittir. İmza, kaşenin yanında yer almaktadır. Görüntüde, 'İmza / Kaşe' kutusunda yer alan kaşe, 'authority_signature' olarak tanımlanmıştır. Ancak, bu görüntüdeki işaret, bir kaşe (mühür) olup, bir imza değildir. 'authority_signature' alanı, yetkilinin el yazısı imzasını ifade etmelidir. Görüntüdeki işaret, bir kaşe olduğu için 'authority_signature' olarak tanımlanamaz. Bu nedenle, 'authority_signature' için bir işaret görünmemektedir.
- Alan `student_name`: beklenen `İrem Aksoy`, okunan `Irem Aksoy`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `120`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`

### ek1_15.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında 'Sincan V.D. 000 000 0004' yazan bir imza bulunmaktadır. Bu, yetkilinin imzasıdır. Görüntüde 'İmza / Kaşe' kutusunda bir imza bulunmamaktadır. Yalnızca kaşe görülmektedir. Bu nedenle, yetkilinin imzası (authority_signature) görüntüde görünmemektedir.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('3120007890', '3120007891'), ('bilgi@hayalelektronik.example.com',))`

### ek1_16.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe resim olarak yapıştırılmış görünüyor (çevresinde düz renkli dikdörtgen zemin var). Model: İşveren veya yetkili bölümündeki 'İmza / Kaşe' kutusunda, 'Model Veri Sistemleri A.Ş.' adlı şirketin mühür (kaşe) bulunmaktadır. Görüntüde, bir kaşe (kâğıt üzerinde basılmış bir mühür) görülmektedir. Kaşe, mavi renkte, dikdörtgen bir çerçeve içinde yer almaktadır. İçinde şirket bilgileri (adı, adresi, telefon, faks, e-posta, V.D. numarası) bulunmaktadır. Kaşe, kâğıt üzerine mürekkeple basılmış gibi görünmektedir: çizgilerin kalınlığı değişik, kenarları hafif dağınıktır ve altındaki matbu yazılarla üst üste binmiştir. Bu, 'wet' (ıslak) bir işaret olduğunu gösterir. Ayrıca, kaşenin çevresinde kâğıt renginden farklı, düz renkli bir zemin (dikdörtgen alan) vardır. Kenarları keskin değildir, çünkü basılmış bir kaşe olduğu için hafif bulanıklık ve pikselleme olabilir. Çözünürlük, belgenin geri kalanıyla aynıdır, çünkü bu bir tarama görüntüsüdür ve kaşe de aynı tarama ile alınmıştır.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İşveren veya yetkili bölümündeki 'İmza / Kaşe' kutusunda, kaşenin yanında bir imza bulunmaktadır. Görüntüde, 'authority_stamp' ile aynı alanın bir kesiti gösterilmektedir. Bu görüntüde, 'authority_signature' olarak etiketlenmiş bir imza yoktur. Sadece kaşe ve kaşenin üstündeki mavi çizgi (muhtemelen bir imza) görülmektedir. Ancak, bu çizgi, 'authority_signature' olarak tanımlanmamaktadır; çünkü 'authority_signature' bir imza olmalıdır, ancak bu görüntüde imza yerine kaşe ve kaşenin üstündeki çizgi bulunmaktadır. Ayrıca, 'authority_signature' için bir imza görünmemektedir. Bu nedenle, 'authority_signature' için bir işaret yoktur.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_17.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında 'Ahmet Karaca' adlı bir kişinin imzası bulunmaktadır. Görüntüde, yetkilinin imzası olarak tanımlanan bir imza görülmemektedir. Sadece 'authority_stamp' (kaşe) görüntülenmektedir. Bu nedenle, 'authority_signature' için herhangi bir gözlem yapılamamaktadır.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001235',), ('ik@kurguyazilim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`, okunan `(('2660001235',), ('ik@kurguyazilim.example.com',))`

### ek1_18.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin hemen yanında, 'Fatma Yalçın' adlı kişinin imzası bulunmaktadır. İmza, kaşenin yanında yer almaktadır. Görüntüde, yetkilinin imzası olarak tanımlanan bir işaret bulunmamaktadır. Görüntüde sadece kaşe (mühür) görülmektedir. Bu nedenle, imza ile ilgili herhangi bir gözlem yapılamamaktadır.
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Formun 1. sayfası (1/2) için, başlık kutusundaki değerler güncel sürümün değerlerini tam olarak yansıtmaktadır. Doküman No, İlk Yayın Tarihi, Revizyon Tarihi, Revizyon No ve Sayfa No tümüyle doğru ve tutarlıdır. Hiçbir alan karıştırılmış veya eksik değildir.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_19.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda kaşenin yanında bir imza var. Görüntüde, yetkilinin imzası olarak belirtilen bir işaret bulunmamaktadır. Yalnızca 'Örnek Teknoloji A.Ş.' mühürü görülmektedir. Bu nedenle, yetkilinin imzası görüntüde görünmemektedir.
- **Madde 25** (yanlış red): Madde 25, form başlık kutusu: Revizyon Tarihi boş, Revizyon No 00. Bu, ilk sürümün değerlerini temsil eder. Güncel sürümde Revizyon Tarihi 08.07.2026 ve Revizyon No 01 olmalıdır. Bu nedenle değerler karıştırılmıştır.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003410', '2160003411'), ())`

### ek1_21.pdf
- **Madde 9** (kaçan hata): Madde 9, firma çalışan sayısı: Alan boş değildir. Değer '25 Bilgisayar, 5 Elektrik' şeklinde yazılmıştır. Bu, iki farklı mühendis türü ve sayılarını belirtir. Sayılar sıfırdan büyüktür. Bu nedenle, firma çalışan sayısı girilmiştir.
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor (çevresinde düz renkli dikdörtgen zemin var, kenarları keskin). Model: İmza / Kaşe kutusunda, 'Model Veri Sistemleri A.Ş.' adlı şirketin mühür (kaşe) yer almaktadır. Mühür, 'Model Veri Sistemleri A.Ş.' adını, adresini ve diğer bilgilerini içermektedir. Bu, işverenin yetkili bir belgeye imza atması için kullandığı resmi bir kaşedir. Kaşe, 'İmza / Kaşe' kutusunda yer almaktadır. Görüntüde, 'Imza / Kaşe' kutusunda bir kaşe bulunmaktadır. Kaşe, mavi renkte, dikdörtgen bir çerçeve içinde yer almaktadır. Kaşenin içeriğinde şirket bilgileri (Model Veri Sistemleri A.Ş., adres, telefon, faks, e-posta, V.D. numarası) ve bir logo bulunur. Kaşenin kenarları keskin ve düz renkli bir zemin (kâğıt) üzerinde yer alır. Kaşenin içeriği, matbu yazılarla aynı çözünürlükte ve düzgün bir şekilde basılmıştır. Kaşenin üzerine bir imza çizilmiş olup, bu imza ayrı bir işaret olarak değerlendirilir. Kaşe, kâğıda basılmış bir işaret olduğu için 'wet' (ıslak) değildir. Kaşenin görünümü, matbu yazılarla aynı çözünürlükte ve düz renkli bir zemin üzerinde yer aldığı için 'flat_background' ve 'sharp_edges' özelliklerine sahiptir.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında bir imza bulunmaktadır. Bu imza, 'Gülşen Akın' adlı kişinin imzasıdır. İmza, kaşenin hemen yanında, 'İmza / Kaşe' kutusunun içinde yer almaktadır. Bu, yetkili bir kişinin imzasıdır. Görüntüde 'Imza / Kaşe' kutusunda bir kaşe bulunmaktadır. Kaşe, mavi renkte, dikdörtgen bir çerçeve içinde yer almaktadır. Kaşenin içeriğinde şirket bilgileri (Model Veri Sistemleri A.Ş., adres, telefon, faks, e-posta, V.D. numarası) ve bir logo bulunur. Kaşenin kenarları keskin ve düz renkli bir zemin (kâğıt) üzerinde yer alır. Kaşenin içeriği, matbu yazılarla aynı çözünürlükte ve düzgün bir şekilde basılmıştır. Kaşenin üzerine bir imza çizilmiş olup, bu imza ayrı bir işaret olarak değerlendirilir. Kaşe, kâğıda basılmış bir işaret olduğu için 'wet' (ıslak) değildir. Kaşenin görünümü, matbu yazılarla aynı çözünürlükte ve düz renkli bir zemin üzerinde yer aldığı için 'flat_background' ve 'sharp_edges' özelliklerine sahiptir.
- Alan `employee_count`: beklenen boş, okunan `25 Bilgisayar, 5 Elektrik`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_22.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe resim olarak yapıştırılmış görünüyor (kenarları keskin). Model: İmza / Kaşe kutusunda 'Kurgu Yazılım A.Ş.' adlı bir firma kaşesi bulunmaktadır. Görüntüde, bir kaşe (mühür) olarak tanımlanan, mavi renkte, dikdörtgen bir çerçeve içinde yer alan ve 'Kurgu Yazılım A.Ş.' adını içeren bir işaret görülmektedir. Bu işaret, matbu yazılarla birlikte kâğıt üzerine basılmış gibi görünmektedir. Kaşenin üstünde bir imza da bulunmaktadır, ancak bu imza ayrı bir işarettir. Kaşenin kendisi, kâğıt üzerine basılmış bir işaret olduğu için 'wet' (ıslak) olarak değerlendirilir. Kaşenin kenarları keskin olup, çevresinde düz renkli bir zemin yoktur. Çözünürlüğü, belgenin geri kalanıyla aynıdır.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında bir imza bulunmaktadır. Görüntüde, 'authority_stamp' ile aynı alanın bir kesiti gösterilmektedir. Ancak bu görüntüde, 'authority_signature' olarak etiketlenmiş alan boş bırakılmıştır. Görüntüde herhangi bir imza veya işaret bulunmamaktadır. Bu nedenle, bu işaret için herhangi bir gözlem yapılamamaktadır.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`

### ek1_23.pdf
- **Madde 13** (kaçan hata): Madde 13, cumartesi çalışma: H geçerli.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: Yetkilinin imzası, 'İmza / Kaşe' kutusunun içinde, kaşenin hemen yanında yer almaktadır. İmza, kaşenin bir parçası değil, ayrı bir işarettir. Görüntüde, yetkilinin imzası olarak belirtilen bir işaret bulunmamaktadır. Sadece 'Deneme Bilgişim Ltd. Şti.' mühürü görülmektedir. Bu nedenle, imza olarak tanımlanacak bir işaret görselde yoktur.
- Alan `employee_count`: beklenen `elli`, okunan `20`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `saturday_work`: beklenen boş, okunan `H`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_24.pdf
- **Madde 5** (kaçan hata): Madde 5, firma adı: Örnek Teknoloji A.Ş. yazılmış.
- Alan `company_name`: beklenen boş, okunan `Örnek Teknoloji A.Ş.`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `120`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`
