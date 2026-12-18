# Aşama 3: Akademik takvim, iş günü hesabı ve madde 26

Tarih: 18.12.2026 · Geliştirme sırası adımı: 3 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Madde 26'yı (staj tarihleri staj yapmaya uygun mu) yazmak. Bunun için akademik takvim ve tatil verisi ile bir iş günü hesaplayıcısı gerekir. Hesaplayıcı ileride Bilgi Merkezi'ndeki tarih hesaplayıcısında (GR-08) da kullanılabilir.

## Takvimin servise ulaşması: seçilen yol

CLAUDE.md takvimin kodda sabit yazılmamasını, `academic_calendar` ve `holidays` tablolarından okunmasını istiyor. Ama veritabanının tek sahibi web uygulaması ve denetim servisi veritabanına dokunmuyor. Değerlendirilen yollar:

| Yol | Açıklama | Karar |
|---|---|---|
| A | Takvim iş günü fonksiyonlarına parametre olarak verilir. İlk veri `data/akademik_takvim.json` dosyasında. 7. adımda veritabanı bu dosyadan doldurulur; web uygulaması her denetim isteğinde takvimi servise gönderir. | **Seçildi** (kullanıcı onayı, 18.12.2026) |
| B | Denetim servisi veritabanını doğrudan okur. | "Web uygulaması tek sahip" kuralını deler |
| C | Takvim Python kodunun içine yazılır. | CLAUDE.md yasaklıyor |

Takvim, denetim bağlamında (`CheckContext.calendar`) taşınır. Web uygulaması bunu `data/akademik_takvim.json` ile aynı biçimde gönderecek (`calendar_from_dict`).

## Yapılanlar

| Dosya | İçerik |
|---|---|
| `data/akademik_takvim.json` | Kural belgesindeki akademik takvim (2022-23 … 2026-27) ve yaz dönemine düşen bayramlar (2023–2027) |
| `denetim/takvim/veri.py` | `AcademicYear`, `AcademicCalendar`, `calendar_from_dict`, `load_calendar` |
| `denetim/takvim/is_gunu.py` | `is_workday`, `count_workdays` (iki uç dahil), `add_workdays` (20. iş gününün tarihi) |
| `denetim/kurallar/maddeler.py` | `check_internship_period` (madde 26), `RULE_CHECKS`'e eklendi |
| `denetim/kurallar/alanlar.py` | `Ek1Fields.internship_days` ("Yapacağı Staj Türü ve Gün Sayısı" alanı), `CheckContext.calendar` |

## Madde 26'nın koşulları

1. Gün Sayısı alanında 20 yazar.
2. Başlama ve bitiş tarihleri arasında (iki gün dahil) tam 20 iş günü vardır. Pazar ve bayramlar sayılmaz; cumartesi, madde 13'te `E` ya da `Evet` yazıyorsa sayılır.
3. Staj, bahar bütünleme sınavlarının son gününden sonra başlar.
4. Staj, sonraki güz yarıyılının ilk gününden önce biter.

Bütün sorunlar tek bir gerekçede birlikte yazılır. İş günü sayısı yanlışsa gerekçe, 20 iş gününün hangi gün bittiğini de söyler:

> Madde 26, staj tarihlerinin uygunluğu: 20.07.2026 – 21.08.2026 arası 25 iş günü; 20.07.2026 başlangıçla 20 iş günü 14.08.2026 tarihinde biter.

## Verilen kararlar

| Durum | Karar | Kaynak |
|---|---|---|
| Takvimi olmayan yaz (2028) ya da güz başlangıcı yayımlanmamış yaz (2027) | Madde yanlış; gerekçe "akademik takvim girilmemiş / henüz yok; komisyon takvimi girince belge yeniden denetlenecek" | Kullanıcı onayı (seçenek a) |
| Gün Sayısı alanı | `20`, `20 gün`, `20 iş günü` doğru; yazıyla "yirmi" yanlış | Önerildi, itiraz edilmedi |
| 28 Ekim (yarım gün) | İş günü sayılmaz. Yaz stajı güz yarıyılından önce bitmek zorunda olduğundan pratikte etkisi yok | Önerildi, itiraz edilmedi |
| Kurban Bayramı arifesi | Kural belgesindeki aralık olduğu gibi alındı; arife günü de tam gün tatil (ör. 2023: 27.06–01.07) | Kural belgesi |
| Hangi eğitim yılı | Bahar bütünleme sınavları stajın başladığı yılda biten eğitim yılı | Tasarım |
| Madde 13 geçersizse | Cumartesiler sayılmaz (yalnızca `E`/`Evet` sayılır); madde 13 ayrıca yanlış olur | Kural belgesi, madde 13 |
| Tarihler okunamazsa | Madde 26 yanlış; madde 12 de yanlış olur | Tasarım |

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| `pytest` | 304/304 geçti (bu aşamada 67 yeni test) |
| Kural belgesindeki örnekler | 03.08–28.08.2026 doğru; Örnek 19 (25 iş günü) yanlış; Örnek 01 (güz yarıyılı) yanlış |
| JSON ile kural belgesi | Akademik takvim tablosundaki 20 değer ve 5 Kurban Bayramı aralığı betikle karşılaştırıldı, hepsi aynı |
| "Yaz stajı yapılabilecek dönem" | Veriden hesaplanan beş dönem (bütünleme sonu + 1 gün … güz başlangıcı − 1 gün), belgedeki tabloyla aynı |

## Kalanlar ve notlar

- CLAUDE.md'deki klasör yapısında `data/` yok; README'ye eklendi.
- Kural belgesi yalnızca yaz dönemine düşen bayramları listeliyor (Ramazan Bayramı, 1 Mayıs, 19 Mayıs gibi günler yok). Dönem içi staj (EK-1A) kuralları eklendiğinde bu günler de veriye girmeli.
- 2027-28 takvimi yayımlanınca `next_fall_start` doldurulmalı (komisyon, GR-80).
- Veritabanı tabloları ve seed: 7. adım. Web uygulamasının takvimi denetim isteğiyle göndermesi: 9. adım.
