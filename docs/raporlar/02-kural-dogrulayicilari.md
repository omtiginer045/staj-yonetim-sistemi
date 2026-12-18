# Aşama 2: Kural doğrulayıcıları ve ortak tanımlar

Tarih: 18.12.2026 · Geliştirme sırası adımı: 2 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Denetim kurallarındaki "kuralla karar" maddelerini saf fonksiyonlar olarak yazmak: model alandaki değeri okur, doğru/yanlış kararını kod verir. Model gerekmez.

## Kapsam

17 madde: 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 21.

Madde 26 da kuralla karar türündedir, ama akademik takvim ve tatil verisine dayandığı için 3. adımda (`denetim/takvim`) yazılacak.

## Yapı (`services/denetim/denetim/kurallar/`)

| Dosya | İçerik |
|---|---|
| `ortak.py` | Ortak tanımlar: `is_blank`, `parse_yes_no`, `parse_date`, `is_valid_email`, `normalize_phone` / `is_valid_phone` / `is_mobile_phone`, `is_extension`, `find_phones` / `find_emails` (kaşe metninde arama) |
| `alanlar.py` | `Ek1Fields`: modelin formdan okuyacağı ham alanlar (5. adım bu yapıyı dolduracak). `Stamp`: bir bölüme basılan kaşe ve üzerindeki metin. `CheckContext`: yükleme zaman damgası |
| `sonuc.py` | `ItemResult` ve CLAUDE.md'deki JSON biçimi (`madde`, `sonuc`, `gerekce`, `okunan_deger`, `karar_turu`) |
| `maddeler.py` | Her madde için bir doğrulayıcı, `RULE_CHECKS` (madde no → fonksiyon) ve `run_rule_checks` |

Kaşe istisnasında model yalnızca kaşenin var olup olmadığını ve üzerinde ne yazdığını okur. Kaşede telefon ya da e-posta bulunup bulunmadığına kod, aynı biçim kurallarıyla karar verir.

## Kurallarda yazmayan durumlar için verilen kararlar

Kullanıcıyla 18.12.2026'da kararlaştırıldı. Komisyon farklı karar verirse her biri tek bir yerde değişir.

| # | Durum | Karar |
|---|---|---|
| 1 | Büyük/küçük harf (`evet`, `HAYIR`, `YOK`) | Fark gözetilmez; Türkçe I/ı ve İ/i doğru çevrilir |
| 2 | `Hayir` (ı yerine i) | Yanlış; resmî evrak olduğu için yalnızca `E`, `H`, `Evet`, `Hayır` |
| 3 | İki haneli yıl (`03.08.26`) | Doğru; 2000'li yıl olarak okunur |
| 4 | Tek haneli gün/ay (`3.8.2026`) | Doğru |
| 5 | Kısaltılmış ay adı (`3 Ağu 2026`) | Yanlış; yalnızca ayın tam adı |
| 6 | Telefonda nokta (`0216.234.34.10`) | Yanlış; yalnızca boşluk, tire, parantez atılır |
| 7 | Madde 18'de dahili numara | 2–6 haneli rakam; önünde "dahili" ya da "dah." yazabilir |
| 8 | Madde 15'te unvan ve baş harf | Noktayla biten sözcükler (`Doç.`, `Dr.`, `H.`) kabul edilir; en az iki sözcük olmalı ve son sözcük (soyad) noktasız, en az iki harfli olmalı. `Dr. Yılmaz` doğru, yalnızca `Dr.` yanlış |
| 9 | Madde 2'de tireli ya da kesmeli ad (`Ayşe-Nur`, `O'Brien`) | Yanlış; kural "işaret yok" diyor. Yabancı harfler (`é`, `ñ`) harf sayılır |
| 10 | Madde 21'deki 20 gün | Takvim günü; yükleme günü Türkiye saatine (UTC+3) göre. Staj başlangıcı − yükleme günü ≥ 20 |
| 11 | Madde 1'deki "içinde bulunulan yıl" | Belgenin yükleme yılı |

## Kuralın harfiyen uygulanmasından doğan ve bilinmesi gereken sonuçlar

- **Telefon öneki:** Kural "baştaki +90, 90 ya da 0 atılır" diyor; yalnızca biri atılır. `+90 0532 123 45 67` bu yüzden yanlış sayılır.
- **Tarih ayraçları:** Bir tarihte farklı ayraçlar karışık kullanılabilir (`03.08/2026`); kural bunu yasaklamıyor.
- **TC kimlik numarasındaki ekler:** Numaradan sonra gelen rakam içermeyen her ek (`/ T.C.`, `/ Türk`, `/ Azerbaycan`) kabul edilir. 99 ile başlayan numaralarda uyruk ayrı alandan ya da bu ekten okunur.
- **Madde 21 ve 12'nin ilişkisi:** Staj başlama tarihi okunamazsa madde 12 ile birlikte madde 21 de yanlış olur, çünkü teslim süresi denetlenemez.
- **Madde 7'de birden fazla numara:** Model numaraları ayrı ayrı okur (`company_phones`). Biri bile geçerliyse madde doğrudur.

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| `pytest` | 237/237 geçti (ortak tanımlar 101, maddeler 131, iskelet 5) |
| Kural belgesindeki örnekler | Her doğru/yanlış örneği testte: `202313709045`, `201213709045`, `20231370904`, `0850 222 07 24`, `+90 216 234 3410`, `444 1 234`, `612 1400`, `Doç. Dr. Hüseyin GÜNEŞ`, `H. Alper Yılmaz`, dahili `10116`, Örnek 01, 03, 06, 07, 10, 11, 13, 14, 16 |

Örnek gerekçe: `Madde 7, firma telefonu: 612 1400 kısa numara; 10 haneli numara yazılmalı.`

## Kalanlar

- Madde 26 (iş günü) ve akademik takvim: 3. adım.
- Maddelerin veritabanında tutulması (no, başlık, tür, aktif mi, kural seti sürümü): 7. adım.
- `Ek1Fields`'i dolduracak alan çıkarımı: 5. adım.
