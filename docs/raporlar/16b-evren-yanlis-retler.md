# 16b: EVREN'in yanlış retleri

Tarih: 25.12.2026 · FO-06, kabul kriteri 2 · Önceki: `16-evren-saglayicisi.md`

EVREN (`qwen3-vl-30b`) hatasız 5 belgenin 4'ünü reddediyordu. Yalnızca EVREN'in istekleri değişti (`denetim/model/evren.py`); kurallar, talimat metinleri ve Gemini aynı.

## Sonuç (24 sahte belge, son sürüm iki bağımsız tur)

| | Önce (24.12) | Şimdi, 1. tur | Şimdi, 2. tur | Gemini (18.12) |
|---|---|---|---|---|
| **Reddedilen temiz belge (hedef 0)** | 4/5 | **1/5** (`ek1_02`) | **1/5** (`ek1_05`) | 0/5 |
| Yanlış ret (bütün belgeler, madde sayısı) | 23 | 6 | 9 | 1 |
| Yakalanan bilinçli hata (hedef en az %80) | 35/41 | 33/41 (%80,5) | 33/41 (%80,5) | 38/41 |
| Doğru madde kararı | %95,0 | %97,6 | %97,0 | %99,3 |
| Belge başına süre, ortalama / en uzun | 23,2 / 64,4 sn | 17,6 / 23,2 sn | 21,6 / 31,9 sn | 7,5 sn (tek belge) |

- **0 hedefine ulaşılmadı.** İki turda reddedilen belge farklı: aynı belgeye her seferinde aynı cevap gelmiyor.
- **Bedeli:** yakalanan hata 35'ten 33'e indi; %80 sınırının hemen üstünde. İki turda da kaçanlar: 5, 8, 9, 11, 13, 22 (birer belge) ve 25 (iki belge).
- **Canlıda varsayılan Gemini kalmalı.**
- 5 temiz belge küçük bir örnektir ve ayarlar aynı 24 belgeye bakılarak yapıldı; başka belgelerde sonuç daha kötü olabilir.

## Değişiklikler

1. **Kaşe ve imzalar ayrı isteklerde.** Birlikte sorulunca model kaşenin üstündeki imzayı "görünmüyor" sayıyordu.
2. **Çoğunluk oyu.** Her işaret iki kez sorulur, cevaplar ayrışırsa üçüncüsü belirler. İki yönde de aynı işler.
3. **Alanlar formdaki satır sırasıyla sorulur.** Başka sırada model yandaki sütunun hücresini okuyordu.
4. **Çalışan sayısı ayrıca tek başına sorulur**; gün sayısıyla karışıyordu.
5. **Takılan cevap erken kesilir.** Model bazen JSON'un ortasında durmadan boşluk ve sekme yazıyor: ilk sekmede kesilir, en çok üç kez sorulur; gerekçe en çok 600 karakter. 5. madde defter ve chatbot için de geçerlidir.

Belge başına istek 3'ten 9-12'ye çıktı (aynı anda en çok 6). Hesap sınırı 8 eşzamanlı istek: aynı anda gelen iki belge birbirini yavaşlatır.

## Denenip bırakılanlar

| Deneme | Sonuç |
|---|---|
| Sayfa çözünürlüğü (130 ve 300 dpi) | Bazı alanlar düzeldi, bazıları bozuldu |
| Formu bölümlere ayırmak, sütunları kesmek | "Yurt dışı" boş, firma bölümünde olmayan kaşe |
| Her değerle hücre başlığını yazdırmak | Alanlar kaydı, cevaplar yarıda kaldı |
| Ana soruyu ikiye bölmek | Madde 25'te 3 hatanın üçü de kaçtı; 32/41 |
| Kesit etiketini Türkçe yazmak | Fark yok |
| Kararlı olmayan ara sürümler (4 tur) | Temiz belgede 0/4, 1/5, 3/5, 1/5 ret; bu turların üçünde 1-4 belge okunamadı |

## Kontroller

Denetim servisinin 540 testi geçti. Defter (5 sayfa) ve chatbot (1 soru) EVREN'le kısaca denendi, cevap verdi; ikisinin tam ölçümü yenilenmedi. Render üzerinden canlı deneme yapılmadı.

Ayrıntılar: `degerlendirme/2026-12-25-evren-qwen3-vl-30b.md` ve `-tur2.md`.
