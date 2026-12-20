# Başvuru ve denetim entegrasyonu (9. adım) — tasarım

Kullanıcı onayı: 20.12.2026, "Önerilerle onayla" (1-a, 2-a, 3-a).

## Amaç
Öğrenci başvuru formunu doldurur, KVKK onayıyla evraklarını yükler; EK-1 denetim servisinde yapay zekâyla denetlenir. Yanlış madde varsa öğrenci madde ve gerekçeyi görür, yalnızca hatalı evrakı yeniden yükler ya da gerekçeli itiraz edip gönderir. Kapsam: GR-10…GR-18, FO-01, FO-03, FO-04, FO-07, FO-10.

## Kararlar
1. **Depolama:** dosyalar bir arayüzün (`putFile`, `getFile`) arkasında; sürücü PostgreSQL tablosu (`stored_files`). Yeni bağımlılık yok. S3 gerekirse (defterler, 12. adım) arayüze yeni sürücü eklenir.
2. **Denetim:** yükleme kaydedilir, durum `AI_CHECK`, denetim `after()` ile yanıttan sonra çalışır; sayfa birkaç saniyede bir yenilenir. Servis meşgulse ya da ulaşılamazsa "denetim sırada" ve "yeniden denet" düğmesi.
3. **Yayındaki demo:** demo biriminde dosya yükleme yok; sahte test setinden örnek belge seçilir. Örneğin yükleme zamanı `belgeler.csv`'deki zamandır (madde 21); demo biriminde başvuru dönemi denetlenmez (notla gösterilir); form örneğin bilgileriyle dolar. Demo dışında gerçek yükleme.

## Yaklaşımlar
Tasarım mesajında üç kararın her biri için iki seçenek sunuldu; seçilmeyenler: S3 şimdiden (yeni bağımlılık + hesap), serviste iş kuyruğu ve geri çağırma (servise durum tutmak düşer), demoda serbest yükleme (KVKK riski).

## Tasarım
- **Servis** `POST /denetim` (API anahtarı): çok parçalı istek, `belge` (PDF) + `baglam` (JSON: `yukleme_zamani` ISO saat dilimli, `takvim` `data/akademik_takvim.json` biçiminde, `bilinen_isaretler` [{belge, tur, dhash}]). Yanıt: `belge_turu`, `kural_seti_tanimli`, `maddeler`, `isaretler`, `okunan_alanlar` (GR-18 için: öğrenci no, ad soyad, firma, başlangıç ve bitiş ISO), `model` {saglayici, model, istem_surumleri}. Sağlayıcı meşgul → 503; PDF okunamıyor → 422; diğer sağlayıcı hatası → 502.
- **Form** (`/ogrenci/basvuru`, GR-11, GR-12): tür (yaz / dönem içi), yurt dışı, ücretli; firma adı, şehri, telefonu, e-postası; sorumlu mühendis adı ve unvanı; başlangıç, bitiş, cumartesi çalışma; iş günü tarihlerden hesaplanır. Danışman seçilmemişse ve dönem kapalıysa (demo hariç) başvuru açılmaz (GR-10). Öğrencinin aynı anda tek açık başvurusu (DRAFT, AI_CHECK, NEEDS_FIX) olur.
- **Evraklar** (GR-13, GR-14): yaz → EK-1, dönem içi → EK-1A, ücretli → ayrıca EK-2, EK-3. Yalnızca PDF, en çok 4 MB (Vercel istek sınırı 4,5 MB). Yüklemeden önce KVKK aydınlatma metni ve açık rıza; `consent_records`'a metin sürümüyle. Eksik evrakla gönderilemez.
- **Denetim** (GR-15): yalnızca ana form (EK-1 / EK-1A) servise gider; EK-2, EK-3 saklanır. Bütün maddeler `dogru` ya da kural seti tanımlı değil (EK-1A) → `COMMISSION_REVIEW`; bir `yanlis` → `NEEDS_FIX`. Sonuç `check_results` + `check_item_results` (model, sağlayıcı, istem sürümleri, kural seti sürümü), işaret özetleri `mark_fingerprints`. Bilinen işaretler: aynı birimin başka başvurularının belgeleri; aynı başvurunun önceki sürümleri ve demoda aynı örnekten üretilmiş belgeler gönderilmez.
- **Düzeltme ve itiraz** (GR-16, GR-17): `NEEDS_FIX`'te öğrenci ya "düzelt" der (→ `DRAFT`, yalnızca ana form yeniden yüklenebilir, sonra yeniden gönderir → `AI_CHECK`) ya da her yanlış madde için gerekçe yazıp "yine de gönder" der (→ `COMMISSION_REVIEW`, `hasObjection`, `objections` kayıtları).
- **GR-18** (İ): formdaki öğrenci no, ad soyad, firma ve tarihler `okunan_alanlar` ile karşılaştırılır; fark uyarı olarak gösterilir, başvuruyu engellemez (kural belgesinde yok).
- **Belge görüntüleme** (FO-03, FO-04): `/api/belgeler/[id]`, öğrenci yalnızca kendi belgesini, komisyon kendi biriminin belgelerini görür; her görüntüleme `audit_logs`'a.
- **Durum geçmişi:** her geçiş `status_history`'ye (bildirimler 10. adımda buradan).
- Kapsam dışı: komisyonun listesi, onay ve reddi, Excel (11. adım); Ollama (sunumdan önce).
