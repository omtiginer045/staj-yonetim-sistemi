# Aşama 11: Komisyon paneli ve staj bürosuna toplu e-posta

Tarih: 20.12.2026 · Geliştirme sırası adımı: 11 (CLAUDE.md, "Geliştirme sırası")

## Amaç

Komisyonun başvuruları filtreli listede görmesi (GR-20), yapay zekâ sonucunu madde madde incelemesi (GR-21), onaylaması ya da gerekçeyle reddetmesi (GR-22), onaylıları tek Excel ekiyle staj bürosuna göndermesi (GR-23, kabul kriteri 4), büro adresini ve gönderim yöntemini ayarlaması (GR-24), imzalı onay belgesini yüklemesi (GR-25). Ayrıca SGK hatırlatması ve işaretleri (GR-30, GR-31) için günlük cron.

## Kararlar (kullanıcıyla, 20.12.2026)

| No | Konu | Karar |
|---|---|---|
| 1 | Onay durumu | Yeni durum eklenmedi. Onay `approvedAt` ve `approvedById` alanlarını doldurur, durum COMMISSION_REVIEW'da kalır; öğrenciye `COMMISSION_APPROVED` olayıyla bildirim gider. Büroya gönderilince SENT_TO_OFFICE. |
| 2 | Ret sonrası düzeltme | Ret gerekçe ve yeniden yüklenecek evrak seçimi ister (GR-17). Öğrenci yalnızca o evrakları yükler. Ana form yeniden yüklendiyse yapay zekâ denetimi tekrar çalışır; yüklenmediyse başvuru doğrudan komisyona döner (model isteği gitmez). |
| 3 | Excel | Bağımlılık eklenmedi: `src/lib/xlsx.ts` tek sayfalık .xlsx'i Node'un zlib'iyle (deflateRawSync, crc32) zip olarak yazar. |
| 4 | Sütunlar | Sıra, öğrenci no, ad soyad, öğrenci e-postası, staj türü, yurt içi/dışı, ücretli, firma, firma şehri, firma telefonu, firma e-postası, sorumlu mühendis, unvanı, başlangıç, bitiş, iş günü, cumartesi, komisyon onay tarihi. **TC kimlik numarası toplanmaz** (KVKK, veri en aza indirme); GEREKSINIMLER'de hocaya sorulacaklara eklendi. |
| 5 | Büro adresi ve yöntem | Ayarlar: `staj_burosu.eposta`, `staj_burosu.yontem` ("eposta" Excel ekli e-posta / "indir" yalnızca Excel). Gerçek birimde adres boş; demoda `staj-burosu@example.com`. Bilgi Merkezi'ndeki gerçek büro adresi hiçbir zaman seed'e ya da varsayılana yazılmaz. |
| 6 | Gönderim ve demo | Her gönderim `office_dispatches`'e yazılır (kim, ne zaman, alıcı, stajlar, Excel, sonuç). Demoda ve "indir" yönteminde e-posta gitmez, gönderim yine geçerlidir. Gerçek birimde e-posta gönderilemezse durumlar değişmez, kayıt FAILED olur, Excel yine indirilebilir. |
| 7 | Onay belgesi | Onaylanmış (ya da sonraki aşamadaki) başvuruya PDF. Öğrenci kendi sayfasından indirir, `APPROVAL_LETTER` olayıyla bildirim alır. Demoda dosya yüklenmez; "DEMO - SAHTE" yazan küçük bir PDF üretilir (`src/lib/sahte-pdf.ts`, bağımlılıksız). |
| 8 | Günlük cron ve SGK | `/api/cron/gunluk`, Vercel cron her gün 03:00 UTC (06:00 TR), `CRON_SECRET`. Başlangıca 3 gün kala SENT_TO_OFFICE → SGK_CHECK (bildirim SGK hatırlatmasıdır); yurt dışında SGK atlanır, başlangıç günü IN_INTERNSHIP. SGK_CHECK → IN_INTERNSHIP başlangıç günü geldiğinde ve öğrenci SGK'yı işaretlediyse; işaretlenmediyse beklenir, komisyon uyarı görür. Bekleyen bildirim olayları da toplanır. Stajın bitişinde LOGBOOK_PENDING 12. adıma; GR-32 (iyi olur) yapılmadı. |
| 9 | Demo verisi | 12 sahte başvuru (8 onaylı, 2 bekleyen ve biri itirazlı, 2 gönderilmiş), 2027 yazı; belgeler temiz örneklerin kopyası, denetim sonuçları sabit ("demo verisi"). Demo komisyonda "Demo başvurularını yeniden kur" düğmesi; demo öğrencinin kendi başvurusuna dokunmaz. |

Uygulamada verilen kararlar:

- **Ret, onayı geri alır:** onaylanmış ama gönderilmemiş başvuru da düzeltmeye gönderilebilir; onay alanları temizlenir.
- **İtiraz yalnızca yapay zekâ reddine:** komisyonun düzeltme isteğine itiraz formu gösterilmez.
- **Komisyon reddinden sonra itirazlı işaret korunur** (doğrudan komisyona dönüşte); yeniden yapay zekâ denetimine giderse sıfırlanır.
- **SGK işareti anında geçiş:** öğrenci başlangıç günü geldikten sonra SGK'yı işaretlerse cronu beklemeden IN_INTERNSHIP'e geçer (aynı kural, `src/lib/gunluk.ts`).
- **Bildirim bağlantısı:** komisyona giden bildirimler artık ilgili başvurunun inceleme sayfasına gider.
- **Gönderimden sonra liste boşalsa da** sonuç mesajı ve Excel bağlantısı ekranda kalır (doğrulamada bulunup düzeltildi).

## Yapılanlar

### Veri (migration `komisyon_paneli`)

- `internships`: `approvedAt`, `approvedById`, `rejectedAt`, `fixDocuments`, `sgkConfirmedAt`, `obsConfirmedAt`.
- `office_dispatches` (+ staj ilişkisi), `DispatchStatus` (SENT, NOT_SENT, FAILED).
- `NotificationEventType`: `COMMISSION_APPROVED`, `APPROVAL_LETTER`.

### Kurallar (saf, birim testli)

| Dosya | İş |
|---|---|
| `src/lib/komisyon.ts` | Liste sorgusu ve filtreler, onay/ret koşulları, gönderim koşulları, Excel satırları, dosya adı, büro e-postası |
| `src/lib/takip.ts` | Günlük geçiş kuralları (SGK, staj başlangıcı) |
| `src/lib/basvuru.ts` | `reuploadableDocuments`, `resubmitRoute` (ret sonrası yeniden gönderim) |
| `src/lib/xlsx.ts` | .xlsx yazıcı (zip, XML, kalın başlık, dondurulmuş ilk satır, sütun genişlikleri) |
| `src/lib/sahte-pdf.ts` | Demo onay belgesi |
| `src/lib/bildirim/sablonlar.ts` | Ret (yüklenecek evraklarla), düzeltilen başvurunun komisyona dönüşü, büroya gönderim, SGK (başlangıç tarihiyle), onay, onay belgesi |

### Ekranlar

- `/komisyon`: sayaçlar (onay bekleyen, itirazlı, gönderilecek, düzeltmede) ve "stajı başladığı hâlde SGK işaretlenmedi" uyarısı.
- `/komisyon/basvurular`: filtreler URL'de (durum, tür, başlangıç aralığı, ad/numara), onaylı satırlarda seçim ve "Staj bürosuna gönder (N)".
- `/komisyon/basvurular/[id]`: bilgiler, evraklar, yapay zekâ sonucu (itiraz gerekçesi ilgili maddenin altında), GR-18 farkları, karar, onay belgesi, zaman çizelgesi.
- `/komisyon/ayarlar`: büro adresi ve yöntemi, gönderim geçmişi ve Excel indirme.
- Öğrenci `/ogrenci/basvuru`: komisyonun düzeltme isteği (gerekçe, evraklar), onay notu, onay belgesi, SGK/OBS işaretleri.
- `/api/gonderimler/[id]`: Excel indirme (yalnızca aynı birimin komisyonu, loglanır).

### Cron

`/api/cron/gunluk` (`vercel.json`), yerelde `npm run cron:gunluk`. Yeni ortam değişkeni `CRON_SECRET` (`.env.example`).

## Doğrulama

- `npm run test`: 14 dosya, 201 test. `npm run lint`, `npm run typecheck`, `next build` temiz.
- Excel: üretilen dosya Microsoft Excel'de açıldı (Türkçe karakterler, özel karakterler, kalın başlık, 18 sütun, numaraya göre sıra, GG.AA.YYYY tarihler, onay tarihi Türkiye saatiyle).
- Tarayıcıda (yerel demo, Gemini'ye istek gitmedi; öğrenci denetimi sabit cevaplı sahte servisle):
  - Komisyon itirazlı ve bekleyen başvuruyu onayladı; sahte onay belgesi eklendi, PDF tarayıcıda açıldı.
  - **Kabul kriteri 4:** 10 onaylı başvuru seçilip tek tıkla gönderildi; 10'u SENT_TO_OFFICE oldu, gönderim kaydı ve Excel oluştu.
  - "Demo başvurularını yeniden kur" çalıştı; 8 başvurunun gönderiminde sonuç mesajı ve Excel bağlantısı göründü.
  - Ret akışı: demo öğrenci itirazla gönderdi → komisyon gerekçe ve EK-1 seçerek reddetti → öğrenci gerekçeyi ve istenen evrakı gördü (itiraz formu yok) → düzeltmeye başladı, yalnızca EK-1 yüklenebildi → yeniden gönderdi → yapay zekâ denetimine gitti, ret işareti temizlendi. Öğrencinin bütün bildirimleri doğru.
- Cron (yerel veride tarihler bugüne çekilerek): 2 gün kalan → SGK_CHECK (bildirim başlangıç tarihini söylüyor); yurt dışı, başlangıç günü → IN_INTERNSHIP; SGK işaretli, başlangıç günü → SGK_CHECK ve IN_INTERNSHIP. İkinci çalıştırma hiçbir şeyi değiştirmedi; anahtarsız istek 401.
- E-posta: büro e-postası Excel ekiyle Mailpit'e ulaştı (gerçek SMTP yolu, sahte veri).
- Denenmeyenler: ücretli stajda ana form dışı evrak reddinden sonra doğrudan komisyona dönüş (demoda ücretli staj yok; `resubmitRoute` birim testli); öğrencinin SGK formu tarayıcıda (aynı kural cronla denendi).

## Yayına alma (kullanıcıda)

1. Neon: `npm run db:deploy`, ardından `npm run db:seed` (doğrudan adresle; `Read-Host` sorunca adresi yapıştırın). Seed demo başvurularını kurar.
2. Vercel → Settings → Environment Variables (Production): `CRON_SECRET` (yeni üretilmiş değer). Merge'den sonra yayın `vercel.json`'daki cronu kendisi kaydeder; Vercel → Settings → Cron Jobs'ta görünür.
3. Gerçek birim için komisyon `/komisyon/ayarlar`'dan büro adresini girer. Yayında SMTP olmadığı için gerçek birimde e-posta yöntemi "gönderilemedi" verir; demo etkilenmez.

## Bilinen sınırlar ve kalanlar

- Stajın bitişinde LOGBOOK_PENDING geçişi, defter ve sicil fişi 12. adımda.
- GR-32 (onay 10 gün kala verilmemişse uyarı, iyi olur) yapılmadı.
- Demo başvurularının belgeleri sahte örneklerin kopyasıdır; belgedeki ad, formdaki sahte öğrencinin adıyla aynı değildir.
- Gönderilemeyen (FAILED) gönderim yeniden denenmez; komisyon Excel'i indirip elle iletebilir ya da yeniden gönderir.
