# 16. adım: EVREN sağlayıcısı ve gerçek belge kilidi

Tarih: 24.12.2026 · FO-06, kabul kriteri 8 · Tasarım: `docs/superpowers/specs/2026-12-24-evren-saglayicisi-design.md`

## Yapılanlar

- **EVREN sağlayıcısı** (`denetim/model/evren.py`): EK-1 denetimi, defter ve chatbot. Geçiş yalnızca ayarla: `VISION_PROVIDER=evren`. Talimatlar Gemini ile aynı.
- **Gerçek belge kilidi** (`denetim/kilit.py`): demo dışındaki EK-1 ve defter, sağlayıcı `REAL_DOCUMENT_PROVIDERS` listesinde değilse modele gönderilmez (HTTP 451). Gemini için de geçerlidir. Başvuru komisyona elle inceleme için geçer; öğrenciye "hata bulunmadı" yerine belgenin gönderilmediği yazılır.
- Yeni paket kurulmadı; `google-genai` ile gelen `httpx2` açık bağımlılık oldu.
- Ollama ertelendi (kullanıcı kararı).

## Ölçüm: EK-1 (24 sahte belge)

| | Gemini 3.5 Flash-Lite (18.12.2026) | EVREN qwen3-vl-30b | EVREN gemma-4-31b |
|---|---|---|---|
| Yakalanan bilinçli hata | 38/41 | 35/41 | 38/40 |
| **Reddedilen temiz belge (hedef 0)** | **0/5** | **4/5** | **5/5** |
| Doğru madde kararı | %99,3 | %95,0 | %95,5 |
| Belge başına süre (ortalama / en uzun) | 7,5 sn (tek belge ölçümü) | 23,2 / 64,4 sn | 38,5 / 63,0 sn |
| Okunamayan belge | 0 | 0 | 1 (`ek1_16`, son ayarlarla üç denemede de yarıda kesildi) |

EVREN süreleri 8 paralel istekle ölçüldü; tek istekte daha kısa olabilir.

- **Kabul kriteri 2'yi EVREN karşılamıyor**: temiz belgeleri reddediyor. Qwen en çok kaşe ve yetkili imzasında (19: 5, 20: 11 yanlış red); Gemma TC numarasına fazladan sıfır ekliyor (3), "Gün Sayısı"na matbu metni de katıyor (26), imzayı görmüyor (20).
- `qwen3.8-flash-next` altı belgede denendi: ölçülen üç belgede 57-74 sn, beş temiz belgeden dördünü reddetti. `deepseek-v4.1-flash` üçer belgeyi 280 saniyede bitiremedi.
- Seçim: `EVREN_MODEL=qwen3-vl-30b` (bütün belgeleri okudu, en hızlısı). **Canlıda varsayılan Gemini kalmalı.**
- Talimatlar EVREN'e göre değiştirilmedi; değişirse Gemini de yeniden ölçülmelidir.

## Ölçüm: defter ve chatbot

- Defter (3 sahte defter, 21 kontrol): qwen3-vl-30b **20/21**; olmayan karekodu var saydı. Defter başına 140-165 sn (üçü birlikte, yoğun saatte). Gemma yoğunluk nedeniyle ölçülemedi.
- Chatbot (22 sahte soru): `EVREN_CHAT_MODEL=qwen3.8-flash-next` **21/22** (Gemini 22/22), ortanca 4,3 sn. Kaçan: "2026 güz yarıyılı ne zaman başlıyor?" tarih hesabı sanıldı; önceki koşuda doğruydu. qwen3-vl-30b ilk 19 sorudan yalnızca 7'sinin türünü doğru bildi; bu yüzden sohbet modeli ayrıdır.

Ayrıntılar: `docs/raporlar/degerlendirme/2026-12-24-evren-*`.

## Ölçümle bulunan ve düzeltilenler

1. Zorunlu olmayan alanları modeller hiç yazmıyordu, kod "boş" sanıyordu (doğru karar %63-74). Bütün alanlar zorunlu gönderiliyor.
2. qwen3-vl kutuları [x, y] sırasıyla döndürüyor; [y, x]'e çevriliyor.
3. 22 defter sayfası birden gönderilince yalnızca 6'sı listelendi; 5'er sayfalık numaralı gruplar gönderiliyor. Genel özet, grup özetlerinin birleşimidir.
4. Tarih hesabında başlangıç bazen boş geliyordu; hesap nesnesi zorunlu.
5. `/sohbet`, ayrı sohbet modelinde de belge modelinin adını döndürüyordu.

## Sınırlar

- EVREN şartları (sürüm 2, madde 4g) kişisel veri gönderilmesini yasaklar. Gerçek belge için ayrı kurumsal anlaşma ya da kurum içi model gerekir.
- **Chatbot soruları kilidin dışındadır**: serbest metin modele gider. Gerçek öğrenciye açmadan önce karar verilmeli.
- Hesap başına en çok 8 eşzamanlı istek (yoğunlukta 3-4); yoğun saatte 429 ve 503 görüldü.
- Render'dan EVREN'e erişim ve kilidin tarayıcıda uçtan uca akışı denenmedi. Kilit, çalışan serviste iki uç noktada (451) ve birim testleriyle doğrulandı.

## Kontroller

Denetim servisi 531, web 297 test geçti; tür denetimi, eslint ve `next build` temiz.
