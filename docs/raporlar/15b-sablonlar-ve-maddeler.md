# Aşama 15b: Evrak şablonu sürümleri ve kontrol maddeleri (GR-81, GR-82)

Tarih: 24.12.2026 · Tasarım: `docs/superpowers/specs/2026-12-24-komisyonun-kurallari-design.md`

## Yapılanlar

- **`/komisyon/sablonlar` (GR-81):** her evrakın sürümleri; yeni sürüm ve boş form dosyası (PDF, DOCX, XLSX, en çok 4 MB) eklenir, sürüm yürürlüğe alınır ya da kaldırılır, yürürlükte olmayan sürüm silinir. Bilgi Merkezi ve chatbot yürürlükteki son sürümü sunar; dosya yüklenmemişse evrakın eski adresi kullanılır.
- **Madde 25:** EK-1 sürümü başlık kutusunun beş değerini taşır ve denetim isteğiyle gider. Talimattaki sürüm satırları yürürlüktekilerden kurulur; karar modelin. Okunan değerler pasif bir sürümle aynıysa madde her durumda `yanlis` olur ve gerekçe "Rev. 00 sürümü yürürlükten kaldırıldı; Rev. 01'i indir" der. EK-1'in en az bir sürümü yürürlükte kalmak zorundadır.
- **Talimat değişmedi:** bugünkü iki sürümle metin önceki talimatla bayt bayt aynıdır (testte özetiyle sabit). `JUDGE_PROMPT_VERSION` ve değerlendirme sonuçları geçerli.
- **`/komisyon/maddeler` (GR-82):** maddeler açılır, kapatılır, başlıkları düzenlenir. Kapalı madde denetlenmez; 19, 20 ve 22'nin hepsi kapalıysa kesit çağrısı yapılmaz. Madde 0 kapatılamaz. Kuralın mantığı ve yeni madde panelden eklenmez (kural belgesinden sapmamak için).
- **Kural seti sürümü:** her yayımlama yeni bir sürüm açar; eski denetim sonuçları kendi sürümü ve başlığıyla kalır. Maddeler artık birim bazında (FO-09).
- **Demo:** sürüm ve dosya eklenmez, yalnızca yürürlük değişir. "Demo başvurularını yeniden kur" sürümleri ve maddeleri de sıfırlar.
- **Seed:** panelden yapılan değişikliği ezmez. Değişiklikler `audit_logs`'a yazılır.

## Doğrulama

- Denetim servisi 502, web 295 test; `eslint`, `tsc`, `next build` temiz.
- Migration yerel verinin üstünde çalıştı: iki birimde 25'er madde, EK-1 Rev. 00 ve 01, EK-1A Rev. 00; şemayla fark yok.
- **Gerçek model** (Gemini, 4 istek; Rev. 00 pasif): Rev. 00 ile iki belge reddedildi, Rev. 01 ile iki belge geçti. Model başlığı beklenenden farklı biçimde yazdığı için pasif sürüm gerekçesi ilk denemede çıkmadı; ayrıştırıcı bu okumalarla düzeltildi ve okumalar teste eklendi. Düzeltmeden sonra modele yeniden istek gönderilmedi.
- Tarayıcıda (gerçek servis akışı, sahte model): pasif sürümle başvurunun reddi, kapatılan maddenin denetlenmemesi, değişen başlığın ekranda ve bildirimde görünmesi, dosya yükleme ve herkese açık indirme, pasif dosyanın 404 olması, silme, demo sıfırlama, 375 px görünüm.
- Denenmeyen: iki üyenin aynı anda yayımlaması; ikiden fazla yürürlükteki sürümün gerçek modelle ölçümü.

## Yayın

Migration merge'den önce (`npm run db:deploy`). Seed gerekmez: migration maddeleri ve sürümleri iki birime de yazar. Yeni ortam değişkeni ve paket yok. Render'daki denetim servisi de yeni sürümle yayınlanmalı; yayınlanana kadar pasif sürüm kuralı işlemez, eski servis yeni alanları yok sayar.

## Kalanlar

- 16: OpenAI uyumlu sağlayıcı (Ollama ve EVREN).
- Evrakların boş dosyaları yüklenmedi; komisyon panelden yükleyebilir, o zamana kadar bölümün adresleri kullanılır.
