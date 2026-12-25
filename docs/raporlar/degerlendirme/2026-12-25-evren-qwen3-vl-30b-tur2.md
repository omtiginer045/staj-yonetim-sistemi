# Değerlendirme: evren / qwen3-vl-30b

Tarih: 25.12.2026 · Küme: geliştirme (sentetik, test_seti ile üretilir) · Talimat sürümü: çıkarım 1, karar 2, kesit 1 · Denetlenen belge: 24 · Okunamayan: 0 · Önbellekten: 24

> Kapsam: kural maddeleri (model okur, kod karar verir), model maddeleri (0, 9, 10, 25) ve model + PDF incelemesi maddeleri (19, 20, 22). Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli; belge EK-1A tanınırsa diğer maddeler denetlenmez).

## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)

| Ölçüt | Sonuç | Hedef | Durum |
|---|---|---|---|
| Yakalanan bilinçli hata | 33/41 (%80,5) | en az %80 | ✅ |
| Reddedilen temiz belge | 1/5 (ek1_05.pdf) | 0 | ❌ |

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
| 8 | firma e-postası | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 9 | firma çalışan sayısı | model | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 10 | mühendis sayısı ve alanı | model | 23 | 23 (%100) | 1 | 0 | 0 |
| 11 | yurt dışı stajı | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 12 | staj başlama ve bitiş tarihleri | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 13 | cumartesi çalışma | kural | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 14 | ücret | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 15 | yetkilinin adı soyadı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 16 | yetkilinin görev unvanı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 17 | yetkilinin e-postası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 18 | yetkilinin telefonu | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 19 | kaşe | model + PDF | 23 | 22 (%95,7) | 3 | 1 | 0 |
| 20 | yetkilinin imzası | model + PDF | 23 | 20 (%87,0) | 4 | 3 | 0 |
| 21 | onay tarihi ve teslim | kural | 23 | 23 (%100) | 2 | 0 | 0 |
| 22 | öğrenci imzası | model + PDF | 23 | 22 (%95,7) | 4 | 0 | 1 |
| 25 | form başlık kutusu | model | 23 | 17 (%73,9) | 1 | 4 | 2 |
| 26 | staj tarihlerinin uygunluğu | kural | 23 | 23 (%100) | 4 | 0 | 0 |
| **Toplam** | | | 576 | 559 (%97,0) | 33 | 9 | 8 |
| Toplam: kural | | | 414 | 409 (%98,8) | 18 | 1 | 4 |
| Toplam: model | | | 93 | 86 (%92,5) | 4 | 4 | 3 |
| Toplam: model + PDF | | | 69 | 64 (%92,8) | 11 | 4 | 1 |

## Önceki raporla karşılaştırma

Önceki: `2026-12-24-evren-qwen3-vl-30b.json` (evren / qwen3-vl-30b; talimatlar: çıkarım 1, karar 2, kesit 1). Şimdi: talimatlar çıkarım 1, karar 2, kesit 1.

Yakalanan hata: önce 35/41, şimdi 33/41. Reddedilen temiz belge: önce 4/5 (ek1_01.pdf, ek1_02.pdf, ek1_03.pdf, ek1_05.pdf), şimdi 1/5 (ek1_05.pdf).

| Madde | Doğru karar (önce → şimdi) | Yanlış red (önce → şimdi) | Kaçan hata (önce → şimdi) |
|---|---|---|---|
| 8 (firma e-postası) | 23 → 22 | 0 → 0 | 0 → 1 |
| 9 (firma çalışan sayısı) | 19 → 22 | 3 → 0 | 1 → 1 |
| 11 (yurt dışı stajı) | 21 → 22 | 1 → 0 | 1 → 1 |
| 19 (kaşe) | 18 → 22 | 5 → 1 | 0 → 0 |
| 20 (yetkilinin imzası) | 12 → 20 | 11 → 3 | 0 → 0 |
| 25 (form başlık kutusu) | 21 → 17 | 1 → 4 | 1 → 2 |
| 26 (staj tarihlerinin uygunluğu) | 22 → 23 | 1 → 0 | 0 → 0 |

Yalnızca sonucu değişen maddeler gösterildi.

## Kaşe ve imzalar: belge kaynağına göre (madde 19, 20, 22)

Sentetik belgelerdeki "ıslak" kaşe ve imzalar gerçek mürekkebin taklididir: bu satırlar sistemin yalnızca bizim taklidimizi ayırt edebildiğini gösterir. Islaklık yargısı için gerçek taramalar gerekir.

| Kaynak | Madde | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|
| sentetik | 19 (kaşe) | 23 | 22 (%95,7) | 3 | 1 | 0 |
| sentetik | 20 (yetkilinin imzası) | 23 | 20 (%87,0) | 4 | 3 | 0 |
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

- ek1_06.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_06.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_09.pdf, madde 19: model yapıştırılmış dedi, PDF'te ayrı resim yok.
- ek1_21.pdf, madde 20: model yapıştırılmış dedi, PDF'te ayrı resim yok.

**Model işareti gördü ama yerini geçerli bir kutuyla bildirmedi (PDF incelemesi yapılamadı):**

- Yok.

## Kaşe ve imza kesitleri: koşul bazında

Model her işaretin kesitinde kural belgesindeki koşulları ayrı ayrı yanıtladı. Hücreler: koşulun tetiklendiği işaret sayısı / değerlendirilen işaret; parantez içinde etiketi doğru olan (temiz) işaretlerde tetiklenme sayısı, yani yanlış reddin hangi koşuldan geldiği.

| Madde | Değerlendirilen | Görünmüyor | Islak değil | Düz zemin | Keskin kenar | Farklı çözünürlük |
|---|---|---|---|---|---|---|
| 19 (kaşe) | 23 | 0 (0) | 3 (1) | 3 (0) | 4 (1) | 0 (0) |
| 20 (yetkilinin imzası) | 23 | 2 (1) | 2 (2) | 0 (0) | 1 (1) | 0 (0) |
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
| `company_email` | 21/23 (%91,3) |
| `abroad` | 22/23 (%95,7) |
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
| `authority_stamp.contact` | 18/23 (%78,3) |

## Süre (FO-07: belge başına en çok 60 sn)

Ortalama 21.6 sn, en uzun 31.9 sn; 0 belge 60 saniyeyi aştı. Süre model çağrılarının (alan çıkarımı, model kararı, kesit değerlendirmesi) toplamıdır; 429/503 sonrası bekleyip yeniden denemeler dahildir. Önbellekteki süre, isteğin ilk gönderildiği çalıştırmanınkidir.

| Belge | Çıkarım (sn) | Karar (sn) | Kesit (sn) | Toplam (sn) | Deneme |
|---|---|---|---|---|---|
| ek1_01.pdf | 5.2 | 6.1 | 5.8 | 17.1 | 3 |
| ek1_02.pdf | 5.4 | 8.6 | 6.2 | 20.2 | 3 |
| ek1_03.pdf | 4.8 | 5.9 | 3.5 | 14.2 | 3 |
| ek1_04.pdf | 5.1 | 6.9 | 3.6 | 15.6 | 3 |
| ek1_05.pdf | 5.8 | 8.8 | 3.3 | 17.9 | 3 |
| ek1_06.pdf | 5.4 | 8.8 | 3.2 | 17.4 | 3 |
| ek1_07.pdf | 5.4 | 7.7 | 6.5 | 19.6 | 3 |
| ek1_08.pdf | 6.3 | 7.4 | 3.9 | 17.6 | 3 |
| ek1_09.pdf | 6.2 | 8.6 | 12.2 | 27.0 | 3 |
| ek1_10.pdf | 6.4 | 10.1 | 4.0 | 20.5 | 3 |
| ek1_11.pdf | 7.3 | 7.8 | 7.2 | 22.3 | 3 |
| ek1_12.pdf | 7.6 | 10.0 | 13.0 | 30.6 | 3 |
| ek1_13.pdf | 7.6 | 16.6 | 4.1 | 28.3 | 3 |
| ek1_14.pdf | 7.2 | 12.1 | 5.8 | 25.1 | 3 |
| ek1_15.pdf | 7.5 | 8.9 | 3.7 | 20.1 | 3 |
| ek1_16.pdf | 5.6 | 11.2 | 3.7 | 20.5 | 3 |
| ek1_17.pdf | 5.9 | 8.5 | 3.6 | 18.0 | 3 |
| ek1_18.pdf | 6.0 | 9.5 | 3.8 | 19.3 | 3 |
| ek1_19.pdf | 6.4 | 7.3 | 3.9 | 17.6 | 3 |
| ek1_20.pdf | 7.6 | 9.0 | 9.9 | 26.5 | 3 |
| ek1_21.pdf | 7.4 | 11.6 | 4.1 | 23.1 | 3 |
| ek1_22.pdf | 7.7 | 8.8 | 5.7 | 22.2 | 3 |
| ek1_23.pdf | 10.2 | 13.6 | 8.1 | 31.9 | 3 |
| ek1_24.pdf | 8.1 | 13.2 | 4.2 | 25.5 | 3 |

## Farklar

### ek1_01.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`

### ek1_02.pdf
- Alan `employee_count`: beklenen `elli`, okunan `3`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_03.pdf
- Alan `company_email`: beklenen boş, okunan `kariyer@ornektek.example.com`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_phones`: beklenen boş, okunan `('0216 000 34 10',)`

### ek1_04.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`

### ek1_05.pdf
- **Madde 3** (yanlış red): Madde 3, TC kimlik numarası: 99123456740 yabancı kimlik numarası (99 ile başlıyor); uyruk da yazılmalı.
- **Madde 25** (yanlış red): Madde 25, form başlık kutusu: Belgedeki başlık kutusundaki değerler, ilk sürümün değerlerini tam olarak yansıtır. Revizyon Tarihi boş, Revizyon No 00'dur. Güncel sürümde Revizyon Tarihi 08.07.2026 ve Revizyon No 01 olmalıdır. Bu nedenle, başlık kutusundaki değerler güncellenmemiştir ve formun geçerli sürümüyle çelişir.
- Alan `tc_number`: beklenen `99123456740 / Azerbaycan`, okunan `99123456740`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_06.pdf
- Alan `employee_count`: beklenen `45`, okunan `20 iş günü`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`, okunan `((), ())`

### ek1_07.pdf
- Alan `employee_count`: beklenen `elli`, okunan `3`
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
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor (kenarları keskin). Model: İmza / Kaşe kutusunda, 'Örnek Teknoloji A.Ş.' adlı şirketin mühür (kaşe) yer almaktadır. Görüntüde, bir belgenin imza/kaşe kutusunda yer alan mavi renkli bir kaşe (kaşenin üstünde imza da olabilir) görülmektedir. Kaşe, matbu yazılarla birlikte basılmış bir damga izidir. Kaşenin kenarları düzgün ve keskin görünmektedir. Kaşenin içeriği (şirket adı, adres, e-posta, V.D. numarası gibi bilgiler) matbu yazılarla aynı düzlemde yer almaktadır. Kaşenin üzerine basılmış gibi görünmeyen, düz renkli bir zemin (örneğin, kaşe etrafında beyaz bir alan) yoktur. Kaşenin çözünürlüğü, çevresindeki matbu yazılarla aynıdır. Kaşenin üzerinde herhangi bir 'ıslak' (wet) etki (mürekkep koyuluğu değişikli.
- **Madde 22** (kaçan hata): Madde 22, öğrenci imzası: Öğrenci imzası var, ıslak; PDF içinde ayrı resim yok. Model: ÖĞRENCİNİN ONAYI kutusunda, 'Deniz Koç' adlı öğrencinin imzası yer almaktadır. Görüntüde öğrencinin onay kutusundaki imzası yer almaktadır. İmza, kâğıt üzerine mürekkeple yazılmış gibi görünmektedir. Kenarları hafif dağınık, çizgi kalınlığı değişken, altındaki matbu yazılarla üst üste binmiş durumdadır. Bu özellikler, ıslak (wet) imza olduğunu gösterir. Ayrıca, imzanın çevresinde düz renkli bir zemin yoktur, kenarları keskin değildir ve çözünürlüğü belgenin geri kalanıyla aynıdır.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`

### ek1_10.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('3120007890', '3120007891'), ('bilgi@hayalelektronik.example.com',))`

### ek1_11.pdf
- **Madde 11** (kaçan hata): Madde 11, yurt dışı stajı: E geçerli.
- Alan `abroad`: beklenen boş, okunan `E`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_12.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`

### ek1_13.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası ıslak görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında bir imza bulunmaktadır. Bu imza, yetkili kişinin imzasıdır. Görüntüde, 'Imza / Kaşe' etiketi altında bir imza ve bir kaşe bulunmaktadır. Ancak, 'yetkilinin imzası' olarak belirtilen alanın içindeki imza, kaşenin üzerine çizilmiş gibi görünmektedir. Bu nedenle, 'imza' olarak tanımlanan işaret, kaşenin üzerine yerleştirilmiş bir imzadır. Ancak, bu imza, kaşenin üzerine basılmış bir imza değil, bir çizgiyle çizilmiş bir imzadır. Bu çizgi, kaşenin üzerine çizilmiş olup, kaşenin üzerine basılmış bir imza değildir. Bu nedenle, 'wet' (ıslak) olup olmadığı belirlenemez. Ancak, imza, kaşenin üzerine çizilmiş bir çizgi olduğu için, 'wet' olmayabilir. Ayrıca, imz.
- **Madde 25** (yanlış red): Madde 25, form başlık kutusu: Başlık kutusundaki bilgiler, ilk sürümün değerlerini taşır. Revizyon Tarihi boş, Revizyon No 00'dur. Bu, güncel sürümle çelişir. Bu nedenle, bilgiler değiştirilmiştir.
- Alan `employee_count`: beklenen `elli`, okunan `20`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004568',), ('info@denemebilisim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`, okunan `(('2320004568',), ('info@denemebilisim.example.com',))`

### ek1_14.pdf
- Alan `student_name`: beklenen `İrem Aksoy`, okunan `Irem Aksoy`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003411',), ('kariyer@ornektek.example.com',))`

### ek1_15.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('3120007890', '3120007891'), ('bilgi@hayalelektronik.example.com',))`

### ek1_16.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_17.pdf
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Belgedeki başlık kutusundaki değerler, belgenin geçerli sürümü olan 'Doküman No MF-STJ-FR-01', 'İlk Yayın Tarihi 05.10.2021', 'Revizyon No 00' ve 'Sayfa No 1/1' değerlerini içerir. Bu değerler, belgenin güncel sürümüne ait olan 'KDYS.FR.0296' ve '08.07.2026' gibi değerlerle karıştırılmamıştır. Bu nedenle başlık kutusundaki bilgiler değiştirilmemiştir.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001235',), ('ik@kurguyazilim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`, okunan `(('2660001235',), ('ik@kurguyazilim.example.com',))`

### ek1_18.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İşveren veya yetkili bölümündeki 'İmza / Kaşe' kutusunda, kaşenin yanında bir imza bulunmaktadır. Bu imza, yetkili bir kişinin onayını temsil eder. Görüntüde, 'Imza / Kaşe' etiketi altında bir imza ve bir kaşe bulunmaktadır. Ancak, 'authority_signature' (yetkilinin imzası) olarak belirtilen alan, görüntüdeki 'Imza / Kaşe' etiketiyle eşleşen yerde sadece kaşe görülmektedir. İmza, kaşenin üzerinde yer almakta olup, bu da 'yetkilinin imzası' olarak kabul edilebilir. Ancak, görüntüdeki 'Imza / Kaşe' etiketi altında yer alan imza, kaşenin üzerine basılmış gibi görünmektedir. Bu nedenle, 'wet' (ıslak) olup olmadığına karar vermek için imzanın mürekkep kalınlığı, kenarları ve matbu yazılarla üst üste binme durumu incelenmelidir. Ancak, görüntüde.
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Belgede sağ üstteki başlık kutusundaki değerler, güncel sürümün değerlerini tam olarak yansıtmaktadır. Doküman No, İlk Yayın Tarihi, Revizyon Tarihi, Revizyon No ve Sayfa No tümüyle doğru ve tutarlıdır. Değiştirilme veya karışıklık yoktur.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_19.pdf
- **Madde 8** (kaçan hata): Madde 8, firma e-postası: murat.esen@ornektek.example.com geçerli.
- **Madde 25** (yanlış red): Madde 25, form başlık kutusu: Revizyon Tarihi boş, Revizyon No 00. Bu değerler güncel sürümle çelişiyor. Güncel sürümde Revizyon Tarihi 08.07.2026 ve Revizyon No 01 olmalıdır. Bu nedenle bilgiler değiştirilmiş.
- Alan `company_email`: beklenen boş, okunan `murat.esen@ornektek.example.com`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003410', '2160003411'), ())`

### ek1_21.pdf
- **Madde 9** (kaçan hata): Madde 9, firma çalışan sayısı: Firma çalışan sayısı '20 iş günü' olarak girilmiştir.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası ıslak görünmüyor; yetkilinin imzası resim olarak yapıştırılmış görünüyor (kenarları keskin). Model: İmza / Kaşe kutusunda, kaşenin yanında bir imza bulunmaktadır. Bu imza, 'İmza / Kaşe' kutusunun içinde yer alır. Görüntüde, 'Imza / Kaşe' etiketi altında bir imza ve bir kaşe bulunmaktadır. Ancak, 'authority_signature' (yetkilinin imzası) olarak belirtilen alan, yalnızca kaşenin üstünde yer alan imza ile ilişkilendirilmiştir. Bu imza, kaşenin üzerine atılmış gibi görünmektedir. Ancak, bu imza, kaşenin üzerine basılmış bir imza olduğu için 'wet' (ıslak) olabilir. Ancak, görüntüde imzanın kenarları keskin ve düzgün, mürekkep koyuluğu eşit, kenarları dağınık değil, matbu yazılarla üst üste binmemektedir. Bu durum, imzanın bir resim olarak eklenmiş olması veya kaşenin üzerine basılmış bir imza olmasına karşı.
- **Madde 25** (yanlış red): Madde 25, form başlık kutusu: Başlık kutusundaki değerler, 'İlk Yayın Tarihi' ve 'Revizyon No' hariç, ilk sürümün değerlerini taşır. Ancak, 'Revizyon Tarihi' boş bırakılmıştır. Bu, güncel sürümün değerlerini eksik tutar. Bu nedenle, madde 25 yanlıştır.
- Alan `employee_count`: beklenen boş, okunan `20`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_22.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`

### ek1_23.pdf
- **Madde 13** (kaçan hata): Madde 13, cumartesi çalışma: H geçerli.
- Alan `employee_count`: beklenen `elli`, okunan `10`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `saturday_work`: beklenen boş, okunan `H`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_24.pdf
- **Madde 5** (kaçan hata): Madde 5, firma adı: Örnek Teknoloji A.Ş. yazılmış.
- Alan `company_name`: beklenen boş, okunan `Örnek Teknoloji A.Ş.`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`
