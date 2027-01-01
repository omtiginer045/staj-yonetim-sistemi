# Aşama 17a: Komisyonun soru-cevap sayfası

Dersin hocası, stajla ilgili soru-cevapların https://staj.civa.gen.tr/bilgi sayfasından alınabileceğini bildirdi
(01.01.2027). Sayfada 15 kural başlığı ve 8 sık sorulan soru var.

## Ne yapıldı

- **Kaynak metni:** `data/kaynaklar/komisyon_sayfasi.md`, 21 parça (13 konu, 8 soru). Metin kopyalanmadı; kısaltılıp "sen" diliyle yazıldı.
- **Chatbot (GR-61):** yeni kaynak türü `KOMISYON_SAYFASI` (migration `20270101180000_komisyon_sayfasi`). Cevabın altında "Komisyon sayfası" etiketi ve sayfanın bağlantısı görünür; adres ayarda (`kaynak.komisyon_sayfasi`).
- **Öncelik:** sistem kuralları ve Bilgi Merkezi, komisyonun cevabı, **komisyon sayfası**, el kitabı, yönerge (`CHAT_PROMPT_VERSION` 3).
- **Bilgi Merkezi (GR-09):** başlığı soru işaretiyle biten 8 parça "Sık sorulan sorular" bölümünde de görünür (`faqItems`).

## Bilerek alınmayanlar

| Konu | Komisyonun sayfası | Bu sistem | Karar |
|---|---|---|---|
| Başvuru süresi | En az 10 gün önce (formda 20 yazsa da) | En az 20 gün önce (madde 21) | 20 gün kaldı; denetim kuralları belgesi kazanır (kullanıcı kararı, 01.01.2027). Hocaya sorulacak |
| Yaz başvurusunun son günü | 2027 için 16 Temmuz, her yıl ayrıca belirlenir | 15 Temmuz (ayar) | Ayar değişmedi. Hocaya sorulacak; panelden değişir |
| 28 Ekim | Tam iş günü | Yarım gün | Alınmadı; yaz stajını etkilemiyor |
| Fiziksel defter | Yalnızca istenirse verilir | 17. adım: elden teslim edilir | Alınmadı. Hocaya sorulacak |
| O sayfadaki sistemin özellikleri | Rapor bildirme düğmesi, değişiklik talebi, formu sistemin doldurması, başvuruyu geri çekme | Yok | Alınmadı: chatbot olmayan düğmeleri tarif etmesin |

Teslim süresi için sayfa, yönerge ve Bilgi Merkezi aynı şeyi söylüyor: yaz stajında güz başladıktan sonra 30 gün. El kitabı (2 ay) ve yayındaki duyuru (30 Ekim 2026) farklı.

## Ölçüm sırasında düzeltilenler

- **Başvuru süresi:** "Komisyonun sayfasında 10 gün yazıyor, kaç gün önce başvurmalıyım?" sorusuna chatbot el kitabındaki 15 günü söyledi. Sistem kuralları parçası artık başvurunun en az 20 gün önce yapıldığını ve başka kaynaklardaki sürelerin bu sistemde geçerli olmadığını açıkça yazıyor.
- **Güz başlangıcı:** "2026 güz yarıyılı ne zaman başlıyor?" sorusu bazen cevapsız kaldı; tarih yalnızca 2025-26 yılının "sonraki güz" alanındaydı. Takvim parçası artık yılı açıkça yazıyor ve tarihi 2026-27 parçasına da koyuyor.
- **Değerlendirme betiği:** dakikada 15 istek sınırını aşıp hata alıyordu; sorular artık en az 4,3 saniye arayla soruluyor.

## Sonuç

- **Chatbot değerlendirmesi: 27/27** (Gemini, 5 yeni soruyla; rapor `degerlendirme/2027-01-01-gemini-gemini-3.5-flash-lite-sohbet.md`). Düzeltmelerden önceki tam tur 25/27 idi. Model cevapları turdan tura değişebilir.
- Web 300 test, denetim servisi 541 test, `tsc`, `eslint` ve `next build` temiz. Migration ve seed yerel veritabanında denendi; Bilgi Merkezi'nde 8 soru tarayıcıda görüldü.

## Yayına alma

1. Merge'den **önce** canlı veritabanında `npm run db:deploy` (yalnızca yeni kaynak türünü ekler).
2. Merge'den sonra Vercel ve Render'ın yayını bitsin (talimat Render'da).
3. Canlı veritabanında `npm run db:seed`: çıktıda `chatbot kaynağı: 43 parça` görünmeli.

## Kalanlar

- Hocaya sorulacaklar: 10 gün mü 20 gün mü, 2027 son başvuru günü, fiziksel defter.
- Sayfa değişirse metin kendiliğinden güncellenmez: `komisyon_sayfasi.md` düzenlenip seed çalıştırılır. Adresin panelde alanı yok.
