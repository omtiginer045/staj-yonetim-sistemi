# Değerlendirme: gemini / gemini-3.5-flash-lite

Tarih: 18.12.2026 · Talimat sürümü: 1 · Denetlenen belge: 23 · Okunamayan: 0 · Önbellekten: 23

> Kapsam: kural türündeki maddeler. Model maddeleri (0, 9, 10, 19, 20, 22, 25) 6. adımda eklenecek. Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli).

## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)

| Ölçüt | Sonuç | Hedef | Durum |
|---|---|---|---|
| Yakalanan bilinçli hata | 20/22 (%90,9) | en az %80 | ✅ |
| Reddedilen temiz belge | 0/10 | 0 | ✅ |

## Madde bazında

Yakalanan hata: etiket yanlış, sistem de yanlış dedi. Yanlış red: etiket doğru, sistem yanlış dedi. Kaçan hata: etiket yanlış, sistem doğru dedi.

| Madde | Konu | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |
|---|---|---|---|---|---|---|
| 1 | öğrenci numarası | 23 | 23 (%100) | 1 | 0 | 0 |
| 2 | öğrencinin adı soyadı | 23 | 23 (%100) | 1 | 0 | 0 |
| 3 | TC kimlik numarası | 23 | 23 (%100) | 1 | 0 | 0 |
| 4 | öğrencinin e-postası ve telefonu | 23 | 23 (%100) | 1 | 0 | 0 |
| 5 | firma adı | 23 | 23 (%100) | 1 | 0 | 0 |
| 6 | faaliyet alanı | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 7 | firma telefonu | 23 | 23 (%100) | 1 | 0 | 0 |
| 8 | firma e-postası | 23 | 23 (%100) | 1 | 0 | 0 |
| 11 | yurt dışı stajı | 23 | 23 (%100) | 1 | 0 | 0 |
| 12 | staj başlama ve bitiş tarihleri | 23 | 23 (%100) | 1 | 0 | 0 |
| 13 | cumartesi çalışma | 23 | 23 (%100) | 1 | 0 | 0 |
| 14 | ücret | 23 | 22 (%95,7) | 0 | 0 | 1 |
| 15 | yetkilinin adı soyadı | 23 | 23 (%100) | 1 | 0 | 0 |
| 16 | yetkilinin görev unvanı | 23 | 23 (%100) | 1 | 0 | 0 |
| 17 | yetkilinin e-postası | 23 | 23 (%100) | 1 | 0 | 0 |
| 18 | yetkilinin telefonu | 23 | 23 (%100) | 1 | 0 | 0 |
| 21 | onay tarihi ve teslim | 23 | 23 (%100) | 2 | 0 | 0 |
| 26 | staj tarihlerinin uygunluğu | 23 | 23 (%100) | 4 | 0 | 0 |
| **Toplam** | | 414 | 412 (%99,5) | 20 | 0 | 2 |

## Alan okuma doğruluğu

Modelin okuduğu değer, belgeye yazılan değerle karşılaştırıldı (boşluklar sadeleştirilerek; boş, `-`, `—` ve `yok` eşit sayıldı). Kaşelerde var/yok ve kaşedeki telefon ile e-posta karşılaştırıldı.

| Alan | Doğru / toplam |
|---|---|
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

Ortalama 15.1 sn, en uzun 81.1 sn; 1 belge 60 saniyeyi aştı. Süreye 429/503 sonrası bekleyip yeniden denemeler dahildir.

| Belge | Süre (sn) | Deneme |
|---|---|---|
| ek1_01.pdf | 7.5 | 1 |
| ek1_02.pdf | 35.7 | 2 |
| ek1_03.pdf | 15.3 | 2 |
| ek1_04.pdf | 4.4 | 1 |
| ek1_05.pdf | 3.9 | 1 |
| ek1_06.pdf | 19.5 | 2 |
| ek1_07.pdf | 17.9 | 2 |
| ek1_08.pdf | 7.9 | 1 |
| ek1_09.pdf | 5.2 | 1 |
| ek1_10.pdf | 81.1 | 4 |
| ek1_11.pdf | 18.0 | 2 |
| ek1_12.pdf | 7.3 | 1 |
| ek1_13.pdf | 50.9 | 3 |
| ek1_14.pdf | 15.7 | 2 |
| ek1_15.pdf | 4.5 | 1 |
| ek1_16.pdf | 5.4 | 1 |
| ek1_17.pdf | 16.8 | 2 |
| ek1_18.pdf | 5.8 | 1 |
| ek1_19.pdf | 4.3 | 1 |
| ek1_21.pdf | 3.8 | 1 |
| ek1_22.pdf | 5.7 | 1 |
| ek1_23.pdf | 7.6 | 1 |
| ek1_24.pdf | 3.8 | 1 |

## Farklar

### ek1_03.pdf
- Alan `company_email`: beklenen boş, okunan `kariyer@emektek.example.com`
- Alan `company_phones`: beklenen boş, okunan `('0216 000 34 10',)`
- Alan `company_stamp.present`: beklenen `True`, okunan `False`
- Alan `company_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `((), ())`
- Alan `authority_stamp.contact`: beklenen `(('2160003410', '2160003411'), ('kariyer@ornektek.example.com',))`, okunan `(('2160003410', '2160003411'), ('kariyer@emektek.example.com',))`

### ek1_21.pdf
- **Madde 14** (kaçan hata): Madde 14, ücret: Hayır geçerli.
- Alan `paid`: beklenen `Hayir`, okunan `Hayır`

### ek1_23.pdf
- **Madde 6** (kaçan hata): Madde 6, faaliyet alanı: 3 Bilgisayar, 1 Elektrik-Elektronik yazılmış.
- Alan `company_activity`: beklenen boş, okunan `3 Bilgisayar, 1 Elektrik-Elektronik`
