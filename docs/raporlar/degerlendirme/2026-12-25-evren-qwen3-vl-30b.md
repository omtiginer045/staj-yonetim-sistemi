# Değerlendirme: evren / qwen3-vl-30b

Tarih: 25.12.2026 · Küme: geliştirme (sentetik, test_seti ile üretilir) · Talimat sürümü: çıkarım 1, karar 2, kesit 1 · Denetlenen belge: 24 · Okunamayan: 0 · Önbellekten: 24

> Kapsam: kural maddeleri (model okur, kod karar verir), model maddeleri (0, 9, 10, 25) ve model + PDF incelemesi maddeleri (19, 20, 22). Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli; belge EK-1A tanınırsa diğer maddeler denetlenmez).

## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)

| Ölçüt | Sonuç | Hedef | Durum |
|---|---|---|---|
| Yakalanan bilinçli hata | 33/41 (%80,5) | en az %80 | ✅ |
| Reddedilen temiz belge | 1/5 (ek1_02.pdf) | 0 | ❌ |

## Madde bazında

Yakalanan hata: etiket yanlış, sistem de yanlış dedi. Yanlış red: etiket doğru, sistem yanlış dedi. Kaçan hata: etiket yanlış, sistem doğru dedi.

| Madde | Konu | Karar türü | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|---|
| 0 | belge türü | model | 24 | 24 (%100) | 2 | 0 | 0 |
| 1 | öğrenci numarası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 2 | öğrencinin adı soyadı | kural | 23 | 23 (%100) | 1 | 0 | 0 |
| 3 | TC kimlik numarası | kural | 23 | 23 (%100) | 1 | 0 | 0 |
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
| 25 | form başlık kutusu | model | 23 | 20 (%87,0) | 1 | 1 | 2 |
| 26 | staj tarihlerinin uygunluğu | kural | 23 | 22 (%95,7) | 4 | 1 | 0 |
| **Toplam** | | | 576 | 562 (%97,6) | 33 | 6 | 8 |
| Toplam: kural | | | 414 | 409 (%98,8) | 18 | 1 | 4 |
| Toplam: model | | | 93 | 89 (%95,7) | 4 | 1 | 3 |
| Toplam: model + PDF | | | 69 | 64 (%92,8) | 11 | 4 | 1 |

## Önceki raporla karşılaştırma

Önceki: `2026-12-24-evren-qwen3-vl-30b.json` (evren / qwen3-vl-30b; talimatlar: çıkarım 1, karar 2, kesit 1). Şimdi: talimatlar çıkarım 1, karar 2, kesit 1.

Yakalanan hata: önce 35/41, şimdi 33/41. Reddedilen temiz belge: önce 4/5 (ek1_01.pdf, ek1_02.pdf, ek1_03.pdf, ek1_05.pdf), şimdi 1/5 (ek1_02.pdf).

| Madde | Doğru karar (önce → şimdi) | Yanlış red (önce → şimdi) | Kaçan hata (önce → şimdi) |
|---|---|---|---|
| 3 (TC kimlik numarası) | 22 → 23 | 1 → 0 | 0 → 0 |
| 8 (firma e-postası) | 23 → 22 | 0 → 0 | 0 → 1 |
| 9 (firma çalışan sayısı) | 19 → 22 | 3 → 0 | 1 → 1 |
| 11 (yurt dışı stajı) | 21 → 22 | 1 → 0 | 1 → 1 |
| 19 (kaşe) | 18 → 22 | 5 → 1 | 0 → 0 |
| 20 (yetkilinin imzası) | 12 → 20 | 11 → 3 | 0 → 0 |
| 25 (form başlık kutusu) | 21 → 20 | 1 → 1 | 1 → 2 |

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
| ek1_11.pdf | 1 | (178, 598, 274, 638) | 229×92 | 170 | #76a870 | öğrenci imzası | 22: doğru → yanlış |

**Model ile PDF incelemesinin ayrıştığı yerler:**

- ek1_06.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_06.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_07.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 20: model ıslak dedi, PDF'te ayrı resim var.
- ek1_08.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.
- ek1_11.pdf, madde 22: model ıslak dedi, PDF'te ayrı resim var.

**Model işareti gördü ama yerini geçerli bir kutuyla bildirmedi (PDF incelemesi yapılamadı):**

- Yok.

## Kaşe ve imza kesitleri: koşul bazında

Model her işaretin kesitinde kural belgesindeki koşulları ayrı ayrı yanıtladı. Hücreler: koşulun tetiklendiği işaret sayısı / değerlendirilen işaret; parantez içinde etiketi doğru olan (temiz) işaretlerde tetiklenme sayısı, yani yanlış reddin hangi koşuldan geldiği.

| Madde | Değerlendirilen | Görünmüyor | Islak değil | Düz zemin | Keskin kenar | Farklı çözünürlük |
|---|---|---|---|---|---|---|
| 19 (kaşe) | 23 | 1 (1) | 1 (0) | 3 (0) | 3 (0) | 0 (0) |
| 20 (yetkilinin imzası) | 23 | 3 (2) | 1 (1) | 0 (0) | 0 (0) | 0 (0) |
| 22 (öğrenci imzası) | 23 | 0 (0) | 0 (0) | 0 (0) | 0 (0) | 0 (0) |

## Alan okuma doğruluğu

Modelin okuduğu değer, belgeye yazılan değerle karşılaştırıldı (boşluklar sadeleştirilerek; boş, `-`, `—` ve `yok` eşit sayıldı). Kaşelerde var/yok ve kaşedeki telefon ile e-posta karşılaştırıldı.

| Alan | Doğru / toplam |
|---|---|
| `employee_count` | 16/23 (%69,6) |
| `engineer_count` | 23/23 (%100) |
| `student_number` | 23/23 (%100) |
| `student_name` | 21/23 (%91,3) |
| `tc_number` | 23/23 (%100) |
| `student_email` | 23/23 (%100) |
| `student_phone` | 23/23 (%100) |
| `company_name` | 22/23 (%95,7) |
| `company_activity` | 23/23 (%100) |
| `company_email` | 21/23 (%91,3) |
| `abroad` | 22/23 (%95,7) |
| `internship_days` | 1/23 (%4,3) |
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
| `company_stamp.contact` | 2/23 (%8,7) |
| `authority_stamp.present` | 23/23 (%100) |
| `authority_stamp.contact` | 17/23 (%73,9) |

## Süre (FO-07: belge başına en çok 60 sn)

Ortalama 17.6 sn, en uzun 23.2 sn; 0 belge 60 saniyeyi aştı. Süre model çağrılarının (alan çıkarımı, model kararı, kesit değerlendirmesi) toplamıdır; 429/503 sonrası bekleyip yeniden denemeler dahildir. Önbellekteki süre, isteğin ilk gönderildiği çalıştırmanınkidir.

| Belge | Çıkarım (sn) | Karar (sn) | Kesit (sn) | Toplam (sn) | Deneme |
|---|---|---|---|---|---|
| ek1_01.pdf | 4.5 | 7.2 | 10.8 | 22.5 | 3 |
| ek1_02.pdf | 4.2 | 7.5 | 7.9 | 19.6 | 3 |
| ek1_03.pdf | 4.0 | 6.5 | 5.3 | 15.8 | 3 |
| ek1_04.pdf | 3.1 | 5.6 | 4.0 | 12.7 | 3 |
| ek1_05.pdf | 4.1 | 6.3 | 5.8 | 16.2 | 3 |
| ek1_06.pdf | 3.6 | 5.6 | 12.0 | 21.2 | 3 |
| ek1_07.pdf | 4.2 | 6.6 | 4.1 | 14.9 | 3 |
| ek1_08.pdf | 4.2 | 7.8 | 2.8 | 14.8 | 3 |
| ek1_09.pdf | 4.2 | 6.8 | 7.0 | 18.0 | 3 |
| ek1_10.pdf | 5.2 | 6.1 | 5.4 | 16.7 | 3 |
| ek1_11.pdf | 4.8 | 7.7 | 3.3 | 15.8 | 3 |
| ek1_12.pdf | 5.6 | 6.3 | 9.6 | 21.5 | 3 |
| ek1_13.pdf | 4.3 | 6.7 | 3.0 | 14.0 | 3 |
| ek1_14.pdf | 4.0 | 6.7 | 5.0 | 15.7 | 3 |
| ek1_15.pdf | 5.7 | 5.8 | 3.5 | 15.0 | 3 |
| ek1_16.pdf | 4.1 | 8.4 | 3.1 | 15.6 | 3 |
| ek1_17.pdf | 5.0 | 7.3 | 3.7 | 16.0 | 3 |
| ek1_18.pdf | 6.0 | 9.7 | 7.5 | 23.2 | 3 |
| ek1_19.pdf | 5.6 | 7.8 | 8.8 | 22.2 | 3 |
| ek1_20.pdf | 4.6 | 7.2 | 3.0 | 14.8 | 3 |
| ek1_21.pdf | 4.5 | 8.3 | 3.3 | 16.1 | 3 |
| ek1_22.pdf | 4.7 | 8.1 | 5.7 | 18.5 | 3 |
| ek1_23.pdf | 5.2 | 8.8 | 6.2 | 20.2 | 3 |
| ek1_24.pdf | 4.2 | 8.1 | 8.5 | 20.8 | 3 |

## Farklar

### ek1_01.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`

### ek1_02.pdf
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: İmza / Kaşe kutusunda, 'Deneme Bilişim Ltd. Şti.' adlı firmanın yetkilisi Fatma Yalçın'ın imzası, kaşenin hemen yanında yer almaktadır. Görüntüde, 'Imza / Kaşe' etiketi altında bir imza ve bir kaşe bulunmaktadır. Ancak, 'authority_signature' olarak belirtilen işaret, yalnızca imza veya kaşe olabilir. Görüntüdeki 'Imza / Kaşe' alanındaki mavi renkli, dikdörtgen biçimdeki işaret, bir kaşedir. Bu kaşenin üzerinde bir imza da yer alıyor, ancak bu imza ayrı bir işaret olarak değerlendirilir. 'authority_signature' ifadesi, genellikle yetkilinin imzasını ifade eder. Görüntüdeki imza, kaşenin üzerinde yer almakla birlikte, kaşenin kendisi de bir imza değil, bir kaşedir. Bu nedenle, 'authority_signature' olarak tanımlanan işaret, bu gö.
- Alan `employee_count`: beklenen `elli`, okunan `3`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_03.pdf
- Alan `company_email`: beklenen boş, okunan `karlyer@ornektek.example.com`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_phones`: beklenen boş, okunan `('0216 000 34 10',)`
- Alan `company_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003410', '2160003411'), ('karlyer@ornektek.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003410', '2160003411'), ('karlyer@ornektek.example.com',))`

### ek1_04.pdf
- Alan `company_stamp.present`: beklenen `False`, okunan `True`

### ek1_05.pdf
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
- Alan `employee_count`: beklenen `elli`, okunan `20`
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
- **Madde 22** (kaçan hata): Madde 22, öğrenci imzası: Öğrenci imzası var, ıslak; PDF içinde ayrı resim yok. Model: ÖĞRENCİNİN ONAYI kutusunda, 'Tarih: 08.07.2026' tarihi altında bir imza bulunmaktadır. Bu imza, öğrencinin onayıdır. Görüntüde, 'ÖĞRENCİNİN ONAYI' bölümünde 'İmza:' yazısının hemen yanında bir imza alanı var. Bu alanda, kâğıt üzerine mürekkeple yazılmış bir imza görünüyor. İmzanın çizgileri, mürekkep koyuluğu ve kalınlığında değişiklikler var, kenarları hafif dağınık ve altındaki matbu yazılarla üst üste binmiş durumda. Bu, 'wet' (ıslak) imza özelliklerini sağlıyor. Ayrıca, imzanın çevresinde düz renkli bir zemin yok, kenarları keskin değil ve çözünürlüğü belgenin geri kalanıyla aynı. Bu nedenle, bu işaret bir 'wet' imza olarak tanımlanır.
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
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası ıslak görünmüyor. Model: İmza / Kaşe kutusunda, kaşenin yanında 'Sincan V.D. 000 000 0004' olarak imzalı bir imza bulunmaktadır. Görüntüde, 'Hayalet Elektronik San. ve Tic. Ltd. Şti.' adlı şirketin mühürünün üstünde bir imza yer alıyor. Ancak bu imza, mühürün üzerine basılmış gibi görünmüyor; mühür, kâğıt üzerine basılmış bir kaşe olarak görünüyor. İmza, mühürün üzerine çizilmiş gibi değil, mühürün üzerinde yer alıyor. Ancak bu imza, mühürle aynı düzlemde değil, mühürün üzerine basılmış gibi görünmüyor. İmza, mühürün üzerine çizilmiş gibi değil, mühürün üzerinde yer alıyor. Ancak bu imza, mühürle aynı düzlemde değil, mühürün üzerine basılmış gibi görünmüyor. İmza, mühürün üzerine çizilmiş gibi değil, mühürün üzerinde yu.
- **Madde 26** (yanlış red): Madde 26, staj tarihlerinin uygunluğu: gün sayısı 28 yazılmış; yaz stajı 20 iş günüdür.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `28`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('3120007890', '3120007891'), ('bilgi@hayalelektronik.example.com',))`

### ek1_16.pdf
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160000725', '8500000724'), ('ik@modelveri.example.org',))`

### ek1_17.pdf
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Belgedeki değerler, 'Doküman No: MF-STJ-FR-01', 'İlk Yayın Tarihi: 05.10.2021', 'Revizyon Tarihi: (boş)', 'Revizyon No: 00', 'Sayfa No: 1/1' şeklindedir. Bu değerler, sağlanan iki geçerli sürümle karşılaştırıldığında, herhangi bir alanın yanlış veya elle değiştirilmiş olması gibi bir sorun yoktur. Bu nedenle, başlık kutusundaki bilgiler değiştirilmemiştir.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2660001235',), ('ik@kurguyazilim.example.com',))`
- Alan `authority_stamp.contact`: beklenen `(('2660001234', '2660001235'), ('ik@kurguyazilim.example.com',))`, okunan `(('2660001235',), ('ik@kurguyazilim.example.com',))`

### ek1_18.pdf
- **Madde 19** (yanlış red): Madde 19, kaşe: Kaşe kesit görüntüsünde görünmüyor. Model: Sayfa 2'de 'İŞVEREN VEYA YETKİLİĞİN' bölümünde 'İmza / Kaşe' kutusunda, 'Deneme Bilişim Ltd. Şti.' adlı şirketin mühür (kaşe) bulunmaktadır. Görüntüde, belgenin kendi çözünürlüğüyle kesilmiş bir alan sunulmuştur. Bu alanda, kaşe veya imza gibi bir işaret görsel olarak görünmemektedir. Görüntü, sadece beyaz bir kâğıt yüzeyini göstermektedir; herhangi bir kaşe, imza, matbu yazı veya çizgi izlenmemektedir. Ayrıca, belgenin geri kalanı olarak kabul edilebilecek bir alan yoktur. Bu nedenle, işaretin varlığına dair herhangi bir görsel kanıt yoktur.
- **Madde 20** (yanlış red): Madde 20, yetkilinin imzası: Yetkilinin imzası kesit görüntüsünde görünmüyor. Model: Sayfa 2'de 'İŞVEREN VEYA YETKİLİĞİN' bölümünde 'İmza / Kaşe' kutusunda, kaşenin yanında bir imza bulunmaktadır. Görüntüde, yetkilinin imzası olarak tanımlanan bir işaretin görünümü yoktur. Görüntü, tamamen beyaz ve düz bir arka plana sahiptir; herhangi bir metin, çizgi, imza veya kaşe izi bulunmamaktadır. Bu nedenle, imza görünür değil, ıslak değil, düz renkli bir zemin yok, kenarları keskin değil ve çözünürlük farkı da yoktur.
- **Madde 25** (kaçan hata): Madde 25, form başlık kutusu: Belgede sağ üstteki başlık kutusundaki değerler, güncel sürümün değerlerini tam olarak yansıtmaktadır. Doküman No, İlk Yayın Tarihi, Revizyon Tarihi, Revizyon No ve Sayfa No tümüyle doğru ve tutarlıdır. Hiçbir alan değiştirilmiş veya eksik değildir.
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2320004567', '2320004568'), ('info@denemebilisim.example.com',))`

### ek1_19.pdf
- **Madde 8** (kaçan hata): Madde 8, firma e-postası: murat.esen@ornektek.example.com geçerli.
- **Madde 25** (yanlış red): Madde 25, form başlık kutusu: Revizyon Tarihi boş, Revizyon No 00. Bu değerler, güncel sürümün değerlerinden farklıdır. Güncel sürümde Revizyon Tarihi 08.07.2026 ve Revizyon No 01 olmalıdır. Bu nedenle bilgiler değiştirilmiş.
- Alan `company_email`: beklenen boş, okunan `murat.esen@ornektek.example.com`
- Alan `internship_days`: beklenen `20 iş günü`, okunan `20`
- Alan `company_stamp.present`: beklenen `False`, okunan `True`
- Alan `company_stamp.contact`: beklenen `((), ())`, okunan `(('2160003410', '2160003411'), ())`

### ek1_21.pdf
- **Madde 9** (kaçan hata): Madde 9, firma çalışan sayısı: Alan boş değil ve bir sayıya karşılık geliyor.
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
