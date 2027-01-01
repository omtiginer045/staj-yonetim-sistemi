# Staj Yönetim Sistemi — Gereksinim Dokümanı

İleri İnternet Programlama dönem projesi · Balıkesir Üniversitesi Bilgisayar Mühendisliği

Dec 16, 2026 · @omer

## 1. Amaç ve kapsam

Sistem, Bilgisayar Mühendisliği bölümündeki stajın başvurudan danışmana aktarıma kadar tek bir web uygulaması üzerinden yürümesini sağlar. Yapay zekâ, yüklenen staj evraklarını ve defterleri kontrol ederek komisyonun iş yükünü azaltır.

**Çözülen sorunlar**

- Bölümde her yıl yaklaşık 200–300 staj başvurusu yapılıyor ve evrakların önemli kısmı hatalı geliyor. Her hata öğrenciyi firmaya geri gönderiyor.
- Yaklaşık 200 defter × 20 sayfa = 4.000 sayfanın komisyon tarafından ayrıntılı okunması mümkün değil.
- Sicil fişleri ve defterler kâğıt olarak birikiyor; geçmiş yıllardaki bir belgeyi bulmak zor.
- Bilgiler bölüm sayfası, yönerge, el kitabı ve süreç sayfası arasında dağınık ve bazı kurallar birbiriyle çelişiyor.
- Öğrenciler başvurularının durumunu bilmediği için sürekli aynı soruları soruyor.

**Kapsam içi**

- Staj Bilgi Merkezi (tüm bilgi, evrak ve 17 adımlık süreç tek sayfada)
- Staj başvurusu ve yapay zekâ ile evrak kontrolü
- Komisyon onayı ve staj bürosuna toplu gönderim
- Staj defteri yükleme, yapay zekâ özeti ve sicil fişi arşivi
- Danışmana aktarım
- Staj soru-cevap chatbot'u
- Bildirimler ve durum takibi

**Kapsam dışı (bu sürüm)**

- Firma yetkilisinin sisteme girip online onay vermesi (gelecek vizyonu)
- OBS ve e-Devlet ile otomatik entegrasyon (öğrenci bu adımları kendisi yapar, sistem hatırlatır)
- Not girişi (danışman OBS'den girmeye devam eder)

**Ölçek hedefi:** Önce bölüm (yaklaşık 400 öğrenci), sonra fakülte, üniversite ve ülke geneli. Bu yüzden ayarlar birim (bölüm) bazında tutulur.

## 2. Kullanıcılar ve roller

Sistemde üç kullanıcı rolü vardır; staj bürosu sisteme girmez, yalnızca e-posta alır.

| Rol | Kim | Yapabildikleri |
| --- | --- | --- |
| Öğrenci | Bölümdeki tüm öğrenciler | Bilgi Merkezi'ni okur, başvuru yapar, evrak ve defter yükler, durumunu izler, chatbot'a soru sorar |
| Staj komisyonu (admin) | Komisyon üyeleri (Hüseyin Güneş, Hüseyin Ezirmik) | Başvuruları ve defterleri inceler, onaylar veya reddeder, staj bürosuna toplu gönderir, sicil fişini yükler, chatbot cevaplarını denetler, içerik ve ayarları yönetir |
| Danışman | Öğrencinin akademik danışmanı | Kendi öğrencilerinin tamamlanmış stajlarını görür (ad, numara, tarih, firma) ve OBS'den not girer |
| Staj bürosu (sistem dışı) | Fakülte staj bürosu | Onaylı öğrencilerin listesini Excel eki olan e-postayla alır, sigorta işlemlerini yapar |

Giriş, üniversite e-posta adresiyle yapılır. Rol, kullanıcının hesabına admin tarafından atanır.

## 3. Süreç ve durum akışı

Her staj kaydı aşağıdaki durumlardan birindedir. Öğrencinin zaman çizelgesi, bildirimler ve Bilgi Merkezi'ndeki "şu an bu adımdasın" işareti bu durumlardan beslenir.

```
Taslak → Yapay zekâ kontrolü → Komisyon onayı → Staj bürosuna gönderildi
   ↑            │ hata var           │ red
   └──── Düzeltme bekleniyor ←───────┘

SGK kontrolü → Stajda → Defter ve video bekleniyor → Defter incelemede (YZ özet ve kontrol)
                                 ↑                         │ sayfa reddi
                                 └─────────────────────────┘
Defter incelemede → Sicil fişi bekleniyor → Staj onaylandı → Danışmana aktarıldı → Danışman notu bekleniyor
```

"Düzeltme bekleniyor", başvurunun öğrenciye geri döndüğü durumdur: yapay zekâ hata bulursa ya da komisyon reddederse öğrenci yalnızca hatalı evrakı yeniden yükler. Defterde reddedilen sayfalar da aynı şekilde öğrenciye döner. Yurt dışı stajda SGK kontrolü adımı atlanır.

## 4. Fonksiyonel gereksinimler

Gereksinimler modüllere göre numaralanmıştır. **Öncelik:** Z = zorunlu (MVP), İ = iyi olur (süre kalırsa).

### 4.1 Staj Bilgi Merkezi

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-01 | Stajla ilgili tüm bilgiler tek sayfada toplanmalı; öğrencinin bölüm veya fakülte sayfasına gitmesine gerek kalmamalı. | Z |
| GR-02 | 17 adımlık staj süreci, her adımda başlık, etiket, açıklama, öğrencinin yapacağı işlemler ve uyarılar olacak şekilde gösterilmeli. | Z |
| GR-03 | Adımlar veritabanında tutulmalı ve admin panelinden kod değiştirmeden düzenlenebilmeli. | Z |
| GR-04 | Giriş yapmış öğrenciye kendi başvurusunun hangi adımda olduğu sürecin üzerinde işaretlenmeli ("Şu an 9. adımdasın"). | Z |
| GR-05 | Evraklar bölümü staj türüne (yaz / dönem içi, ücretli / ücretsiz) göre filtrelenmeli; her evrak form kodu ve sürüm tarihiyle listelenmeli (EK-1, EK-1A, EK-2, EK-3, sicil fişi, defter kapağı ve sayfaları, zorunluluk belgesi). | Z |
| GR-06 | Staj Yönergesi ve El Kitabı sayfa içinde okunabilir olmalı. | Z |
| GR-07 | Yaz ve dönem içi başvuru dönemleri, teslim tarihleri ve duyurular admin tarafından güncellenebilmeli. | Z |
| GR-08 | Tarih hesaplayıcı: öğrenci başlangıç tarihini ve çalışma günlerini girer; sistem akademik takvim, resmî tatiller ve sınav haftalarına göre bitiş tarihini ve iş günü sayısını hesaplar. | Z |
| GR-09 | Sık sorulan sorular bölümü; chatbot'ta doğrulanmış cevaplardan beslenebilir. | İ |

### 4.2 Staj başvurusu

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-10 | Başvuru yalnızca açık başvuru dönemlerinde yapılabilmeli (yaz: 1 Haziran–15 Temmuz; dönem içi: her ayın 10'una kadar, 10'u dahil). Tarihler ayarlardan değiştirilebilmeli. | Z |
| GR-11 | Öğrenci staj türünü seçer: yaz / dönem içi, yurt içi / yurt dışı, ücretli / ücretsiz. İstenen evraklar ve sonraki adımlar bu seçime göre değişir. | Z |
| GR-12 | Öğrenci, firma, sorumlu mühendis, staj tarihleri ve çalışma günleri bilgileri web formuyla alınmalı. Bugün ayrıca doldurulan Excel dosyasını sistem bu verilerden kendisi üretmeli. | Z |
| GR-13 | Ücretsiz stajda EK-1 (veya EK-1A), ücretli stajda ek olarak EK-2 ve EK-3 yüklenmeli. Eksik evrakla başvuru gönderilemez. | Z |
| GR-14 | Yükleme öncesinde KVKK aydınlatma metni gösterilmeli ve açık rıza onayı alınmalı. | Z |
| GR-15 | Yüklenen evrak yapay zekâ ile kontrol edilmeli (Bölüm 5). Hata varsa başvuru kabul edilmez ve öğrenciye hatanın ne olduğu ve nerede olduğu gösterilir. | Z |
| GR-16 | Öğrenci yapay zekânın hatalı bulduğu bir maddeye itiraz edip gerekçe yazarak başvuruyu yine de gönderebilmeli. Bu başvuru komisyona "itirazlı" işaretiyle düşer. | Z |
| GR-17 | Öğrenci reddedilen başvuruda yalnızca hatalı evrakı yeniden yükleyebilmeli. | Z |
| GR-18 | Başvuru formundaki bilgilerle yüklenen evraktaki bilgiler (ad, numara, tarih, firma) karşılaştırılmalı. | İ |

### 4.3 Komisyon onayı ve staj bürosu

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-20 | Komisyon başvuruları durum, staj türü, tarih ve "itirazlı" işaretine göre filtrelenmiş bir listede görmeli. | Z |
| GR-21 | Her başvurunun yanında yapay zekânın kontrol sonucu madde madde görünmeli. | Z |
| GR-22 | Komisyon başvuruyu onaylayabilmeli veya gerekçe yazarak reddedebilmeli. | Z |
| GR-23 | Onaylanmış başvurular çoklu seçilebilmeli; tek tıkla tüm seçilenlerin bilgileri tek bir Excel dosyasında staj bürosuna e-postayla gönderilmeli. | Z |
| GR-24 | Staj bürosunun e-posta adresi ve gönderim yöntemi ayarlardan değiştirilebilmeli. | Z |
| GR-25 | Komisyon imzalı onay belgesini taratıp yükleyebilmeli; belge öğrencinin sayfasında indirilebilir olmalı. | Z |

### 4.4 Staj süresince

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-30 | Staj başlangıcından 3 gün önce öğrenciye e-Devlet 4A SGK işe giriş kontrolü hatırlatması gönderilmeli (yurt dışı stajda gönderilmez). | Z |
| GR-31 | Öğrenci SGK girişini ve OBS kaydını yaptığını işaretleyebilmeli. | Z |
| GR-32 | Komisyon onayı staj başlangıcına 10 gün kala hâlâ verilmemişse hem öğrenci hem komisyon uyarılmalı. | İ |

### 4.5 Staj defteri, video ve sicil fişi

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-40 | Öğrenci staj defterini taranmış tek PDF olarak yüklemeli. | Z |
| GR-41 | Yapay zekâ defterin özetini çıkarmalı: yapılan işler, kullanılan teknolojiler, gün gün kısa özet. | Z |
| GR-42 | Yapay zekâ defteri kontrol etmeli: iş günü sayısı kadar sayfa var mı, her sayfada imza ve kaşe var mı, son sayfada video linki ve karekod var mı, birbirinin kopyası olan sayfalar var mı. | Z |
| GR-43 | Komisyon belirli sayfaları reddedip öğrenciden yeniden yüklemesini isteyebilmeli ("bu sayfaları kabul etmiyorum"). | Z |
| GR-44 | Öğrenci staj videosunun linkini ayrı bir alana girmeli. | Z |
| GR-45 | Komisyon elden aldığı sicil fişini taratıp öğrencinin kaydına yükleyebilmeli. | Z |
| GR-46 | Tüm defter ve sicil fişleri yıl, öğrenci adı, numara ve firmaya göre aranabilir bir arşivde saklanmalı. | Z |
| GR-47 | Defter ve sicil fişi teslimi için son tarih sayacı gösterilmeli. | İ |

### 4.6 Onay ve danışmana aktarım

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-50 | Komisyon defter, video ve sicil fişi tamamlanan stajı onaylayıp "Aktar" diyebilmeli. Birden fazla staj seçilerek toplu aktarılabilmeli. | Z |
| GR-51 | Aktarılan staj danışman panelinde ad, numara, başlangıç–bitiş tarihi ve firma bilgisiyle görünmeli. Bu, bugünkü ortak online Excel dosyasının yerini alır. | Z |
| GR-52 | Aktarımdan sonra öğrencinin durumu "Staj komisyonu tamamladı, danışmanınızın not girişi bekleniyor" olmalı; komisyonun işi burada biter. | Z |
| GR-53 | Danışman listesi Excel olarak dışa aktarılabilmeli. | İ |

### 4.7 Staj soru-cevap chatbot'u

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-60 | Chatbot her sayfada sağ altta açılabilir olmalı. | Z |
| GR-61 | Yalnızca staj yönergesi, el kitabı, staj komisyonunun soru-cevap sayfası, Bilgi Merkezi içeriği, akademik takvim ve resmî tatillerden cevap üretmeli. | Z |
| GR-62 | Tarih sorularında tarihi uydurmamalı, akademik takvimden hesaplamalı; takvimde olmayan bir tarihi bilmediğini söylemeli. | Z |
| GR-63 | Staj dışı soruları (örneğin e-posta sorunları) "konu dışı" diyerek reddetmeli. | Z |
| GR-64 | Cevaplayamadığı soruyu komisyona bildirim olarak düşürmeli; komisyon cevapladığında öğrenciye "sorunuz cevaplandı" bildirimi gitmeli. | Z |
| GR-65 | Komisyon yapay zekânın verdiği cevapları sonradan inceleyip doğru olarak işaretleyebilmeli veya düzeltebilmeli; öğrenciye buna göre bildirim gitmeli. | Z |
| GR-66 | Doğrulanmış ve düzeltilmiş soru-cevaplar bilgi tabanına eklenmeli ve sonraki cevaplarda kullanılmalı. | Z |
| GR-67 | Chatbot giriş yapmış öğrencinin kendi başvuru durumunu da söyleyebilmeli ("Başvurun komisyon onayı bekliyor"). | İ |

### 4.8 Bildirimler ve durum takibi

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-70 | Her durum değişikliğinde öğrenciye site içi bildirim ve e-posta gitmeli. | Z |
| GR-71 | Öğrenci sayfasında başvurunun geçtiği tüm aşamalar tarihleriyle bir zaman çizelgesi olarak görünmeli. | Z |
| GR-72 | Telegram ile bildirim; öğrenci hangi kanalları istediğini seçebilmeli. | İ |
| GR-73 | Mobilde uygulama gibi kullanılabilmesi için PWA desteği. | İ |

### 4.9 Ayarlar ve yönetim

| No | Gereksinim | Öncelik |
| --- | --- | --- |
| GR-80 | Admin; staj bürosu e-postasını, başvuru dönemlerini, teslim tarihlerini, akademik takvimi, resmî tatilleri ve sınav haftalarını düzenleyebilmeli. | Z |
| GR-81 | Admin evrak şablonlarını yükleyip sürümlendirebilmeli; eski sürüm pasife alınınca o sürümle gelen başvuru yapay zekâ tarafından reddedilmeli. | Z |
| GR-82 | Yapay zekânın kontrol maddeleri listesi admin panelinden açılıp kapatılabilmeli ve düzenlenebilmeli. | Z |
| GR-83 | İstatistik paneli: başvuru sayısı, hata oranı, en sık hata türleri, firma dağılımı. | İ |

## 5. Yapay zekâ belge kontrol listesi

Bu bölüm staj komisyonunun resmî denetim kurallarıyla değiştirilmiştir. Güncel kurallar için `docs/denetim_kurallari.md` dosyasına bakın.

## 6. Fonksiyonel olmayan gereksinimler

| No | Konu | Gereksinim |
| --- | --- | --- |
| FO-01 | KVKK | Kişisel veri yüklenmeden önce açık rıza alınmalı ve rıza kaydı (tarih, metin sürümü) saklanmalı. |
| FO-02 | KVKK | Kişisel verilerin saklama süresi belirlenmeli; süre dolan kayıtlar anonimleştirilmeli veya silinmeli. |
| FO-03 | Güvenlik | Yüklenen dosyalar şifreli saklanmalı ve yalnızca yetkili rollere açılmalı; öğrenci yalnızca kendi dosyalarını görebilmeli. |
| FO-04 | Güvenlik | Kimin hangi belgeyi görüntüledüğü ve hangi kararı verdiği loglanmalı. |
| FO-05 | Güvenlik | API anahtarları ve gizli bilgiler kodda değil ortam değişkenlerinde tutulmalı. |
| FO-06 | Model bağımsızlığı | Yapay zekâ servisi soyut bir katman arkasında olmalı. Ders projesinde bulut API (Claude, Gemini vb.) kullanılır; gerçek kurulumda ayarlar değiştirilerek on-prem yerel model, Türkiye'deki bir GPU servisi veya OCR tabanlı çözüme geçilebilmeli. |
| FO-07 | Performans | Bir başvuru evrakının kontrolü 60 saniyeyi geçmemeli; 20 sayfalık bir defterin özeti arka planda hazırlanabilir. |
| FO-08 | Kullanılabilirlik | Arayüz mobil uyumlu olmalı; öğrenci başvurusunu telefondan tamamlayabilmeli. |
| FO-09 | Ölçeklenebilirlik | Ayarlar, kontrol maddeleri ve içerik birim (bölüm) bazında tutulmalı; yeni bir bölüm kod değişmeden eklenebilmeli. |
| FO-10 | İzlenebilirlik | Yapay zekânın her kararı (madde, sonuç, gerekçe, model adı) kaydedilmeli; komisyon bir kararın neden verildiğini görebilmeli. |

## 7. Veri gereksinimleri

Sistem aşağıdaki temel varlıkları tutar. Alan listeleri ilk tasarımdır; veritabanı şeması bunlardan türetilecektir.

| Varlık | Başlıca alanlar |
| --- | --- |
| Kullanıcı | ad, e-posta, rol (öğrenci / komisyon / danışman), birim, öğrenci numarası, danışmanı |
| Staj | öğrenci, tür (yaz / dönem içi), yurt içi / dışı, ücretli mi, firma, sorumlu mühendis, başlangıç, bitiş, çalışma günleri, iş günü sayısı, durum, video linki |
| Firma | ad, adres, telefon, sorumlu mühendis bilgisi, daha önce staj yapılan yıllar |
| Belge | staj, tür (EK-1, EK-2, defter, sicil fişi, onay belgesi…), dosya, form sürümü, yükleme tarihi, durum |
| Kontrol sonucu | belge, madde kodu (K-01…), sonuç, gerekçe, model adı, tarih, komisyon kararı |
| Durum geçmişi | staj, eski durum, yeni durum, değiştiren, tarih, not |
| Gönderim | staj bürosuna gönderilen staj listesi, Excel dosyası, alıcı, tarih |
| Süreç adımı | adım no, başlık, etiket, açıklama, işlemler listesi, uyarılar, görsel |
| Evrak şablonu | ad, form kodu, sürüm, dosya, geçerli mi, hangi staj türleri için |
| Soru-cevap | soru, cevap, kaynak (yapay zekâ / komisyon), doğrulanmış mı, soran öğrenci |
| Takvim | dönem başlangıç–bitiş, sınav haftaları, resmî tatiller, başvuru dönemleri, teslim tarihleri |
| Rıza kaydı | kullanıcı, metin sürümü, onay tarihi |
| Bildirim | kullanıcı, kanal, mesaj, okundu mu, tarih |

## 8. Kısıtlar, varsayımlar ve açık sorular

**Kısıtlar**

- Geliştirme süresi yaklaşık 2 haftadır.
- Gerçek öğrenci verisi kullanılmayacak; testler sahte evraklarla yapılacak.
- Ders projesinde bulut yapay zekâ API'si kullanılabilir. Gerçek kurulumda KVKK nedeniyle kişisel veri yurt dışındaki bir servise gönderilemez.
- Bütçe kesin değil; derste örnek olarak 100.000 TL konuşuldu. Gerçek kurulum maliyeti (on-prem GPU, Türkiye'de GPU servisi veya bulut API) ayrıca hesaplanmalı.

**Varsayımlar**

- Sicil fişi mühürlü zarfla elden teslim edilmeye devam eder; sistem yalnızca taranmış kopyasını arşivler.
- Firmalar evrakları ıslak imza ve kaşeyle doldurmaya devam eder; öğrenci bunları taratıp yükler.
- SGK girişi ve OBS kaydı sistem dışında yapılır; öğrencinin beyanı esas alınır.

**Kaynaklardaki tutarsızlıklar**

Staj defteri ve sicil fişinin teslim süresi dört kaynakta farklı yazıyor. Bu, bilgilerin tek bir kaynaktan yönetilmesi gerektiğini gösteren en somut örnektir.

| Kaynak | Teslim süresi |
| --- | --- |
| [Bölüm staj sayfası](https://ceng.balikesir.edu.tr/staj) | 30 Ekim 2026 (kesin tarih) |
| [Staj süreci sayfası](https://civa.gen.tr/ceng_staj/staj_sureci.html) | Yaz stajı: okul başladıktan sonra 1 ay; dönem içi: staj bitiminden sonra 1 ay |
| [Staj El Kitabı](https://baunwebapi.balikesir.edu.tr/uploads/1777569601865.pdf) | Staj bitiminden sonra en geç 2 ay |
| [Staj Yönergesi](https://baunwebapi.balikesir.edu.tr/uploads/1737451478850.pdf) | Stajı izleyen yarıyılın ilk 30 günü |

Ayrıca el kitabı mühürün zorunlu olmadığını söylerken bölüm sayfası mühürlü zarf istiyor; el kitabı defterin bilgisayarla, bölüm sayfası elle yazılmasını istiyor.

**Hocaya sorulacaklar**

- [x] Başvuru evrakı kontrol listesi: komisyon 25 maddelik denetim kurallarını paylaştı (`docs/denetim_kurallari.md`).
- [ ] Geçerli teslim süresi hangisi?
- [ ] Defter elle mi yazılmalı, bilgisayarla mı?
- [ ] Başvuru staj başlangıcından en az 20 gün önce mi (denetim kuralları madde 21), 10 gün önce mi ([komisyonun sayfası](https://staj.civa.gen.tr/bilgi))? Sistem 20 günü uygular.
- [ ] 2027 yaz başvurusunun son günü 15 Temmuz mu, 16 Temmuz mu (komisyonun sayfası)?
- [ ] Fiziksel defter elden teslim edilecek mi, yoksa yalnızca istenirse mi (komisyonun sayfası)?
- [ ] Proje bireysel mi, ekip mi? Teslim tarihi ve teslim şekli (demo, rapor, GitHub, sunum) nedir?
- [ ] Teknoloji seçimi serbest mi?
- [ ] Firma online onayı kapsamda mı, yoksa yalnızca gelecek vizyonu olarak mı anlatılacak?
- [ ] Danışmana aktarımda hangi bilgiler yeterli (bugünkü online Excel'deki sütunlar)?
- [ ] Staj bürosuna giden Excel'de hangi sütunlar olmalı? SGK 4A işe giriş için TC kimlik numarası gerekiyor mu? Sistem şimdilik TC toplamıyor (KVKK, veri en aza indirme); sütunlar `docs/raporlar/11-komisyon-paneli.md`'de.

## 9. Kabul kriterleri

Proje aşağıdaki koşullar sağlandığında tamamlanmış sayılır. MVP, Bölüm 4'te "Z" ile işaretlenen gereksinimlerin tümüdür.

1. Bir öğrenci başvurudan danışmana aktarıma kadar tüm akışı uygulama içinden, başka bir sayfaya gitmeden tamamlayabilir.
2. Yapay zekâ, 10 sahte başvuru evrakından oluşan test setinde bilinçli olarak konulan hataların en az %80'ini yakalar ve hatasız evrakların hiçbirini reddetmez. Sonuçlar bir tabloda raporlanır.
3. Test setinde en az 2 dijital yapıştırılmış kaşe, 1 eski form sürümü, 1 eksik iş günü, 1 eksik imza ve 1 bozuk sayfa düzeni örneği bulunur.
4. Komisyon en az 10 onaylı başvuruyu seçip tek tıkla staj bürosu adresine tek bir Excel ekiyle gönderebilir.
5. Yapay zekâ, 20 sayfalık bir sahte defterin özetini çıkarır ve imzası eksik sayfaları sayfa numarasıyla gösterir.
6. Chatbot staj dışı soruları reddeder, akademik takvimde olmayan bir tarihi uydurmaz ve cevaplayamadığı soruyu komisyona iletir.
7. Her durum değişikliğinde öğrenciye site içi bildirim ve e-posta ulaşır; öğrenci zaman çizelgesinde tüm geçmişi görür.
8. Yapay zekâ sağlayıcısı yalnızca ayar değiştirilerek başka bir modele geçirilebilir; sunumda bu gösterilir.

## Kaynaklar

- İleri İnternet Programlama dersinde hocanın anlattığı proje tanımı (NotebookLM ile metne dönüştürülmüş ses kaydı)
- [Bilgisayar Mühendisliği staj sayfası](https://ceng.balikesir.edu.tr/staj)
- [Staj başvuru süreci, 17 adım](https://civa.gen.tr/ceng_staj/staj_sureci.html)
- [Mühendislik-Mimarlık Fakültesi Staj Yönergesi](https://baunwebapi.balikesir.edu.tr/uploads/1737451478850.pdf)
- [Staj El Kitabı](https://baunwebapi.balikesir.edu.tr/uploads/1777569601865.pdf)
