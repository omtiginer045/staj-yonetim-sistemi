# Aşama 6: Model ve PDF maddeleri (0, 9, 10, 19, 20, 22, 25)

Tarih: 18.12.2026 · Geliştirme sırası adımı: 6 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Kararı görsel dil modelinin verdiği maddeleri (0, 9, 10, 25) ve model kararına PDF yapı incelemesinin eklendiği maddeleri (19, 20, 22) çalıştırmak; değerlendirme komutunu bu maddeleri de ölçecek biçimde genişletmek.

## Kararlar (kullanıcıyla, 18.12.2026)

1. **Ayrı `judge()` çağrısı:** Alan çıkarımı talimatı (sürüm 1) değişmedi; 5. adımdaki okumalar önbellekte geçerli kaldı. Belge başına bir istek daha gider.
2. **İşaretlerin yeri modelden:** Model her kaşe ve imza için sayfa ve kutu (`box_2d`, 0–1000) bildirir. Gömülü resimler bu kutuyla örtüşürse o işarete atanır. Şablondan sabit koordinat kullanılmadı, çünkü iki sayfaya taşmış formda ve gerçek taramalardaki kaymalarda bozulurdu.
3. **Algısal özet yeni bağımlılık olmadan:** dHash (256 bit) PyMuPDF ile hesaplandı; `imagehash`, `scipy` ve `PyWavelets` eklenmedi.
4. **Yalnızca ayrı gömülü resimler özetlenir:** Taramadan kesilen bölgeler karşılaştırılmaz. Kesitte matbu çizgiler var; ayrıca aynı belgenin yeniden yüklenmesi yanlış "tekrar" alarmı verirdi.
5. **Madde 25'te kararı model verir** (kural belgesindeki tür). Model başlık kutusunun beş değerini `okunan_deger`'e yazar.
6. **EK-1A:** Madde 0 `yanlis`, belge düzeyinde `belge_turu: "EK-1A"` ve `kural_seti_tanimli: false`; diğer maddeler denetlenmez ve alan çıkarımı isteği gönderilmez.
7. **Birleştirme (19, 20, 22):** Model ya da PDF incelemesi `yanlis` derse sonuç `yanlis`. PDF incelemesi modelin `yanlis` kararını `dogru`ya çeviremez.
8. **Talimat test setine göre ayarlanmadı:** Talimat (`JUDGE_PROMPT_VERSION = "1"`) kural belgesindeki madde tanımlarından ve ortak tanımlardan yazıldı. İki belgeyle şemanın çalıştığı denendi, sonra bütün set bir kez çalıştırıldı ve sonuç olduğu gibi raporlandı.

## Yapılanlar

| Dosya | İçerik |
|---|---|
| `denetim/model/karar.py` | `judge()` çıktısının şeması (`Ek1Judgement`). Madde başına okunan değer, gerekçe ve karar; kaşe ve imzalar için var mı, ıslak mı, yapıştırılmış görünüyor mu, sayfa ve kutu bilgisi. Alanların sırası, modelin önce okuyup sonra karar vermesi için seçildi. |
| `denetim/model/istem.py` | `JUDGE_PROMPT`, `JUDGE_PROMPT_VERSION = "1"` |
| `denetim/model/saglayici.py`, `gemini.py` | `VisionProvider.judge()`; Gemini'de iki çağrı aynı yapılandırılmış çıktı ve yeniden deneme kodunu kullanır. |
| `denetim/pdf/yapi.py` | PDF yapı incelemesi. Gömülü resimleri konum, piksel boyutu ve etkin dpi ile çıkarır. Sayfanın %90'ından fazlasını kaplayan resmi tarama sayar. Düz renkli ya da saydam zemini bulur (kenar şeridinin %90'ı tek renk) ve dHash hesaplar. Saydamlık maskesi (SMask) uygulanır; logo "saydam zeminli" çıkar. |
| `denetim/kurallar/model_maddeleri.py` | Saf fonksiyonlar: modelin kutusunu PDF noktasına çevirme (her yönde %2 pay), resmi işarete atama (kesişim, küçük alanın en az yarısı), tekrar denetimi, madde sonuçlarını ve gerekçeleri üretme. Sayfanın dörtte birinden büyük ya da bozuk kutu "yer bildirilmedi" sayılır. |
| `denetim/kurallar/alanlar.py` | `KnownMark` ve `CheckContext.known_marks`: başka belgelerdeki işaret özetleri istekle gelir. Servis veritabanına yazmaz; takvimde de aynı yol izlenmişti. |
| `denetim/kurallar/maddeler.py` | `LABELS`'a model maddeleri eklendi. |
| `denetim/akis.py` | `check_document(pdf, context, provider)`: önce model kararı alınır, belge EK-1A ise burada durulur. Sonra alan çıkarımı ve kural maddeleri, en son PDF incelemesi yapılır. Çıktı (`CheckReport.to_dict()`): `belge_turu`, `kural_seti_tanimli`, `maddeler` ve web uygulamasının saklayacağı `isaretler` (tür, sayfa, dHash). 9. adımdaki uç nokta bunun üstüne yazılacak. |
| `denetim/degerlendirme/` | Değerlendirme komutu `check_document`'ı kullanır. Önbellekli sağlayıcı: çıkarım `.cache/cikarim/` (5. adımın anahtarı değişmedi), karar `.cache/karar/`. Tekrar denetimi iki geçişlidir; ikinci geçiş yalnızca önbelleği kullanır. Rapor "karar türü" sütunu, tür başına toplam, 19/20/22 için kaynağa göre tablo, PDF yapı incelemesi tablosu ve model–PDF ayrışmaları, iki çağrının ayrı süreleri ve 9 ile 10'un okuma doğruluğunu gösterir. |
| `test_seti/belgeler.py` | `alanlar.json`'a `employee_count` ve `engineer_count` eklendi. Test seti yeniden üretildi; PDF'ler ve CSV'ler birebir aynı kaldı. |
| `tests/` | 39 yeni test: PDF yapısı (test setindeki PDF'lerle), model maddeleri (saf fonksiyonlar), Gemini `judge`, değerlendirme. `tests/sahte.py`, belgeyi ilk sayfa görüntüsünden tanıyan sahte bir sağlayıcı ve etiketlerden "kusursuz" model cevapları sağlar. Toplam 408 test geçiyor. |

### Test setinde PDF incelemesi

| Belge | Bulunan | Atandığı işaret |
|---|---|---|
| 01–05, 09, 10, 12–24 | Yalnızca tarama (18'de iki sayfa) | — |
| 06, 07, 08 | Logo (saydam, 48×48 pt) + üç resim (düz zemin `#fafafa` / `#f0f0eb`) | Logo hiçbir işarete düşmedi; diğer üçü kaşe, yetkili imzası ve öğrenci imzası |
| 11 | Tarama + öğrenci imzası bölgesinde ayrı JPEG (yeşil zemin `#76a870`) | Öğrenci imzası |
| 07 ↔ 08 | Kaşe özetleri birebir aynı (0 bit fark) | Madde 19 gerekçesinde "aynı görüntü … belgesinde de var" |

dHash eşiği 12 bittir (%5). Test setinde farklı iki görüntü arasındaki en küçük fark 23 bit (iki farklı imza), aynı görüntüler arasında 0 bit. Aynı kaşe JPEG olarak yeniden sıkıştırılıp başka boyutta yerleştirildiğinde fark 4 bit.

## Sonuçlar (gemini-3.5-flash-lite, çıkarım talimatı 1, karar talimatı 1)

Tam rapor: [`degerlendirme/2026-12-18-gemini-gemini-3.5-flash-lite-model-maddeleri.md`](degerlendirme/2026-12-18-gemini-gemini-3.5-flash-lite-model-maddeleri.md). 5. adımın raporu aynı tarihli olduğu için yeni rapor `-model-maddeleri` ekiyle kaydedildi; eski rapor olduğu gibi kaldı.

| Ölçüt | Sonuç | Hedef |
|---|---|---|
| Yakalanan bilinçli hata (kabul kriteri 2) | 37/41 (%90,2) | en az %80 ✅ |
| Reddedilen temiz belge (kabul kriteri 2) | 2/5 (02, 04) | 0 ❌ |
| Doğru madde kararı: kural | 412/414 (%99,5) | |
| Doğru madde kararı: model (0, 9, 10, 25) | 92/93 (%98,9) | |
| Doğru madde kararı: model + PDF (19, 20, 22) | 55/69 (%79,7): 11 yakalanan, 13 yanlış red, 1 kaçan | |
| Okunamayan belge | 0/24 | |
| Belge başına süre | Ortalama 38,2 sn, en uzun 96,6 sn; 6 belge 60 sn'yi aştı | FO-07: en çok 60 sn ❌ |

Temiz belge sayısı 10'dan 5'e indi. 5. adımda yalnızca kural maddeleri ölçülüyordu; artık bir belge ancak 25 maddenin hepsi doğruysa "temiz" sayılıyor ve bu durumda yalnızca 01–05 kalıyor.

### Model maddeleri (0, 9, 10, 25): güçlü

- **Madde 0:** 24/24. Belge 19 "çelişkili" (sağ üstte EK-1, başlıkta Dönem İçi) olarak tanındı. Belge 20 EK-1A olarak tanındı; alan çıkarımı isteği gönderilmedi ve "komisyon elle inceler" işareti konuldu.
- **Madde 9 ve 10:** 23/23. "elli" yazıyla sayı olarak kabul edildi (02); "—" (21) ve alansız "18" (08) yakalandı. Okunan değerler 23/23 doğru.
- **Madde 25:** 22/23. 16 (elle yazılmış revizyon tarihi) ve 17 (eski sürüm) yakalandı. **18 kaçtı:** model "Sayfa No: 1/2" değerini doğru okudu, ama "güncel sürümle tam uyumlu" kararını verdi. Okuma doğru, karşılaştırma yanlış; bu, kararı koda vermenin (karar 5'teki diğer seçenek) bu hatayı önleyeceğini gösteriyor.

### Kaşe ve imzalar (19, 20, 22): PDF incelemesi güvenilir, modelin ıslaklık yargısı değil

Bütün satırlar sentetik; test setinde gerçek tarama yok.

| Madde | Doğru karar | Yakalanan | Yanlış red | Kaçan |
|---|---|---|---|---|
| 19 kaşe | 18/23 | 3 | 5 | 0 |
| 20 yetkili imzası | 15/23 | 3 | 7 | 1 |
| 22 öğrenci imzası | 22/23 | 5 | 1 | 0 |

- **PDF incelemesi yapıştırmaların hepsini yakaladı:** 06, 07 ve 08'deki 9 işaret ile 11'deki yeşil zeminli imza. Model bu 10 işaretin **hiçbirini** yapıştırılmış bulmadı, hepsine "ıslak" dedi. Model ile PDF'in ayrıştığı bu 10 yerde doğru olan PDF incelemesiydi.
- **Modelin "yapıştırılmış / ıslak değil" yargısı ters sonuç verdi:** Taranmış, ıslak kaşeli 5 belgede (02, 04, 16, 17, 24) kaşeye "yapıştırılmış" dedi. Bunların 3'ünde (04, 17, 24) aynı yargıyı yetkili imzasına, 17'de öğrenci imzasına da uyguladı. 13 yanlış reddin 9'u bu yargıdan geliyor.
- **İmza varlığı:** Kaşenin üstüne atılmış soluk imzayı 4 belgede (02, 09, 14, 16) "yok" saydı. İmzası olmayan 10'da ise "var" dedi (kaçan hata). Öğrenci imzasının yokluğunu (09) doğru buldu.
- **Konum:** Model, gördüğünü söylediği 67 işaretin hepsinin yerini geçerli bir kutuyla bildirdi. Bütün ayrı resimler doğru işarete atandı; logo hiçbir işarete düşmedi.

Toplamda modelin ıslaklık ve yapıştırma gözlemi bu sette bilgi katmıyor, aksine zarar veriyor. Sentetik "ıslak" taklidinin model gözünde bir baskı gibi görünmesi bunun bir nedeni olabilir; gerçek taramalarla sınanmadan genelleme yapılamaz. Bir karşı-olgu hesabı: model yalnızca işaretin varlığı için kullanılsaydı ve ıslaklık ile yapıştırma kararını PDF incelemesi verseydi, aynı okumalarla 19 ve 22'de yanlış red sıfır, 20'de dört olurdu. Temiz belge 04 de reddedilmezdi. Bu yalnızca bir ölçüm: kural belgesi "ıslak mı" yargısını açıkça istiyor ve kullanıcı kural belgesinden sapılmamasına karar verdi (aşağıda, "Kalanlar").

### Süre (FO-07)

Model kararı tek denemede 3–8 sn sürüyor (24 isteğin 11'i). Uzun süreler, Google'ın yoğunluk ve istek sınırı (503/429) hatalarından sonra yapılan beklemelerden geliyor: 13 istekte 2–4 deneme gerekti. Belge başına iki çağrı gittiği için bu beklemeler iki katına çıkıyor. Üretimde iki çağrı paralel gönderilebilir; ama EK-1A'da çıkarım isteğinin hiç gönderilmemesi sıralı düzene bağlı.

## Bilinen sınırlar

- **Yeniden örnekleme:** Piksel boyutu değiştirilerek yeniden kaydedilmiş, yazı ağırlıklı bir kaşe aynı görüntü sayılmayabilir (%70 küçültmede 83 bit fark). Kuralın istediği "birebir tekrar" karşılanıyor; bu sınır bir testle belgelendi. 8×8 özet buna dayanıklı, ama farklı imzaları ayırt edemedi (5 bit).
- **Taramaya gömülmüş yapıştırma:** Bilgisayarda yapıştırılıp yazdırılan ya da sayfa tek resim olarak kaydedilen belgede PDF kanıtı yoktur; karar yalnızca modele kalır. Bu sette yalnızca model bakılan bir yapıştırma örneği yok.
- **Konum modele bağlı:** Model bir işareti görüp yerini bildirmezse PDF incelemesi o işaret için yapılamaz ve gerekçe bunu söyler. Bu sette böyle bir durum olmadı.
- **Tekrar denetimi sırası:** Değerlendirmede her belge diğer bütün belgelerle karşılaştırılıyor. Üretimde yalnızca önceden yüklenmiş belgelerle karşılaştırılacak; aynı başvurunun önceki sürümlerini dışarıda bırakmak web uygulamasının işi (9. adım).
- Islaklık sınırı (rapor 04) geçerli: sentetik taklit gerçek mürekkebin yerini tutmaz.

## Kalanlar

- **19, 20, 22: (c) seçildi (kullanıcı kararı, 18.12.2026).** Kural belgesinden kesinlikle sapılmayacak. Bu yüzden (b) seçeneği, yani ıslaklık ve yapıştırma kararını yalnızca PDF incelemesine bırakmak, elendi. (c) tamamlanana kadar durum (a) ile aynı: kurallar değişmez, rapordaki sonuçlar geçerli. (c)'nin kapsamı:
  - karar talimatının kaşe ve imza kısmı için sürüm 2 (`JUDGE_PROMPT_VERSION = "2"`);
  - modelin bildirdiği kutulardan 300–400 dpi kaşe ve imza kesitlerini ayrıca göndermek;
  - mevcut 24 belgeyi geliştirme kümesi olarak kullanmak;
  - ayrı bir sınama kümesi kurmak: tercihen kullanıcının gerçek kalem ve kaşeyle doldurup tarayacağı sahte formlar (`kaynak` `gercek_tarama`). Sonuç geliştirme kümesinden ayrı raporlanır; aşırı uyum yalnızca böyle ölçülebilir.
- **Madde 25 modelde kalır:** Model belge 18'de doğru okuyup yanlış karar verdi. Kararı koda almak kural belgesindeki türü değiştirir ve kural belgesinden sapma olur. Yalnızca komisyona sorulabilecek bir not olarak kalır.
- **Temiz belgeler reddediliyor (02, 04):** Kabul kriteri 2 bu haliyle karşılanmıyor; (c) ile yeniden ölçülecek.
- **(c)'nin sonucu:** [06b-kase-ve-imza-kesitleri.md](06b-kase-ve-imza-kesitleri.md). Geliştirme kümesinde reddedilen temiz belge 0/5, kaşe/imza kararlarının 68/69'u doğru; kabul kriteri 2 karşılanıyor. Sınama kümesi isteğe bağlı bırakıldı.
- **FO-07:** Ücretsiz katmanın yoğunluk beklemeleriyle belge başına 60 sn aşılabiliyor. Paralel çağrı ve "denetim sırada" durumu 9. adımda.
- **Gerçek taramalar:** Islaklık ölçümü için gerekli (`belgeler.csv`, kaynak `gercek_tarama`).
- Ollama sağlayıcısı (`judge` dahil) sunumdan önce; madde 8'deki kaşe istisnası sorusu hâlâ açık.
