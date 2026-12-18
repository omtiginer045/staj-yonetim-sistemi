# Aşama 6b: Kaşe ve imza maddeleri, sürüm 2 (kesitler)

Tarih: 18.12.2026 · Geliştirme sırası adımı: 6 (devam) · Önceki rapor: [06-model-ve-pdf-maddeleri.md](06-model-ve-pdf-maddeleri.md)

## Amaç

Rapor 06'da modelin taranmış belgelerdeki ıslaklık ve yapıştırma yargısı tutarsızdı: 13 yanlış red vardı ve temiz belgelerden 02 ile 04 reddedildi. Kullanıcı (c) seçeneğini seçti. Kural belgesinden sapılmayacak; iyileştirme, kuralın karar türü içinde daha iyi girdi ve talimatla yapılacak.

## Kararlar (kullanıcıyla, 18.12.2026)

1. **Ayrı kesit çağrısı (`judge_marks`):** Model önce işaretlerin var olup olmadığını ve yerini bildirir (judge, talimat sürümü 2). Her işaret, bildirilen yerden çevresiyle birlikte 300 dpi PNG olarak kesilip ayrı bir çağrıyla gönderilir.
2. **Yapıştırma koşul koşul sorulur:** Model, kural belgesindeki "Resim olarak yapıştırılmamış" tanımının görsel koşullarını ayrı ayrı yanıtlar: düz renkli dikdörtgen zemin, keskin kenar, farklı çözünürlük. Kod bunları kuralın cümlesine göre birleştirir: koşullardan biri bile sağlanmıyorsa madde yanlıştır. "Islak" tek bir yargı olarak kalır, çünkü tanımı bir koşul listesi değil, ipuçlarının tarifi.
3. **Kümeler:** Mevcut 24 sentetik belge geliştirme kümesidir. Ayrı bir sınama kümesinin (`test-data/ek1/sinama/`) altyapısı kuruldu: kullanıcının gerçek kalem ve uydurma bir kaşeyle doldurup tarayacağı sahte formlar için. Sınama kümesinin sonucu ayrı raporlanır.
4. **İş bu dalda yapıldı.** Bütçe en çok 3 tur; talimat yalnızca kural belgesindeki tanımlarla gerekçelendirilebilecek biçimde değiştirilir.
5. **Sınama kümesi isteğe bağlı; PR onsuz açılıyor.** Ders projesinin kabul kriterleri (GEREKSINIMLER.md, Bölüm 9, kriter 2 ve 3) yalnızca sahte evraktan oluşan bir test seti istiyor; gerçek mürekkeple taranmış form şartı yok. Geliştirme kümesi iki kriteri de karşılıyor. Sınama kümesi, ıslaklığın gerçek mürekkeple ölçülmesi için ileride eklenebilir.

## Yapılanlar

| Dosya | İçerik |
|---|---|
| `denetim/model/karar.py` | `MarkLocation` (var mı, sayfa, kutu), `MarkAssessment` (görünüyor mu, ıslak mı, düz zemin, keskin kenar, farklı çözünürlük; gerekçe önce), `Ek1MarksJudgement` |
| `denetim/model/istem.py` | `JUDGE_PROMPT_VERSION = "2"`: kaşe/imza kısmı yalnızca var mı ve nerede. `MARKS_PROMPT` (sürüm 1): ortak tanımlar "Islak" ve "Resim olarak yapıştırılmamış" koşul koşul. Madde 20'deki "kaşenin üzerinde de yanında da olabilir" ifadesinden "kaşenin üstüne atılmış imza ayrı bir işarettir" cümlesi eklendi. Dosyada sürüm geçmişi tutuluyor. |
| `denetim/pdf/kesit.py` | Kesit çizimi: model kutusu, eşleştirme payı %2 ve kesit payı %3 (çevredeki matbu yazı için); 300 dpi, PNG. Yer bildirilmemişse sayfanın tamamı 150 dpi'da gönderilir. |
| `denetim/model/saglayici.py`, `gemini.py` | `VisionProvider.judge_marks(kesitler)`; Gemini'de her kesitten önce hangi işarete ait olduğunu söyleyen bir satır gider. |
| `denetim/kurallar/model_maddeleri.py` | Birleştirme: var mı (judge) + kesitteki koşullar (judge_marks) + PDF kanıtı. Gerekçe örneği: "Kaşe ıslak görünmüyor; kaşe resim olarak yapıştırılmış görünüyor (çevresinde düz renkli dikdörtgen zemin var, kenarları keskin, …)". Kesit için cevap gelmezse madde yanlıştır. |
| `denetim/akis.py` | judge → (EK-1A ise dur) → alan çıkarımı → kesitler → judge_marks → PDF incelemesi |
| `denetim/degerlendirme/` | `.cache/isaret/` önbelleği; anahtarı kesitlerin kendisidir, yani yer değişirse model yeniden sorulur. Yeni seçenekler: `--kume sinama`, `--karsilastir onceki.json` (madde sonuçları yan yana), `--ad-eki`. Rapora "koşul bazında" tablosu (hangi koşul kaç kez tetiklendi, kaçı temiz işarette) ve kesit süresi eklendi. `alanlar.json` artık isteğe bağlı. |
| `test-data/ek1/sinama/README.md` | Sınama kümesinin biçimi, KVKK uyarıları ve önerilen 8 form |
| `tests/` | Kesitler, `judge_marks`, koşul başına sonuç, sınama kümesi yükleme, karşılaştırma bölümü; toplam 420 test |

## Sonuçlar: geliştirme kümesi, 1. tur

Tam rapor: [`degerlendirme/2026-12-18-gemini-gemini-3.5-flash-lite-kesit-tur1.md`](degerlendirme/2026-12-18-gemini-gemini-3.5-flash-lite-kesit-tur1.md). Model gemini-3.5-flash-lite; talimatlar: çıkarım 1, karar 2, kesit 1.

| Ölçüt | Rapor 06 (karar 1) | 1. tur (karar 2 + kesit 1) |
|---|---|---|
| Yakalanan bilinçli hata | 37/41 (%90,2) | **38/41 (%92,7)** ✅ |
| Reddedilen temiz belge | 2/5 (02, 04) ❌ | **0/5** ✅ |
| Madde 19, kaşe: doğru karar / yanlış red / kaçan | 18 / 5 / 0 | **23 / 0 / 0** |
| Madde 20, yetkili imzası | 15 / 7 / 1 | **22 / 1 / 0** |
| Madde 22, öğrenci imzası | 22 / 1 / 0 | **23 / 0 / 0** |
| Model + PDF maddeleri toplam | 55/69 | **68/69** |
| Bütün maddeler | 559/576 | **572/576 (%99,3)** |

**Kabul kriteri 2 geliştirme kümesinde karşılanıyor.** Kural ve model maddeleri (0, 9, 10, 25) değişmedi.

### Ne değişti

- **Model artık dijital yapıştırmaları kendisi görüyor:** 06, 07 ve 08'in 9 işaretinin hepsinde düz zemin, keskin kenar, farklı çözünürlük ve "ıslak değil" yanıtlarını verdi. Rapor 06'da bunların hiçbirini görmemişti.
- **Taranmış ıslak kaşelere artık "yapıştırılmış" demiyor:** Koşul tablosunda temiz işaretlerde hiçbir koşul tetiklenmedi.
- **Kaşenin üstündeki imzayı buluyor:** 02, 09, 14 ve 16'daki yanlış "imza yok" kararları kalktı. İmzasız 10'da imza "yok" dendi; rapor 06'da bu hata kaçmıştı.

### Kalan hatalar

- **Belge 19, madde 20 (yanlış red):** Kaşenin üstündeki imza bu belgede "yok" sayıldı.
- **Belge 11, madde 22:** Kesitte yeşil dikdörtgen açıkça görünüyor, ama model "düz zemin yok, ıslak" dedi. Madde yine yanlış çıktı, çünkü PDF incelemesi ayrı resmi buldu. Model ile PDF incelemesinin ayrıştığı tek yer burası. Talimatta düz zemin zaten açıkça tarif ediliyor; bunu tek bir belgeye göre değiştirmek aşırı uyum olurdu.
- **Belge 18, madde 25 (kaçan, değişmedi):** Model "Sayfa No 1/2" değerini okuyup yine de uyumlu dedi. Kural belgesine göre karar modelde kalıyor; komisyona sorulacak bir not.
- Madde 6 ve 14 (alan çıkarımı, değişmedi): rapor 05'teki iki kaçan hata.

**2. tur yapılmadı.** Geliştirme kümesinde 69 kaşe/imza kararının 68'i doğru, kalan iki hatanın da belgeye özgü olmayan bir çözümü görünmüyor. Bu noktadan sonraki iyileştirme sentetik sete uyum riski taşıyor. Talimatın genelleyip genellemediği ancak ayrı bir kümeyle (sınama kümesi) ölçülebilir.

### Süre (FO-07)

Belge başına üç model çağrısı gidiyor. Tek denemede karar 2–9 sn, kesit 3–9 sn sürüyor (24 karar isteğinin 18'i, 23 kesit isteğinin 20'si tek denemede bitti). Ortalama 35,6 sn, en uzun 89,8 sn; 4 belge 60 sn'yi aştı. Aşımın nedeni yine yoğunluk beklemeleri.

## Sınırlar

- **Sentetik ıslaklık:** Geliştirme kümesindeki "ıslak" işaretler taklit (rapor 04). Bu sonuç sistemin bizim taklidimizi ayırt edebildiğini gösteriyor, gerçek mürekkebi değil. Sınama kümesi olmadığı için bu sınır açık kalıyor.
- **Talimat aynı kümede geliştirildi:** Sonuçlar, talimatın denendiği kümeden geliyor; yeni belgelerde biraz daha düşük çıkabilir.
- **Kesit ayrıntı eklemez:** Taranmış belgede 300 dpi kesit, taramanın kendi çözünürlüğünden (test setinde 170 dpi) fazlasını göstermez; yalnızca modelin bölgeyi küçültmeden görmesini sağlar.
- **Taramadaki yapıştırma:** Yapıştırılıp yazdırılan formda PDF kanıtı yoktur; karar yalnızca modelin kesit gözlemine kalır. Geliştirme kümesinde böyle bir örnek yok, sınama kümesinde var (tarama_05, tarama_06).

## Kalanlar

- **Sınama kümesi (isteğe bağlı):** Altyapı hazır. Formlar `test-data/ek1/sinama/README.md`'deki gibi hazırlanırsa etiketler ve CSV'ler yazılır, `python -m denetim.degerlendirme --kume sinama` çalıştırılır ve sonuç ayrı raporlanır.
- Madde 25 (belge 18), madde 8'deki kaşe istisnası: komisyona sorulacak.
- Ollama sağlayıcısı sunumdan önce: artık `extract_fields`, `judge` ve `judge_marks` gerekiyor.
- FO-07: paralel çağrı ve "denetim sırada" durumu 9. adımda.
