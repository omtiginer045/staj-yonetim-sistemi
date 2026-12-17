# EK-1 Zorunlu Staj Kabul Formu Denetim Kuralları

Balıkesir Üniversitesi Mühendislik Fakültesi, Bilgisayar Mühendisliği Staj Komisyonu

Komisyon üyelerinin ve yapay zekâ tabanlı belge denetim sisteminin aynı ölçütlerle karar vermesi için her maddenin "doğru" sayılma koşulunu tanımlar.

| Belge bilgisi | Değer |
|---|---|
| Denetlenen form | KDYS.FR.0296 |
| Kapsam | Yaz stajı (EK-1) |
| Kural sayısı | 25 |
| Hazırlanma | 17.10.2026 |
| Sürüm | 1 |

> Bu dosya, komisyonun `denetim_kurallari.html` belgesinin Markdown sürümüdür. İçerik değiştirilmeden aktarılmıştır. Çelişki olursa komisyonun özgün belgesi esastır.

## İçindekiler

- [Değerlendirme yöntemi](#değerlendirme-yöntemi)
- [Ortak tanımlar](#ortak-tanımlar)
- [Kurallar](#kurallar)
  - Belge: [0](#madde-0--belge-ek-1-yaz-stajı-formu-mu)
  - Öğrencinin: [1](#madde-1--öğrenci-numarası-doğru-biçimde-girilmiş-mi), [2](#madde-2--ad-ve-soyad-yalnızca-harflerden-mi-oluşuyor), [3](#madde-3--tc-kimlik-numarası-geçerli-mi), [4](#madde-4--öğrencinin-e-posta-adresi-ve-telefonu-girilmiş-mi-biçimleri-doğru-mu)
  - Staj yapılan yerin: [5](#madde-5--firma-adı-girilmiş-mi), [6](#madde-6--faaliyet-alanı-girilmiş-mi), [7](#madde-7--firma-telefon-numarası-girilmiş-mi-uygun-bir-numara-mı), [8](#madde-8--firma-e-posta-adresi-girilmiş-mi-uygun-biçimde-mi), [9](#madde-9--firma-çalışan-sayısı-girilmiş-mi), [10](#madde-10--mühendis-sayısı-ve-alanları-girilmiş-mi), [11](#madde-11--yurt-dışı-stajı-bilgisi-doğru-biçimde-girilmiş-mi), [12](#madde-12--staj-başlama-ve-bitiş-tarihleri-doğru-girilmiş-mi), [13](#madde-13--cumartesi-çalışma-bilgisi-doğru-biçimde-girilmiş-mi), [14](#madde-14--ücret-bilgisi-doğru-biçimde-girilmiş-mi)
  - İşveren veya yetkilinin: [15](#madde-15--yetkilinin-adı-soyadı-girilmiş-mi-yalnızca-harflerden-mi-oluşuyor), [16](#madde-16--yetkilinin-görev-unvanı-girilmiş-mi), [17](#madde-17--yetkilinin-e-posta-adresi-girilmiş-mi-doğru-biçimde-mi), [18](#madde-18--yetkilinin-telefon-numarası-girilmiş-mi-doğru-biçimde-mi), [19](#madde-19--kaşe-var-mı-ıslak-mı-resim-olarak-yapıştırılmamış-mı), [20](#madde-20--yetkilinin-imzası-var-mı-ıslak-mı-resim-olarak-yapıştırılmamış-mı)
  - Öğrencinin onayı: [21](#madde-21--onay-tarihi-doğru-mu-belge-zamanında-teslim-edilmiş-mi), [22](#madde-22--öğrenci-imzası-var-mı-ıslak-mı-resim-olarak-yapıştırılmamış-mı)
  - Form ve tarihler: [25](#madde-25--form-başlık-kutusundaki-bilgiler-değiştirilmemiş-mi), [26](#madde-26--staj-tarihleri-staj-yapmaya-uygun-mu)
  - [Kaldırılan maddeler (23, 24)](#kaldırılan-maddeler)
- [Akademik takvim](#akademik-takvim)

---

## Değerlendirme yöntemi

Çalışmada komisyonun kararları ile sistemin kararları madde madde karşılaştırılır.

1. İki komisyon üyesi bütün belgeleri birbirinden bağımsız olarak bu kurallara göre denetler.
2. Aynı belgeleri yapay zekâ tabanlı sistem denetler. Sistem yerel olarak çalışan görsel dil modelleriyle çalışır; belgeler ve kişisel veriler kurum dışına çıkmaz.
3. Her madde için karar "doğru" ya da "yanlış" olarak verilir; sistem kararının gerekçesini de yazar.
4. Karşılaştırma yalnızca iki komisyon üyesinin tam uzlaştığı maddelerde yapılır. Uzlaşılmayan madde, yalnızca o madde, değerlendirme dışında kalır; belgenin diğer maddeleri değerlendirilir.

### Karar türleri

| Etiket | Anlamı |
|---|---|
| **Kuralla karar** | Model alandaki değeri okur, karar kesin bir kuralla (kodla) verilir. |
| **Modelle karar** | Görsel dil modeli belgeye bakarak ve mantıksal değerlendirme yaparak karar verir. |
| **Model ve PDF incelemesi** | Model kararına ek olarak PDF dosyasının iç yapısı da incelenir. |

---

## Ortak tanımlar

Birden fazla kuralda geçen tanımlar. Kurallarda bu adlarla anılır.

### Boş sayılan değer

Hiçbir şey yazılmamışsa ya da yalnızca `-`, `—` veya `yok` yazılmışsa alan boş sayılır.

### E/H alanı

`E`, `H`, `Evet` ve `Hayır` doğrudur. Alan boşsa yanlıştır.

### Tarih biçimi

- Sıra gün, ay, yıl olmalıdır.
- Ayraç nokta, eğik çizgi ya da tire olabilir: `03.08.2026`, `03/08/2026`, `03-08-2026`
- Ay yazıyla da yazılabilir: `3 Ağustos 2026`
- Tarih takvimde gerçekten var olmalıdır.

### E-posta biçimi

- Tek bir `@` işareti bulunur.
- "@" işaretinden önceki kısım boş değildir.
- Alan adında en az bir nokta vardır (`gmail.com`).
- Adreste boşluk yoktur.

### Telefon biçimi

- Boşluk, tire, parantez atılır; baştaki `+90`, `90` ya da `0` atılır.
- Kalan kısım 10 hanedir: sabit hat 2, 3 ya da 4 ile; cep telefonu 5 ile; ya da 850 ile başlar.
- Ya da 444 ile başlayan 7 haneli numaradır.

### Kaşe istisnası

İlgili bölüme kaşe basılmışsa ve kaşede o bilgi (telefon, e-posta) yazıyorsa alan boş kalabilir. Alan doluysa yazılan değer yine kurala uymalıdır.

### Islak

Kaşe ya da imza kâğıda mürekkeple basılmış veya atılmıştır: mürekkep koyuluğu ve çizgi kalınlığı yer yer değişir, kenarlar hafif dağınıktır, kalemin bastırıldığı yerler belirgindir, altındaki matbu yazı ve çizgilerle üst üste biner.

### Resim olarak yapıştırılmamış

- Çevresinde düz renkli dikdörtgen bir zemin yoktur.
- Kenarları keskin değildir; çözünürlüğü belgenin geri kalanıyla aynıdır.
- PDF içinde ayrı bir resim olarak eklenmemiştir.
- Aynı görüntü başka belgelerde birebir tekrar etmez.

---

## Kurallar

Kurallar formdaki bölümlerin sırasıyla verilmiştir. Madde numaraları, belgede dikkat edilecekler listesindeki numaralardır. Örneklerdeki belge numaraları, 19 örnek belgelik inceleme kümesine aittir.

### Belge

#### Madde 0 — Belge EK-1 yaz stajı formu mu?

**Karar türü:** Modelle karar

- Sağ üst köşede `EK-1` yazar.
- Başlıkta `ZORUNLU STAJ KABUL FORMU (Yaz stajı)` yazar.
- Belgede `EK-1A` ya da "Dönem İçi" yazıyorsa belge çalışmaya alınmaz.
- Bu iki ibare birbiriyle çelişiyorsa (sağ üstte EK-1, başlıkta Dönem İçi) madde yanlıştır.

> **Not:** EK-1 yaz stajı, EK-1A dönem içi stajı formudur. Form yapısında başka farklar da vardır, ama temel ayırt edici bu ibaredir. Eski madde 24 (belge türü) bu maddeyle birleştirilmiştir.

### Öğrencinin

#### Madde 1 — Öğrenci numarası doğru biçimde girilmiş mi?

**Karar türü:** Kuralla karar

- 12 hanedir ve yalnızca rakamdan oluşur.
- `YYYY13709NNN` düzenine uyar.
- Giriş yılı (YYYY) 2015 ile içinde bulunulan yıl arasındadır. Bölüm 2015'te öğrenci almaya başlamıştır.

| Hane | Değer | Anlamı |
|---|---|---|
| 1–4 | YYYY | Giriş yılı |
| 5 | 1 | Birinci öğretim |
| 6–7 | 37 | Mühendislik Fakültesi |
| 8–9 | 09 | Bilgisayar Mühendisliği Bölümü |
| 10–12 | NNN | Öğrencinin sıra numarası |

- ✅ **Doğru:** `202313709045`
- ❌ **Yanlış:** `201213709045` (yıl 2015'ten önce), `20231370904` (11 hane)

#### Madde 2 — Ad ve soyad yalnızca harflerden mi oluşuyor?

**Karar türü:** Kuralla karar

- Alan boş değildir.
- Yalnızca harf (Türkçe harfler dahil) ve boşluk içerir; rakam ya da işaret yoktur.
- En az iki sözcükten (ad ve soyad) oluşur.
- Her sözcük en az iki harftir; Türkçede tek harfli ad yoktur.

#### Madde 3 — TC kimlik numarası geçerli mi?

**Karar türü:** Kuralla karar

- 11 hanedir ve yalnızca rakamdan oluşur.
- İlk hane 0 değildir.
- **10. hane:** 1., 3., 5., 7. ve 9. hanelerin toplamı 7 ile çarpılır; bundan 2., 4., 6. ve 8. hanelerin toplamı çıkarılır. Sonucun 10'a bölümünden kalan 10. haneye eşittir.
- **11. hane:** İlk 10 hanenin toplamının 10'a bölümünden kalan 11. haneye eşittir.
- Numara `99` ile başlıyorsa (yabancı kimlik numarası) uyruk da yazılmıştır.

> **Not:** Uyruk, 99 ile başlayan numaralar dışında denetlenmez. Numaranın yanına yazılan "/ T.C." ya da "/ Türk" gibi ekler kabul edilir. Yabancı kimlik numaraları da aynı doğrulama kurallarına uyar.

- ❌ **Yanlış:** Örnek 01: numara 99 ile başlıyor, uyruk yazılmamış.

#### Madde 4 — Öğrencinin e-posta adresi ve telefonu girilmiş mi, biçimleri doğru mu?

**Karar türü:** Kuralla karar

- E-posta ve telefon ikisi de yazılmıştır.
- E-posta, e-posta biçimine uyar.
- Telefon yalnızca cep telefonu olabilir: işaretler ve baştaki +90, 90 ya da 0 atıldıktan sonra 10 hanedir ve 5 ile başlar.

- ❌ **Yanlış:** Örnek 03 ve 16: telefon yazılmamış, yalnızca e-posta var.

### Staj yapılan yerin

#### Madde 5 — Firma adı girilmiş mi?

**Karar türü:** Kuralla karar

- Alan boş değildir.
- Bilgisayarla, elle ya da doğrudan o alana basılan kaşeyle yazılmış olabilir; kaşede firmanın adı yazar.

- ✅ **Doğru:** Örnek 07: firma adı alanına kaşe basılmış.

#### Madde 6 — Faaliyet alanı girilmiş mi?

**Karar türü:** Kuralla karar

- Alan boş değildir.
- Bilgisayarla, elle ya da kaşeyle yazılmış olabilir.
- Yalnızca alanın dolu olup olmadığına bakılır; faaliyet alanının içeriği denetlenmez.

#### Madde 7 — Firma telefon numarası girilmiş mi, uygun bir numara mı?

**Karar türü:** Kuralla karar

- Numara telefon biçimine uyar.
- Kısa ve dahili numaralar yanlıştır.
- Alana birden fazla numara yazılmışsa en az biri biçime uymalıdır.
- Kaşe istisnası geçerlidir: firma bölümüne kaşe basılmışsa ve kaşede telefon yazıyorsa alan boş olabilir.

- ✅ **Doğru:** `0850 222 07 24`, `+90 216 234 3410`, `444 1 234`
- ❌ **Yanlış:** Örnek 06: `612 1400` (kısa numara).

#### Madde 8 — Firma e-posta adresi girilmiş mi, uygun biçimde mi?

**Karar türü:** Kuralla karar

- Adres e-posta biçimine uyar.
- Kaşe istisnası geçerlidir: kaşe basılmışsa ve kaşede e-posta yazıyorsa alan boş olabilir.
- Kaşe basılmamışsa geçerli bir e-posta adresi yazılmış olmalıdır.

- ❌ **Yanlış:** Örnek 11: alan boş, kaşe de yok.

#### Madde 9 — Firma çalışan sayısı girilmiş mi?

**Karar türü:** Modelle karar

- Alan boş değildir.
- Yazılan değer bir sayıya karşılık gelir; rakamla ya da yazıyla yazılmış olabilir ("elli").
- Sayı sıfırdan büyüktür.
- Değerin bir sayı belirtip belirtmediğine model mantıksal değerlendirmeyle karar verir.

#### Madde 10 — Mühendis sayısı ve alanları girilmiş mi?

**Karar türü:** Modelle karar

- Sıfırdan büyük bir sayı yazılmıştır.
- Mühendislerin alanı da belirtilmiştir: bilgisayar, elektrik, elektronik, makine vb. Formdaki başlık "Mühendis Sayısı (Alan belirtilmesi)" olduğu için alan zorunludur.

- ✅ **Doğru:** `2 (Bilgisayar Mühendisi)`, `10 Elektronik, 20 Makine`
- ❌ **Yanlış:** Örnek 01: `18` (alan belirtilmemiş).

#### Madde 11 — Yurt dışı stajı bilgisi doğru biçimde girilmiş mi?

**Karar türü:** Kuralla karar

- E/H alanı kuralı uygulanır.

- ✅ **Doğru:** `H`, `Hayır`
- ❌ **Yanlış:** Örnek 13 ve 14: alan boş. Örnek 10: yalnızca "—".

#### Madde 12 — Staj başlama ve bitiş tarihleri doğru girilmiş mi?

**Karar türü:** Kuralla karar

- İki tarih de yazılmıştır.
- İkisi de tarih biçimine uyar.
- Başlama tarihi bitiş tarihinden öncedir.

#### Madde 13 — Cumartesi çalışma bilgisi doğru biçimde girilmiş mi?

**Karar türü:** Kuralla karar

- E/H alanı kuralı uygulanır.
- Değer "E" ya da "Evet" ise madde 26'daki iş günü hesabında cumartesiler de iş günü sayılır.

#### Madde 14 — Ücret bilgisi doğru biçimde girilmiş mi?

**Karar türü:** Kuralla karar

- E/H alanı kuralı uygulanır.

### İşveren veya yetkilinin

#### Madde 15 — Yetkilinin adı soyadı girilmiş mi, yalnızca harflerden mi oluşuyor?

**Karar türü:** Kuralla karar

- Madde 2'deki kurallar uygulanır.
- Unvanlar kabul edilir: `Doç. Dr. Hüseyin GÜNEŞ`
- Noktalı tek harf kısaltmaları kabul edilir: `H. Alper Yılmaz`
- Bilgisayarla, elle ya da isim kaşesiyle yazılmış olabilir.

#### Madde 16 — Yetkilinin görev unvanı girilmiş mi?

**Karar türü:** Kuralla karar

- Alan boş değildir.
- Bilgisayarla, elle ya da kaşeyle yazılmış olabilir.

- ✅ **Doğru:** Örnek 06: isim kaşesinde "Daire Başkanı" yazıyor.

#### Madde 17 — Yetkilinin e-posta adresi girilmiş mi, doğru biçimde mi?

**Karar türü:** Kuralla karar

- Adres e-posta biçimine uyar.
- Yetkili bölümüne basılan kaşede e-posta adresi yazıyorsa alan boş olabilir. Kişi kaşelerinde e-posta adresi genellikle bulunmaz.

#### Madde 18 — Yetkilinin telefon numarası girilmiş mi, doğru biçimde mi?

**Karar türü:** Kuralla karar

- Numara telefon biçimine uyar.
- Firmanın telefon numarası formda ya da kaşede yazılıysa dahili numara da doğru sayılır.
- Kaşe istisnası geçerlidir.

- ✅ **Doğru:** Firma numarası yazılıyken dahili numara (Örnek 06: `10116`).
- ❌ **Yanlış:** Örnek 16: alan boş, kaşede de numara yok.

#### Madde 19 — Kaşe var mı, ıslak mı, resim olarak yapıştırılmamış mı?

**Karar türü:** Model ve PDF incelemesi

- İmza/Kaşe kutusunda bir kaşe vardır. Firma kaşesi de, kişinin adını ve unvanını taşıyan isim kaşesi de geçerlidir.
- Kaşe ıslaktır.
- Kaşe resim olarak yapıştırılmamıştır.
- Üç koşuldan biri bile sağlanmıyorsa madde yanlıştır.

- ✅ **Doğru:** Örnek 06: isim kaşesi, ıslak.
- ❌ **Yanlış:** Örnek 01, 04, 05, 15: kaşe resim olarak eklenmiş. 04 ve 15'te birebir aynı kaşe görüntüsü var.

#### Madde 20 — Yetkilinin imzası var mı, ıslak mı, resim olarak yapıştırılmamış mı?

**Karar türü:** Model ve PDF incelemesi

- İmza, İmza/Kaşe kutusunun herhangi bir yerindedir; kaşenin üzerinde de yanında da olabilir.
- İmza ıslaktır.
- İmza resim olarak yapıştırılmamıştır.

### Öğrencinin onayı

#### Madde 21 — Onay tarihi doğru mu, belge zamanında teslim edilmiş mi?

**Karar türü:** Kuralla karar

- Öğrenci onayı kısmına tarih yazılmıştır ve tarih biçimine uyar.
- Onay tarihi, belgenin yükleme tarihinden sonra değildir.
- Belgenin yükleme tarihi, staj başlangıcından en az 20 gün öncedir.

> **Not:** Formdaki notta "staj başlangıç tarihinden yirmi (20) gün önce teslim eder" yazar; kural kâğıttaki bu ifadeye göre uygulanır. "Teslim" belgenin sisteme yüklenmesi olarak yorumlanır; bütün belgelerin yükleme tarihi bilinmektedir.

#### Madde 22 — Öğrenci imzası var mı, ıslak mı, resim olarak yapıştırılmamış mı?

**Karar türü:** Model ve PDF incelemesi

- İmza "Öğrencinin Onayı" kutusundadır.
- İmza ıslaktır.
- İmza resim olarak yapıştırılmamıştır.

- ❌ **Yanlış:** Örnek 14: yeşil zeminli bir imza fotoğrafı yapıştırılmış.

### Form ve tarihler

#### Madde 25 — Form başlık kutusundaki bilgiler değiştirilmemiş mi?

**Karar türü:** Modelle karar

- Başlık kutusundaki beş alan, formun iki geçerli sürümünden birinin değerlerini taşır.
- İki sürümün değerleri karıştırılmışsa (örneğin Revizyon No 01, Revizyon Tarihi boş) ya da bir alan farklıysa madde yanlıştır.

| Alan | İlk sürüm | Güncel sürüm |
|---|---|---|
| Doküman No | KDYS.FR.0296 | KDYS.FR.0296 |
| İlk Yayın Tarihi | 19.03.2025 | 19.03.2025 |
| Revizyon Tarihi | boş | 08.07.2026 |
| Revizyon No | 00 | 01 |
| Sayfa No | 1/1 | 1/1 |

- ❌ **Yanlış:** Örnek 02: Revizyon No 00, ama Revizyon Tarihi elle "14/07/2026" yazılmış.

#### Madde 26 — Staj tarihleri staj yapmaya uygun mu?

**Karar türü:** Kuralla karar

- "Yapacağı Staj Türü ve Gün Sayısı" alanında 20 gün yazar. Yaz stajı her zaman 20 iş günüdür.
- Başlama ve bitiş tarihleri arasındaki iş günü sayısı tam 20'dir.
- Resmî ve dinî bayramlar iş günü sayılmaz.
- Cumartesi alanı "E" ise cumartesiler de iş günü sayılır.
- Staj, bahar dönemi bütünleme sınavları bittikten sonra başlar ve sonraki güz yarıyılı başlamadan biter. Böylece sınav ve bütünleme dönemleriyle çakışmaz. Tarihler aşağıdaki akademik takvimden alınır.

- ✅ **Doğru:** 03.08–28.08.2026: 20 iş günü; 30 Ağustos pazara denk geliyor.
- ❌ **Yanlış:** Örnek 19: 20.07–21.08.2026 arası 25 iş günü, formda 20 gün yazıyor.
- ❌ **Yanlış:** Örnek 01: 21.09–13.10.2026, 14.09.2026'da başlayan güz yarıyılına denk geliyor.

### Kaldırılan maddeler

#### ~~Madde 23 — İlgili Makama bölümünde Bilgisayar Mühendisliği belirtilmiş mi?~~

İptal edildi. Şablonda bölüm adının yeri boş bırakıldığı için hiçbir belgede bu bilgi bulunmuyor.

#### ~~Madde 24 — Yaz stajı belgesi mi, belge türü doğru mu?~~

Madde 0 ile birleştirildi; EK-1 ile EK-1A arasındaki fark yaz stajı ile dönem içi stajı farkıdır.

---

## Akademik takvim

Madde 26 için Mühendislik Fakültesi takvimleri. Fakülte 2022-23, 2023-24 ve 2025-26'da "Tüm Akademik Birimler" takvimine; 2024-25'te İlahiyat, Mimarlık, Mühendislik, Necatibey Eğitim ve Veteriner Fakülteleri takvimine; 2026-27'de EK-2 takvimine bağlıdır. 2025-26 için 29.08.2025 tarihli güncellenmiş takvim esas alınmıştır.

| Eğitim yılı | Bahar yarıyıl sonu sınavları | Bahar bütünleme sınavları | Yaz öğretimi | Sonraki güz yarıyılı başlangıcı |
|---|---|---|---|---|
| 2022-23 | 05.06–16.06.2023 | 03.07–07.07.2023 | — | 02.10.2023 |
| 2023-24 | 29.05–04.06.2024 | 10.06–14.06.2024 | — | 09.09.2024 |
| 2024-25 | 23.05–01.06.2025 | 16.06–20.06.2025 | — | 22.09.2025 |
| 2025-26 | 17.06–30.06.2026 | 08.07–14.07.2026 | 27.07–28.08.2026; sınavlar 31.08–02.09.2026 | 14.09.2026 |
| 2026-27 | 10.06–18.06.2027 | 28.06–02.07.2027 | 19.07–20.08.2027 | 2027-28 takvimi henüz yayımlanmadı |

### Yaz stajı yapılabilecek dönem

| Yıl | Aralık | Açıklama |
|---|---|---|
| 2023 | 08.07–01.10.2023 | |
| 2024 | 15.06–08.09.2024 | |
| 2025 | 21.06–21.09.2025 | |
| 2026 | 15.07–13.09.2026 | 15 Temmuz tatil |
| 2027 | 03.07.2027'den itibaren | Bitiş, 2027-28 takvimine bağlı |

### Yaz dönemine düşen bayramlar

| Yıl | Kurban Bayramı |
|---|---|
| 2023 | 27.06–01.07.2023 |
| 2024 | 15.06–19.06.2024 |
| 2025 | 05.06–09.06.2025 |
| 2026 | 26.05–30.05.2026 (yaz dönemi dışında) |
| 2027 | 15.05–19.05.2027 (yaz dönemi dışında) |

**Diğer (her yıl):** 15 Temmuz Demokrasi ve Millî Birlik Günü; 30 Ağustos Zafer Bayramı. Staj ekime uzarsa 28 Ekim (yarım gün) ve 29 Ekim Cumhuriyet Bayramı.

Kaynak: Balıkesir Üniversitesi Öğrenci İşleri Daire Başkanlığı, [akademik takvim sayfası](https://oidb.balikesir.edu.tr/akademik-takvim).

---

*Bu belge, staj komisyonu ile yürütülen kural belirleme çalışmasının sonucudur. Kurallar Journal of Intelligent Information Systems'a hazırlanan makalede yöntem bölümünün temelini oluşturur. Kaynak dosya: denetim_kurallari.md*
