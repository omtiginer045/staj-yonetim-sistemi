# Aşama 5: Alan çıkarımı ve değerlendirme komutu

Tarih: 18.12.2026 · Geliştirme sırası adımı: 5 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Görsel dil modelinin EK-1'den alanların ham değerlerini okuması ve kural doğrulayıcılarının bu değerlerle karar vermesi; test setini denetleyip sonuçları etiketlerle madde madde karşılaştıran bir değerlendirme komutu.

Kapsam kural türündeki 18 maddedir (1–8, 11–18, 21, 26). Model türündeki maddeler (0, 9, 10, 19, 20, 22, 25) 6. adımda gelecek.

## Kararlar (kullanıcıyla, 18.12.2026)

- **Yalnızca Gemini:** Ollama sağlayıcısı sunumdan önce eklenecek. FO-06 ve kabul kriteri 8, sağlayıcının ayar değiştirilerek değiştirilmesini ister; yerel modelin iyi sonuç vermesi şart değildir. İki sağlayıcıyla karşılaştırma tablosu isteğe bağlı oldu (CLAUDE.md güncellendi).
- **Bağımlılıklar:** `google-genai` eklendi; `pymupdf` geliştirme bağımlılığından servis bağımlılığına taşındı.
- **Model: `gemini-3.5-flash-lite`.** Önce `gemini-3.8-flash` seçildi, ama aşağıdaki ölçümler üzerine değiştirildi.
- **Talimat iyileştirmesi yapılmadı:** Talimatı test setindeki hatalara göre ayarlamak sonuçları olduğundan iyi gösterirdi. Bu yüzden ilk sürümün (talimat sürümü 1) sonuçları raporlandı.

## Model seçimi: ölçümler

Aynı belgeyle (ek1_01, temiz) ölçüldü:

| Model ve ayar | Süre | Okuma |
|---|---|---|
| gemini-3.8-flash, PNG, varsayılan düşünme | 180 sn (tek deneme) | Kusursuz |
| gemini-3.8-flash, JPEG, düşünme LOW | 135 sn (tek deneme) | Kusursuz |
| gemini-3.5-flash-lite, JPEG, düşünme LOW | 7,5 sn | Kusursuz |

- `gemini-3.8-flash` ilk tam denemede ayrıca art arda 503 ("yoğun talep") verdi; 3 belgenin 2'si 6 denemede de okunamadı. Bu yüzden deneme durduruldu.
- `gemini-3.8-flash` en düşük düşünme düzeyi MINIMAL'ı desteklemiyor (400 hatası); varsayılan LOW yapıldı (`GEMINI_THINKING_LEVEL`).
- Sayfalar 200 dpi, %90 kaliteli JPEG olarak gönderilir (PNG: 2,7 MB → JPEG: 630 KB).

## Yapılanlar

| Dosya | İçerik |
|---|---|
| `denetim/pdf/sayfalar.py` | PDF sayfalarını JPEG'e çevirir (en çok 4 sayfa) |
| `denetim/model/okuma.py` | Modelin JSON çıktısının şeması (`Ek1Reading`), alan açıklamaları şemanın içinde; `to_fields` ile `Ek1Fields`'e çeviri |
| `denetim/model/istem.py` | Talimat (`PROMPT_VERSION = "1"`): her değeri yazıldığı gibi oku, düzeltme yapma; kaşeleri firma bölümü ve İmza/Kaşe kutusu için ayrı oku; telefon ve e-posta boşsa kaşeden doldurma |
| `denetim/model/saglayici.py` | `VisionProvider` arayüzü, `ProviderError`, `ProviderBusyError` ("denetim sırada" için) |
| `denetim/model/gemini.py` | Gemini sağlayıcısı: yapılandırılmış JSON çıktısı; 429/500/503/504'te artan aralıklarla 6 deneme, Google'ın önerdiği bekleme süresine uyma |
| `denetim/model/__init__.py` | `get_provider()`: `VISION_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_THINKING_LEVEL` |
| `denetim/ayarlar.py` | `.env` okuyucu (yeni bağımlılık olmadan) |
| `denetim/degerlendirme/` | Değerlendirme komutu: veri yükleme, önbellekli çalıştırma, ölçümler, Markdown + JSON rapor |
| `test_seti/` | `alanlar.json` (her belgede okunması gereken değerler) üretimi; dijital belgelerde kaşe ile yapıştırılmış imzanın örtüşmesi düzeltildi |

Komut: `python -m denetim.degerlendirme` (services/denetim içinde). Okumalar `services/denetim/.cache/` altında önbelleğe alınır; `--sadece-onbellek` istek göndermeden raporu yeniden üretir.

## Sonuçlar (gemini-3.5-flash-lite, talimat sürümü 1)

Tam rapor: [`degerlendirme/2026-12-18-gemini-gemini-3.5-flash-lite.md`](degerlendirme/2026-12-18-gemini-gemini-3.5-flash-lite.md)

| Ölçüt | Sonuç | Hedef |
|---|---|---|
| Yakalanan bilinçli hata (kabul kriteri 2) | 20/22 (%91) | en az %80 ✅ |
| Reddedilen temiz belge (kabul kriteri 2) | 0/10 | 0 ✅ |
| Doğru madde kararı | 412/414 (%99,5) | |
| Okunamayan belge | 0/23 | |
| Ortalama süre | 15,1 sn; en uzun 81,1 sn | FO-07: en çok 60 sn (1 belge aştı) |

16 maddede bütün kararlar doğru. Madde 6 ve 14'te birer hata kaçtı. Alan okuma doğruluğu bütün alanlarda en az 22/23.

60 saniyeyi aşan tek belge (ek1_10) 4 denemede okundu; süre Google'ın yoğunluk hatalarından sonra beklemekten geliyor. Tek denemede okunan belgeler 3–8 saniye sürdü.

## Modelin gözlenen zayıflıkları

1. **Yazım hatasını düzeltiyor:** Belge 21'de "Hayir" (ı yerine i) "Hayır" diye okundu; madde 14'teki hata kaçtı. Talimat düzeltmeyi açıkça yasaklıyor.
2. **Boş hücreyi komşu hücreden dolduruyor:** Belge 23'te faaliyet alanı boş; model mühendis sayısı hücresindeki değeri yazdı. Madde 6'daki hata kaçtı.
3. **Firma bölümündeki kaşeyi tanımıyor:** Belge 03'te firma bölümüne basılmış kaşe "yok" okundu; kaşedeki telefon ve e-posta, talimata rağmen boş hücrelere yazıldı ve e-posta yanlış okundu ("ornektek" yerine "emektek"). Madde kararları yine doğru, ama kaşe istisnası bu belgede gerçekten sınanmamış oldu.
4. **Görünmeyen yazıyı uyduruyor:** Düzeltmeden önceki çalıştırmada, yarısı imzayla örtülmüş bir kaşede görünmeyen kısım için "Vergi No: 12345678902" diye kaşede olmayan bir satır yazdı.

1, 2 ve 4, CLAUDE.md'deki "model okur, kod karar verir" ayrımının neden önemli olduğunu gösteriyor: model okurken düzeltir ya da uydurursa kural doğru çalışsa bile hata kaçar. Bunlar talimat ya da model değişikliğinin hedefleri; ancak yeni belgelerle sınanmalı.

## Kalanlar

- Model maddeleri (0, 9, 10, 19, 20, 22, 25) ve PDF yapı incelemesi: 6. adım.
- Ollama sağlayıcısı: sunumdan önce.
- Talimat sürümü 2 (yazım hatasını koruma, komşu hücreyi kopyalamama, firma bölümündeki kaşe): yeni belgeler eklendiğinde, sürüm 1 ile karşılaştırarak.
- Madde 8'deki kaşe istisnasının kapsamı (İmza/Kaşe kutusundaki firma kaşesi firma e-postasının yerini tutar mı) hâlâ açık; komisyona sorulacak.
- Denetim servisinin uç noktası (web uygulamasının PDF gönderip madde listesi alması): 9. adım.
