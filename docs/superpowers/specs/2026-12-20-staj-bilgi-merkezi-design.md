# Staj Bilgi Merkezi (8. adım) — tasarım

Kullanıcı onayı: 20.12.2026, "Önerilerle onayla".

## Amaç
Öğrenci stajla ilgili her şeyi tek sayfada bulur (GR-01): 17 adımlık süreç, staj türüne göre evraklar, başvuru dönemleri ve duyurular, yönerge ve el kitabı, tarih hesaplayıcı. Giriş yapmış öğrenci hangi adımda olduğunu görür (GR-04). Komisyon içeriği kod değiştirmeden düzenler (GR-03, GR-07).

## Kapsam
- GR-01, GR-02, GR-03, GR-04, GR-05, GR-06, GR-07, GR-08; FO-08 (mobil), FO-09 (birim bazında içerik), FO-04 (düzenlemeler denetim kaydına).
- Kapsam dışı: SSS (GR-09), takvim ve tatil düzenleme (GR-80, 11. adım), şablon yükleme (GR-81, 11. adım), chatbot.

## Kaynaklar ve içerik
- 17 adım: bölümün süreç sayfası (civa.gen.tr/ceng_staj/staj_sureci.html). Her adım: numara, etiket, başlık, açıklama, yapılacaklar, uyarılar. İçerik `data/bilgi_merkezi.json`'a aktarılır, seed buradan doldurur.
- **Tek sapma (kullanıcı kararı):** 5. adımın uyarısı "gerekirse bir gün fazla planlanabilir" madde 26 ile çeliştiği için "tam 20 iş günü; eksik de fazla da kabul edilmez" olarak yazılır ve madde 26'ya dayandığı belirtilir. Kural belgesi en üst kaynaktır.
- 17. adımın teslim süresi metni olduğu gibi kalır; bölüm sayfasındaki kesin tarih (30 Ekim 2026) komisyonun düzenleyebileceği bir duyuru olarak eklenir.
- Evraklar: bölüm staj sayfası (form kodları ve resmî indirme bağlantıları). Sürüm bilgisi bilinenler: EK-1 Rev. 01 (08.07.2026; Rev. 00 da geçerli), EK-1A Rev. 00 (19.03.2025). Bilinmeyenler boş kalır.
- Yönerge ve el kitabı: üniversitenin PDF adresleri; sayfaya gömülür (sunucu engellemiyor), telefonda gömülü PDF görünmediği için "yeni sekmede aç" bağlantısı.

## Yaklaşımlar (iş günü hesabı)
1. **TypeScript'e taşımak (seçilen):** takvim veritabanından okunur, hesap tarayıcıda anında yapılır; Python testlerindeki örneklerin aynısı TS testlerinde. Denetim servisi yayında değil, servis çağrısı gerekmez.
2. Denetim servisine istek: tek kaynak ama servis yayında değil ve her hesap bir ağ isteği olur.
3. Sunucu eylemi: her hesapta sunucuya gidiş; kazancı yok.

## Tasarım
- **Sayfa** `/bilgi-merkezi`, girişsiz açık. Bölümler: Duyurular ve dönemler · Süreç (17 adım) · Evraklar · Tarih hesaplayıcı · Yönerge ve el kitabı. Üstte bölüm bağlantıları. Ana sayfadan ve üst çubuktan bağlantı.
- **İçerik birimi:** girişsiz ziyaretçi BIL birimini, giriş yapmış kullanıcı kendi birimini görür. Seed içeriği BIL ve DEMO birimlerine yazar; `demo:reset` DEMO içeriğini geri kurar.
- **Şu an buradasın (GR-04):** her adım kaydında o adıma düşen durumların listesi tutulur (komisyon düzenleyebilir). Başlangıç eşlemesi: DRAFT, AI_CHECK, NEEDS_FIX → 8; COMMISSION_REVIEW → 9; SENT_TO_OFFICE → 10; SGK_CHECK → 11; IN_INTERNSHIP → 12; LOGBOOK_PENDING, LOGBOOK_REVIEW, RECORD_PENDING → 17; APPROVED, TRANSFERRED, GRADE_PENDING → hiçbir adıma düşmez, "süreç tamamlandı" gösterilir. Öğrencinin en son güncellenen stajı esas alınır; stajı yoksa "henüz başvuru yok" notu.
- **Evraklar (GR-05):** filtre yaz / dönem içi ve ücretli / ücretsiz (URL parametresiyle, JavaScript'siz çalışır). Her evrak: ad, kısa ad (EK-1…), form kodu, sürüm, indirme bağlantısı, hangi türlerde istendiği.
- **Tarih hesaplayıcı (GR-08):** yaz stajı. Girdi: başlangıç, cumartesi çalışma, iş günü (varsayılan ayar `staj.yaz_is_gunu`). Çıktı: bitiş tarihi, aradaki tatiller ve pazarlar dışında atlanan günler; uyarılar: başlangıç bahar bütünlemesinin bitişinden önce ya da aynı gün, bitiş güz başlangıcında ya da sonrasında, takvim eksik, başlangıç pazartesi değil (5. adım: "özel durum yoksa pazartesi"). Dönem içi için not: tatil verisi yalnızca yaz dönemini kapsıyor.
- **Komisyon sayfası** `/komisyon/bilgi-merkezi`: adımları düzenleme (etiket, başlık, açıklama, yapılacaklar ve uyarılar satır satır, durum eşlemesi), duyuru ekleme / düzenleme / yayından kaldırma, başvuru dönemleri ve yönerge/el kitabı adreslerinin düzenlenmesi. Her değişiklik `audit_logs`'a. Yalnızca kendi birimi.
- **Veri:** `InfoStep` (unitId, number, tag, title, description, actions[], warnings[], statuses[]), `InfoDocument` (unitId, sortOrder, shortName, title, formCode, version, url, kinds[], paidOnly), `Announcement` (unitId, title, body, isPublished, createdAt, updatedAt). Yönerge ve el kitabı adresleri `settings` tablosunda (`kaynak.yonerge`, `kaynak.el_kitabi`).
- Yeni bağımlılık yok.

## Kurucuya kalanlar
Görsel düzen, bileşen bölünmesi, form ayrıntıları, test kapsamı (iş günü hesabı ve adım eşlemesi saf fonksiyon olarak birim testli).
