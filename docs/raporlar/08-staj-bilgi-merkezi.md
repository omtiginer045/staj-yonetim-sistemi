# Aşama 8: Staj Bilgi Merkezi

Tarih: 20.12.2026 · Geliştirme sırası adımı: 8 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Öğrencinin stajla ilgili her şeyi tek sayfada bulması (GR-01): 17 adımlık süreç, staj türüne göre evraklar, başvuru dönemleri ve duyurular, yönerge ve el kitabı, tarih hesaplayıcı. Giriş yapmış öğrenci süreçte hangi adımda olduğunu görür; komisyon içeriği kod değiştirmeden düzenler.

Tasarım: `docs/superpowers/specs/2026-12-20-staj-bilgi-merkezi-design.md`; uygulama planı: `docs/superpowers/plans/2026-12-20-staj-bilgi-merkezi.md`.

## Kararlar (kullanıcıyla, 20.12.2026)

| Konu | Karar |
|---|---|
| 17 adımın içeriği | Bölümün süreç sayfasından (civa.gen.tr/ceng_staj/staj_sureci.html) olduğu gibi alındı |
| 5. adımın uyarısı | Kaynakta "gerekirse bir gün fazla planlanabilir" yazıyor; madde 26 tam 20 iş günü istediği için "Tam 20 iş günü olmalı; eksik de fazla da kabul edilmez (denetim kuralları madde 26)" yazıldı. Kural belgesinden sapılmaz. |
| 17. adımın teslim süresi | Metin olduğu gibi kaldı ("okul başladıktan sonra 1 ay"); bölüm sayfasındaki kesin tarih (30 Ekim 2026) komisyonun düzenleyebileceği bir duyuru olarak eklendi. Hangisinin geçerli olduğu GEREKSINIMLER.md'de hocaya sorulacaklar arasında. |
| Sayfa erişimi | Girişsiz açık; öğrenciye ek olarak "şu an bu adımdasınız" |
| İş günü hesabı | TypeScript'e taşındı; Python testlerindeki örneklerin aynısıyla test edildi (denetim servisi yayında değil, hesap tarayıcıda anında yapılır) |
| Evrak dosyaları | Barındırılmıyor; resmî indirme adreslerine bağlantı (şablon yükleme 11. adımda, GR-81) |
| Yeni bağımlılık | Yok |

## Yapılanlar

### Veri

- Yeni tablolar (migration `bilgi_merkezi`): `info_steps` (numara, etiket, başlık, açıklama, yapılacaklar, uyarılar, adıma düşen durumlar), `info_documents` (kısa ad, ad, form kodu, sürüm, adres, staj türleri, yalnızca ücretli mi), `announcements` (başlık, metin, yayında mı). Hepsi birime bağlı (FO-09).
- İlk veri `data/bilgi_merkezi.json` (akademik takvimle aynı düzen). Seed bu içeriği birimde adım yoksa yazar; komisyonun panelden yaptığı düzenlemeler sonraki `db:seed` çalıştırmalarında ezilmez. Demo birimi `demo:reset` ile her seferinde baştan kurulur.
- Ayarlar `prisma/ayarlar.ts`'e taşındı (`seedSettings`); yeni anahtarlar `kaynak.yonerge` ve `kaynak.el_kitabi`. `demo:reset` demo biriminin ayarlarını da varsayılana döndürür (demo komisyonu artık dönemleri değiştirebiliyor).
- Evrak sürümleri: EK-1 Rev. 01 (08.07.2026; Rev. 00 da geçerli, madde 25), EK-1A Rev. 00 (19.03.2025), şablonların başlık kutusundan. EK-2 ve diğerlerinin sürümü bilinmiyor; "—" görünür.

### `/bilgi-merkezi` (GR-01…GR-08)

| Bölüm | Gereksinim | Ayrıntı |
|---|---|---|
| Dönemler ve duyurular | GR-07 | Yaz ve dönem içi başvuru dönemi ayarlardan, "şu an açık / kapalı" Türkiye saatine göre; yayındaki duyurular |
| Süreç (17 adım) | GR-02, GR-04 | Her adımda etiket, başlık, açıklama, yapılacaklar, uyarılar. Öğrencinin en son güncellenen stajının durumu hangi adıma bağlıysa o adım vurgulanır; onaylandı / aktarıldı / not bekleniyor durumlarında "süreç tamamlandı", stajı yoksa "henüz başvurunuz yok", durumu hiçbir adıma bağlı değilse durumun adı |
| Evraklar | GR-05 | Yaz / dönem içi ve ücretli / ücretsiz filtresi adres parametresiyle (JavaScript'siz çalışır); her evrak form kodu, sürüm ve resmî indirme bağlantısıyla |
| Tarih hesaplayıcı | GR-08 | Başlangıç, iş günü (varsayılan ayardan), cumartesi çalışma → bitiş tarihi, sayılmayan günler (bayram adıyla), uyarılar: bütünleme bitmeden başlama, güz yarıyılına taşma, takvimi girilmemiş yıl, pazartesi dışı başlangıç (5. adım). Ölçütler madde 26 ile aynı |
| Yönerge ve el kitabı | GR-06 | Geniş ekranda sayfa içinde PDF; her zaman "yeni sekmede aç" (telefonda gömülü PDF görünmez) |

Üst çubukta herkese "Bilgi Merkezi" bağlantısı; ana sayfanın birinci düğmesi.

### `/komisyon/bilgi-merkezi` (GR-03, GR-06, GR-07)

- Dönemler (yaz başlangıç/bitiş AA-GG, dönem içi son gün 1–28) ve yönerge / el kitabı adresleri. Adresler sayfaya gömüldüğü için yalnızca `https://` ve `balikesir.edu.tr` (ya da alt alan adları) kabul edilir: yayındaki demo komisyon hesabıyla herkes girebildiği için dışarıdan bir sayfa gösterilemesin.
- Duyuru ekleme, düzenleme, yayından kaldırma / yeniden yayımlama.
- Her adımın bütün alanları ve adıma bağlı durumlar. Bir durum yalnızca bir adıma bağlanabilir; çakışmada "Taslak zaten 8. adıma bağlı; önce oradan kaldırın." hatası.
- Doğrulama hatasında girilen değerler korunur. Her değişiklik `audit_logs`'a yazılır (`bilgi.adim_guncellendi`, `bilgi.duyuru_kaydedildi`, `bilgi.duyuru_yayin`, `bilgi.ayarlar_guncellendi`). Komisyon yalnızca kendi biriminin içeriğine dokunur.
- İçerik birim bazında: girişsiz ziyaretçi BIL içeriğini, demo kullanıcılar DEMO içeriğini görür. Demo komisyonun yaptığı değişiklik gerçek içeriği bozmaz.

## Doğrulama

- Birim testleri: `npm test` → 94 test (yeni: iş günü 30, Bilgi Merkezi yardımcıları 23, form doğrulama 7, tarih 1).
- Bağımsız gözden geçirme (bütün dal): kritik bulgu yok. İki önemli bulgu düzeltildi, testleri önce başarısız sonra başarılı: kaynak adreslerinin alan adı sınırı ve durumu adıma bağlı olmayan öğrenciye yanlış "başvurunuz yok" iletisi.
- `npm run lint`, `npm run typecheck` temiz; `DATABASE_URL` boşken `npm run build` geçiyor (iki yeni sayfa kısmi ön işleme).
- `db:seed` iki kez: ikinci çalıştırmada "var olan içerik korundu"; BIL ve DEMO'da 17 adım, 8 evrak, 1 duyuru.
- Tarayıcıda (yerel): girişsiz görünüm; evrak filtresi (ücretsiz yaz → 5 evrak, geçersiz parametre → 8 evrak); hesaplayıcı (15.07.2026 → 12.08.2026, bayram atlanıyor); demo öğrenci "henüz başvurunuz yok"; geçici bir komisyon onayı kaydıyla "Şu an 9. adımdasınız" ve 9. adımın vurgusu (kayıt sonra silindi); 375 px genişlikte taşma yok; demo komisyonla çakışma hatası, adım kaydı, duyuru ekleme ve kaldırma; demo değişikliği girişsiz görünümde yok; konsolda hata yok. Ardından `demo:reset`.

## Yayına alma (kullanıcıda)

Yeni tablolar ve ilk veri için merge'ten **önce** Neon'da bir kez (doğrudan, pooler'sız adresle):

```powershell
$env:DATABASE_URL="<neon doğrudan adresi>"; npm run db:deploy; npm run db:seed; Remove-Item Env:DATABASE_URL
```

Seed çıktısında `bilgi merkezi: 17 adım, 8 evrak yazıldı` görünmeli. Vercel'de yeni ortam değişkeni yok.

## Bilinen sınırlar ve kalanlar

- **Kaynak tutarsızlıkları:** 8. adım "bölüm staj sayfasındaki online form" diyor; bu sistemde başvuru 9. adımda eklenecek. Komisyon metni panelden güncelleyebilir. Teslim süresi kaynaklarda farklı (GEREKSINIMLER.md, "Kaynaklardaki tutarsızlıklar").
- **Yayındaki demo içeriği herkese açık:** demo komisyon hesabıyla herkes duyuru ve adım metnini değiştirebilir (adres değiştirme üniversite alan adıyla sınırlı). `demo:reset` elle çalıştırılır; zamanlanmış sıfırlama (Vercel Cron) düşünülebilir (rapor 07'de de açık).
- **Küçük kalanlar (gözden geçirmeden):** tamamlanmış durumlar (onaylandı, aktarıldı, not bekleniyor) panelde bir adıma işaretlenebiliyor ama etkisi yok; hesaplayıcı 9999 yılının son günleri gibi uç girdilerde anlamsız tarih verebilir; iki komisyon üyesi aynı anda kaydederse durum çakışma denetimi atlanabilir; sonuç satırı iş günü sayısını yazıldığı gibi gösterir ("020").
- **Evrak listesi panelden düzenlenmiyor:** şablon yükleme ve sürümlendirme ile birlikte 11. adımda (GR-81).
- **Dönem içi hesap:** hesaplayıcı yaz stajı içindir; tatil verisi yalnızca yaz dönemini kapsıyor (CLAUDE.md, madde 26).
- **SSS (GR-09, "iyi olur"):** yapılmadı; chatbot (13. adım) ile birlikte düşünülebilir.
- **Akademik takvim ve tatil düzenleme (GR-80):** 11. adımda.
- Sonraki adım: 9, Başvuru ve denetim entegrasyonu.
