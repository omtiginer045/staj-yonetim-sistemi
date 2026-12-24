# Aşama 15a: Akademik takvimin panelden yönetimi (GR-80)

Tarih: 24.12.2026 · Tasarım: `docs/superpowers/specs/2026-12-24-komisyonun-kurallari-design.md` (kararlar orada)

## Yapılanlar

- **`/komisyon/takvim`:** eğitim yılları (final, bütünleme, yaz okulu ve sınavları, sonraki güz) ve tatiller eklenir, düzenlenir, silinir. Kaydetmek **taslağı** değiştirir; yayımdakiyle farkı ekranda listelenir. "Onayla ve yayımla" ile madde 26, tarih hesaplayıcı, başvurunun iş günü sayısı ve chatbot yeni takvimi kullanır. Yayımlama, değişiklikleriyle `audit_logs`'a yazılır (`takvim.yayimlandi`).
- **Kurallar** (`src/lib/takvim-taslagi.ts`, saf): yıl adı, tarih sırası, tarihlerin yılın yazına ait olması, bütünlemenin zorunluluğu; tatilde süre ve yarım gün. Sıradaki yaz için eksikler (güz başlangıcı, tatil) uyarı olarak gösterilir.
- **Birim bazı (FO-09):** `academic_calendar` ve `holidays` artık `unitId` taşır. Migration `takvim_birim` var olan satırları her birime kopyalar. Demo komisyonun değişikliği gerçek birimi etkilemez; "Demo başvurularını yeniden kur" takvimi ana birimin takvimine döndürür.
- **Yeniden denetleme:** yalnızca takvim eksik olduğu için dönen başvurular listelenir; "Yeniden denetle" NEEDS_FIX → AI_CHECK geçişini yapar, öğrenci bir şey yüklemez. Yeni durum yok, yeni bir geçiş var. Öğrenciye bu durumda "Akademik takvim bekleniyor" denir (önceden "firmaya düzelttir" deniyordu).
- **Teslim tarihi:** İçerik sayfasında isteğe bağlı "defter ve sicil fişi son teslim tarihi" (`staj.defter_son_teslim`). Kaynaklar çeliştiği için boş gelir. Girilince Bilgi Merkezi'nde, öğrencinin defter ekranında ve chatbot'un sistem kurallarında görünür.
- **Seed:** takvimi olan birime dokunmaz. Önceden her çalıştığında panelden girileni ezerdi.
- **Aynı anda düzenleme:** taslakta sürüm sayacı var; iki üye çakışırsa ikincisi uyarılır, birincinin değişikliği kaybolmaz.

## Doğrulama

- `vitest` 281 test (yeni: takvim taslağı 14), `eslint`, `tsc`, `next build` temiz. Denetim servisi değişmedi.
- Migration yerel verinin üstünde çalıştırıldı: iki birimde de 5 yıl, 25 tatil; şemayla fark yok. Seed, panelden girilmiş güz başlangıcını korudu.
- Tarayıcıda demo hesaplarıyla (sabit cevaplı sahte denetim servisiyle, Gemini'ye istek gitmeden): hatalı tarih reddi, taslak, yayımlama, takvim yüzünden dönen başvurunun yeniden denetlenip komisyon onayına geçmesi, ana birimin etkilenmemesi, demo sıfırlama, 375 px görünüm.
- Denenmeyen: iki üyenin aynı anda düzenlemesi.

## Yayın

Migration merge'den önce (`npm run db:deploy`). Seed gerekmez: migration takvimi iki birime de kopyalar, yeni ayar yoksa boş sayılır. Yeni ortam değişkeni ve paket yok.

## Kalanlar

- 15b: GR-81 form sürümleri, GR-82 kontrol maddeleri.
- Takvimi PDF'ten otomatik okuma yapılmadı (isteğe bağlı). Tatil verisi hâlâ yaz odaklı; EK-1A kuralları eklenirse yıl boyu tatiller girilmeli.
