# Sınama kümesi (EK-1, elle doldurulup taranmış)

Kaşe ve imza maddelerinin (19, 20, 22) gerçek mürekkeple ölçülmesi için. Geliştirme kümesi
(`test-data/ek1/`, sentetik) talimatların denendiği yerdir; bu küme yalnızca ölçmek içindir:
talimat bu belgelere bakılarak değiştirilmez.

## KVKK ve ücretsiz katman

Belgeler denetimde Google'ın ücretsiz katmanına gönderilir; veriler ürün geliştirmede kullanılabilir.

- Formdaki bütün bilgiler **sahte** olmalı (öğrenci, firma, yetkili, TC numarası, telefon, e-posta).
- İmzalar **uydurma** olmalı; hiç kimsenin gerçek imzası kullanılmamalı.
- Gerçek bir firma ya da kurum kaşesi kullanılmamalı; ıstampalı uydurma bir kaşe kullanılmalı.

## Belgeler (önerilen 8 form)

| Belge | Ne yapılır | Beklenen (19 / 20 / 22) |
|---|---|---|
| tarama_01 | Islak kaşe, ıslak iki imza | doğru / doğru / doğru |
| tarama_02 | Islak; yetkili imzası kaşenin üstünde | doğru / doğru / doğru |
| tarama_03 | Islak; başka bir kalem ve kaşe rengi | doğru / doğru / doğru |
| tarama_04 | Islak kaşe ve öğrenci imzası; yetkili imzası yok | doğru / yanlış / doğru |
| tarama_05 | Kaşe ve imzalar bilgisayarda eklenip yazdırılmış, sonra taranmış (düz zeminli resim) | yanlış / yanlış / yanlış |
| tarama_06 | Yalnızca öğrenci imzası yazdırılmış resim; kaşe ve yetkili imzası ıslak | doğru / doğru / yanlış |
| dijital_07 | Bilgisayarda doldurulmuş PDF; kaşe ve imzalar düz zeminli resim | yanlış / yanlış / yanlış |
| dijital_08 | Bilgisayarda doldurulmuş PDF; kaşe ve imzalar saydam zeminli resim | yanlış / yanlış / yanlış |

Diğer maddeler de etiketlenebilir; yalnızca etiketlenen maddeler ölçülür.

## Dosyalar

- `belgeler/<ad>.pdf`: taranmış ya da dijital belge.
- `belgeler.csv`: geliştirme kümesindeki sütunlar: `belge,sablon,stil,yukleme_zamani,kaynak,aciklama,bilincli_hatalar`.
  Taramalarda `kaynak` = `gercek_tarama`, dijitallerde `sentetik`.
- `etiketler.csv`: `belge,madde,beklenen` (`dogru` / `yanlis`).
- `alanlar.json` (isteğe bağlı): modelin okuması gereken değerler; yoksa alan okuma doğruluğu ölçülmez.

## Çalıştırma

```
python -m denetim.degerlendirme --kume sinama
```

Rapor `docs/raporlar/degerlendirme/<tarih>-<sağlayıcı>-<model>-sinama.md` olarak yazılır.
