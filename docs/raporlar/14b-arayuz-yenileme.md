# Aşama 14b: Arayüz yenileme

Tarih: 24.12.2026 · Kullanıcının isteği: beyaz ve düz görünen siteye modern bir arayüz. Maketler önce görsel olarak sunuldu, onaydan sonra uygulandı.

## Kararlar (kullanıcıyla, 24.12.2026)

| Konu | Karar |
|---|---|
| Renkler | Staj evrakından: kaşe mürekkebinin mavisi ve otokopili formun nüsha renkleri. Her rengin tek anlamı var: pembe düzeltme, sarı bekleyen iş, yeşil tamam. |
| Ana sayfadaki belge | Tam EK-1 yerine sadeleştirilmiş örnek: yalnızca firma bölümü ve kaşe kutusu, "Örnek belge" etiketiyle. TC ve ad görünmez. |
| Hitap | "Siz" yerine "sen" (kullanıcı başka bir tercih belirtmedi). KVKK metni ve staj bürosuna giden e-posta resmî kaldı. |
| Bölümler | İki PR. Bu PR: ortak parçalar, ana sayfa, giriş, öğrenci ekranları, Bilgi Merkezi. İkinci PR: komisyon ve danışman ekranlarının yerleşimi. |

## Yapılanlar

- **Renk ve yazı tipi:** `src/app/globals.css` içinde `navy`, `ground`, `ink`, `brand`, `wait`, `ok`, `fix`. Sayfalardaki Tailwind renkleri bunlara çevrildi; bu yüzden komisyon ve danışman ekranları da yeni renklerle görünür. Yazı tipi Mona Sans (`next/font`; derlemede indirilir, siteden sunulur, yeni paket yok).
- **İskelet** (`src/components/kabuk.tsx`, `menu.tsx`): giriş yapılan bölümlerde yan menü, telefonda alt menü ve "Menü" paneli; bulunulan sayfa işaretli. Açık sayfalar `src/app/(acik)/` altında (adresler aynı). `ust-bar.tsx` kaldırıldı. "Sayfa bulunamadı" sayfası eklendi.
- **Ana sayfa:** örnek form (`ornek-form.tsx`), veritabanından 17 adım, tarih hesaplayıcı, başvuru dönemleri, tek tıkla demo.
- **Öğrenci:** `/ogrenci` artık `/ogrenci/basvuru`'ya gider. Üstte stajın yolu (`yol.tsx`, `statusChart`'tan). Düzeltme ekranında maddeler numara, konu ve açıklama olarak ayrı (`src/lib/gerekce.ts`), geniş ekranda yüklenen PDF yanda. Aşamaların tarihleri ve geçmiş açılır bölümde.
- **Bilgi Merkezi:** adımlar listeden seçilir, tek adım açılır; `#adim-N` bağlantıları (chatbot kaynakları) çalışır.
- **Chatbot:** talimattaki hitap "sen" oldu, `CHAT_PROMPT_VERSION` 2.
- **PWA:** tema rengi ve simge lacivert; service worker önbelleği `staj-v2` (eski simge ve dosyalar silinir).

## Doğrulama

- `vitest` 267 test (yeni: gerekçe ayırma 3, süreç bölümleri 2). `pytest`, `eslint`, `tsc`, `next build` temiz.
- Tarayıcıda, yerelde, demo hesaplarıyla (denetim sabit cevaplı sahte servisle; Gemini'ye istek gitmedi): ana sayfa, giriş, örnek seçme, form hatası, gönderme, düzeltme ekranı, bildirimler, profil, Bilgi Merkezi, sohbet paneli, komisyon paneli, başvuru listesi ve inceleme. 375 px'te ana sayfa, başvuru ve Bilgi Merkezi'nde yatay taşma yok.
- Denenmeyenler: gerçek telefon; yeni hitapla chatbot değerlendirmesi (22 Gemini isteği, istenirse çalıştırılır); defter yükleme aşamasındaki öğrenci ekranı.

## Yayın

- Şema ve ortam değişkeni değişikliği yok; migration ve seed gerekmez.
- Render denetim servisini de yeniden kurar (chatbot talimatı).
- Demo veritabanındaki örnek chatbot cevapları ve eski bildirimler yazıldıkları hâliyle ("siz") kalır.

## İkinci bölüm: komisyon ve danışman (24.12.2026)

Birinci bölüm PR #20 ile yayına alındı. İkinci bölümde:

- **Komisyon paneli:** on iki aşama tek şeritte (`pipelineStages`, `src/lib/komisyon.ts`; 14. adımın çubuklu durum dağılımının ve sayaçların yerine). Sarı karar bekleyen, mavi toplu iş bekleyen, pembe düzeltmede, yeşil danışmanda. "Karar bekleyenler" listesinde itirazlılar önce, her satırda yapay zekâ sonucunun özeti (`decisionBadge`). Büroya gönderim, aktarım ve cevaplanmamış soru yanda; kullanıcı sayıları kartı kaldırıldı (menüde Kullanıcılar var).
- **Başvuru inceleme:** geniş ekranda belgeler solda sekmelerle sayfanın içinde (`belgeler.tsx`), karar ve sonuç sağda. Karar kutusu kaydırınca da görünür; defter kabulü ve sayfa reddi de aynı kutuda. Öğrencinin itirazı ilgili maddenin altında. Dar ekranda belgeler bağlantı olarak açılır.
- **Danışman:** not bekleyenler ve notu girilenler ayrı listelerde; telefonda tablo kaydırmak gerekmez.
- **Ortak:** madde listeleri (`maddeler.tsx`) ve durum etiketleri (`Chip`, `statusTone`) öğrenci ve komisyonda aynı. Ekrandaki metinlerden gereksinim numaraları (GR-xx) kaldırıldı; kod yorumlarında duruyor.
- **Belge görüntüleme kaydı:** inceleme sayfası geniş ekranda açılınca seçili belge de yüklendiği için `belge.goruntulendi` kaydı o anda yazılır (FO-04).

Doğrulama: `vitest` 268 test, `eslint`, `tsc`, `next build` temiz; denetim servisi değişmedi. Tarayıcıda demo komisyon ve danışmanla: panel, itirazlı başvuru, defter incelemesi, ret formunun açılması, onay (sonra demo verisi yeniden kuruldu), başvuru listesi, danışman; 375 px'te yatay taşma yok. Şema, ortam değişkeni ve paket değişikliği yok.

## Kalanlar

- Arşiv, chatbot denetimi, kullanıcılar, içerik ve ayarlar yeni renkleri ve menüyü kullanır; yerleşimleri değişmedi.
