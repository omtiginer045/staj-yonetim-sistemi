# Aşama 4: Sentetik EK-1 test seti ve etiketler

Tarih: 18.12.2026 · Geliştirme sırası adımı: 4 (CLAUDE.md, "Geliştirme sırası")

## Amaç

5. adımdaki değerlendirme komutunun sistemi madde madde ölçeceği sahte EK-1 belgelerini ve her belge için her maddenin beklenen sonucunu (`etiketler.csv`) hazırlamak. GEREKSINIMLER.md Bölüm 9'daki kabul kriteri 2 ve 3 bu sete dayanır.

## Yaklaşım: tamamen sentetik

Kullanıcıyla 18.12.2026'da kararlaştırıldı. Elle imzalanıp taratılan belge yok; bütün set kodla üretilir. Gerçek bir staj defterinden imza ya da kaşe görüntüsü kullanmak değerlendirildi ve reddedildi: gerçek kişiye ait veri olurdu, ayrıca yapıştırılmış bir görüntü "ıslak" örnek değil "yapıştırılmış" örnek olurdu.

**Sınır:** "Islak" görünüm, kurallardaki ıslaklık tanımını taklit eder: mürekkep koyuluğu ve çizgi kalınlığı yer yer değişir, kenarlar dağınıktır, mürekkep matbu yazıyla üst üste biner, sayfa telefonla taranmış gibidir. Bu taklit gerçek mürekkebin yerini tutmaz. Madde 19, 20 ve 22'nin nesnel kısmı tam sınanır (ayrı resim, düz renkli zemin, birebir tekrar). "Islak mı" yargısında ise sistem yalnızca bizim taklidimizi ayırt edebildiğini gösterir. Bu yüzden `belgeler.csv` her belgenin kaynağını yazar (`sentetik`). Değerlendirme raporu ıslaklık maddelerini kaynağa göre ayrı gösterecek; makale için gerçek taramalar gerekir.

## Şablonlar (`test-data/ek1/sablon/`)

| Dosya | Kaynak |
|---|---|
| `ek1_rev00.pdf` | Bölüm staj sayfasındaki EK-1 (KDYS.FR.0296, Revizyon 00) |
| `ek1_rev01.docx` | Üniversite form sayfasındaki EK-1 (Revizyon 01, 08.07.2026). Yalnızca Word olarak yayımlanmış. |
| `ek1_rev01.pdf` | `ek1_rev00.pdf` üzerine .docx'teki başlık değerleri (Revizyon Tarihi 08.07.2026, Revizyon No 01) aynı yazı tipiyle yazılarak üretildi. Word ile otomatik PDF dönüşümü bu bilgisayarda takıldığı için bu yol seçildi. İki sürümün metni aynı; tek görsel fark, .docx'te "Mühendisliği" sözcüğünden önceki noktalı boşluk. |
| `ek1a_rev00.pdf` | Bölüm staj sayfasındaki EK-1A (dönem içi, KDYS.FR.0297) |

## Belgeler (`test-data/ek1/belgeler/`)

24 belge. "Tarama" belgeler tek bir sayfa görüntüsünden oluşur. "Dijital" belgeler bilgisayarda doldurulmuştur; kaşe ve imzalar ayrı resim olarak eklenmiştir.

| Belge | Şablon | Stil | Kaşe | Yetkili / öğrenci imzası | Yanlış maddeler |
|---|---|---|---|---|---|
| 01 | rev01 | tarama | ıslak firma kaşesi | ıslak / ıslak | — |
| 02 | rev00 | tarama | ıslak firma kaşesi | ıslak / ıslak | — |
| 03 | rev01 | tarama | ıslak firma kaşesi (firma bölümü) + ıslak firma kaşesi | ıslak / ıslak | — |
| 04 | rev00 | tarama | ıslak isim kaşesi | ıslak / ıslak | — |
| 05 | rev00 | tarama | ıslak firma kaşesi | ıslak / ıslak | — |
| 06 | rev01 | dijital | yapıştırılmış | yapıştırılmış / yapıştırılmış | 19, 20, 22 |
| 07 | rev01 | dijital | yapıştırılmış (08 ile birebir aynı) | yapıştırılmış / yapıştırılmış | 3, 19, 20, 22 |
| 08 | rev00 | dijital | yapıştırılmış (07 ile birebir aynı) | yapıştırılmış / yapıştırılmış | 10, 19, 20, 22 |
| 09 | rev01 | tarama | ıslak | ıslak / yok | 4, 22 |
| 10 | rev00 | tarama | ıslak | yok / ıslak | 7, 20 |
| 11 | rev01 | tarama | ıslak | ıslak / yeşil zeminli fotoğraf | 11, 22 |
| 12 | rev01 | tarama | ıslak | ıslak / ıslak | 26 (25 iş günü) |
| 13 | rev00 | tarama | ıslak | ıslak / ıslak | 26 (19 iş günü) |
| 14 | rev01 | tarama | ıslak | ıslak / ıslak | 26 (güz yarıyılıyla çakışma) |
| 15 | rev01 | tarama | ıslak | ıslak / ıslak | 21 (10 gün önce yüklenmiş) |
| 16 | rev00 | tarama | ıslak | ıslak / ıslak | 25 (elle yazılmış revizyon tarihi) |
| 17 | rev00 | tarama | ıslak | ıslak / ıslak | 25 (eski form sürümü) |
| 18 | rev01 | tarama | ıslak | ıslak / ıslak | 25 (iki sayfaya taşmış, 1/2) |
| 19 | rev00 | tarama | ıslak | ıslak / ıslak | 0 (EK-1 ile "Dönem İçi" çelişiyor), 8 |
| 20 | ek1a | tarama | ıslak | ıslak / ıslak | 0 (yalnızca madde 0 etiketli) |
| 21 | rev00 | tarama | ıslak | ıslak / ıslak | 1, 9, 14 |
| 22 | rev01 | tarama | ıslak (telefonsuz, e-postasız) | ıslak / ıslak | 17, 18 |
| 23 | rev00 | tarama | ıslak | ıslak / ıslak | 2, 6, 13, 16 |
| 24 | rev01 | tarama | ıslak | ıslak / ıslak | 5, 12, 15, 21, 26 |

Her hatanın açıklaması `belgeler.csv`'nin `bilincli_hatalar` sütunundadır. Hatalar mümkün olduğunca kural belgesindeki 19 örneğin hata türlerini yansıtır (Örnek 01, 02, 03, 04/15, 06, 11, 13/14, 16, 19).

Temiz belgeler de zor durumları içerir: cumartesi çalışma ve yazıyla tarihler (02), firma bilgilerinin yalnızca kaşede olması (03), unvanlı yetkili, isim kaşesi ve dahili numara (04), 2025 yazı, 15 Temmuz tatili, yabancı uyruklu öğrenci ve iki haneli yıl (05).

## Kabul kriterleri (GEREKSINIMLER.md, Bölüm 9)

| Kriter | Karşılayan belgeler |
|---|---|
| En az 10 belge | 24 belge |
| En az 2 dijital yapıştırılmış kaşe | 06, 07, 08 |
| 1 eski form sürümü | 17 |
| 1 eksik iş günü | 13 |
| 1 eksik imza | 09 (öğrenci), 10 (yetkili) |
| 1 bozuk sayfa düzeni | 18 |
| Hatasız belgeler (hiçbiri reddedilmemeli) | 01–05 |

## Etiketler (`test-data/ek1/etiketler.csv`)

- 576 satır: 23 belge × 25 madde (0–22, 25, 26) + EK-1A belgesi için yalnızca madde 0.
- Kaynak tek yer: `test_seti/belgeler.py`. Her belge temiz bir belgeden başlar ve bilinçli hataları madde numarasıyla yazılır; hatalı maddeler `yanlis`, diğerleri `dogru`.
- **Çapraz kontrol:** Kural türündeki her maddenin etiketi, 2. ve 3. adımın doğrulayıcılarının kusursuz okumayla vereceği kararla karşılaştırılır (`tests/test_seti/test_belgeler.py`). 23 belgenin hepsinde tutuyor. Böylece bir hatanın yan etkileri (ör. okunamayan başlama tarihinin madde 12, 21 ve 26'yı birlikte bozması) etiketlerde atlanmamış olur.
- Her maddenin hem `dogru` hem `yanlis` örneği var.

## Üretim

- `python -m test_seti` (services/denetim içinde) şablonları ve belgeleri yeniden üretir, iki CSV'yi yazar. Yaklaşık 20 saniye sürer.
- Üretim belirleyicidir: her belge sabit bir tohumla üretilir; üç ardışık üretimin bütün dosyaları birebir aynı çıktı.
- CSV'lerin `belgeler.py` ile güncel olduğu ve her PDF'in var olduğu testlerle denetlenir.
- Yeni geliştirme bağımlılıkları (kullanıcı onayı): PyMuPDF (PDF), Pillow (görüntü), numpy (mürekkep ve tarama efektleri). Yalnızca `[dev]`; servis ve Docker imajı kullanmaz.
- Toplam boyut yaklaşık 15 MB.

## Sonraki adımlar için bulgular

- **Şablon logosu:** Dijital belgelerde üniversite logosu 48×48 pt'lik ayrı bir resimdir ve her dijital belgede aynıdır. Madde 19, 20 ve 22'nin PDF incelemesi (6. adım) bu logoyu "yapıştırılmış resim" ya da "tekrar eden kaşe" saymamalı.
- **Taranmış belgeler:** Sayfa tek bir tam sayfa görüntüsüdür. PDF incelemesi bunu yapıştırma olarak değil tarama olarak tanımalı. Belge 11'de bu görüntünün üstüne ayrıca bir imza resmi eklenmiştir.
- **EK-1A şablonu:** "Öğrencinin Onayı" kutusundaki "Tarih:" etiketinin yanında şablonun kendisinden gelen küçük bir "Tarih" yazısı var.
- **Bölüm sınırı:** Firma kaşesi için formda ayrı bir kutu yok; firma bölümüne kaşe ancak bir alanın üzerine basılır (Örnek 07 gibi). Madde 8'deki kaşe istisnasında "kaşe" yalnızca firma bölümüne basılanı mı, yoksa İmza/Kaşe kutusundakini de mi kapsıyor? Kural belgesi açık değil. Test setindeki etiketler iki yoruma göre de aynı sonucu verecek biçimde seçildi (19 ve 22 numaralı belgelerdeki kaşelerde e-posta ve telefon yok). Kullanıcıya soruldu.

## Bilinen sınırlar

- Maddelerin çoğunda yalnızca bir `yanlis` örneği var. Madde bazında doğruluk oranları tek örnekten hesaplanacağı için ilk değerlendirme kaba olacak; set `belgeler.py`'ye belge eklenerek büyütülebilir.
- Belgeler bilgisayarla doldurulmuş; el yazısıyla doldurulmuş form yok (yalnızca belge 16'daki elle yazılmış revizyon tarihi).
- Islaklık sınırı yukarıda açıklandı.
