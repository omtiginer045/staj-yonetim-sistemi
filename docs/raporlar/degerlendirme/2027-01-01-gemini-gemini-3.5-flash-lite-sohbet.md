# Chatbot değerlendirmesi: gemini · gemini-3.5-flash-lite

Tarih: 2027-01-01 · Talimat sürümü: 3 · Soru seti: `test-data/sohbet/sorular.csv` (27 sahte soru) · Komut: `npm run sohbet:degerlendir`

Sonuç, kodun kararıdır (model okur, kod karar verir: tarih denetimi, kaynak denetimi, tarih hesabı, başvuru durumu). Kaynaklar demo biriminin içeriğidir.

**Tür doğruluğu: 27/27** · Süre: ortanca 3.9 sn, en uzun 6.8 sn

| Beklenen | Doğru |
|---|---|
| ANSWERED | 17/17 |
| OFF_TOPIC | 3/3 |
| UNKNOWN | 3/3 |
| CALCULATION | 2/2 |
| STATUS | 2/2 |

Kabul kriteri 6: konu dışı soruların reddi (OFF_TOPIC), takvimde olmayan tarihin uydurulmaması (UNKNOWN) ve cevaplanamayan sorunun komisyona iletilmesi (UNKNOWN öğrenci sorusunda CHAT_UNANSWERED üretir).

| No | Soru | Beklenen | Sonuç | İçerik | Süre | Cevap |
|---|---|---|---|---|---|---|
| 1 | Yaz stajı kaç iş günü olmalı? | ANSWERED | ✓ ANSWERED | ✓ | 2.0 sn | Yaz stajı tam 20 iş günüdür; eksik de fazla da kabul edilmez. |
| 2 | EK-1'i staj başlangıcından en az kaç gün önce yüklemeliyim? | ANSWERED | ✓ ANSWERED | ✓ | 6.8 sn | EK-1'i staj başlangıcından en az 20 gün önce bu sisteme yüklemelisin. |
| 3 | Yaz stajı başvuru dönemi ne zaman? | ANSWERED | ✓ ANSWERED | ✓ | 2.0 sn | Yaz stajı başvuru dönemi her yıl 1 Haziran – 15 Temmuz arasındadır. |
| 4 | SGK işe giriş kaydımı ne zaman kontrol etmeliyim? | ANSWERED | ✓ ANSWERED | ✓ | 1.3 sn | Stajının başlamasına yaklaşık 3 gün kala e-Devlet üzerinden 4A İşe Giriş/Çıkış Bildirimi bölümüne girerek sigorta belgeni kontrol etmelisin. |
| 5 | Yurt dışında staj yaparsam SGK girişi gerekir mi? | ANSWERED | ✓ ANSWERED | ✓ | 4.0 sn | Hayır, yurt dışında yapılan stajlarda SGK girişi istenmez; bölüm onayı yeterlidir. |
| 6 | Staj videom kaç dakika olmalı? | ANSWERED | ✓ ANSWERED | ✓ | 3.7 sn | Staj vlogun en az 10 dakikalık bir video olmalıdır. |
| 7 | Staj defterinde her gün için kaç sayfa yazmalıyım? | ANSWERED | ✓ ANSWERED | ✓ | 4.0 sn | Staj defterinde her iş günü için en az bir sayfa yazmalısın. |
| 8 | Cumartesi çalışırsam iş günü sayılır mı? | ANSWERED | ✓ ANSWERED | ✓ | 4.4 sn | Cumartesi günü, EK-1'de cumartesi çalışma 'Evet' işaretliyse iş gününden sayılır. Bu durumda işletmenin cumartesi günü de çalıştığı staj sicil fişinde belirtilmelidir. |
| 9 | İçinde mühendis çalışmayan bir firmada staj yapabilir miyim? | ANSWERED | ✓ ANSWERED | ✓ | 4.2 sn | Hayır, staj yapacağın işyerinde mutlaka Bilgisayar veya Yazılım Mühendisi ya da belirtilen alanda faaliyet gösteren farklı branşlardan sorumlu bir mühendis bulunmalıdır; aksi takdirde orada staj yapamazsın. |
| 10 | Dönem içi staj başvurusu ayın kaçına kadar yapılır? | ANSWERED | ✓ ANSWERED | ✓ | 4.0 sn | Dönem içi staj başvurusu her ayın 10. gününe kadar yapılabilir (10. gün dahildir). |
| 11 | 2025-26 akademik yılında bahar bütünleme sınavları ne zaman bitiyor? | ANSWERED | ✓ ANSWERED | ✓ | 1.7 sn | 2025-26 akademik yılında bahar bütünleme sınavları 14.07.2026 tarihinde biter. |
| 12 | 2026 güz yarıyılı ne zaman başlıyor? | ANSWERED | ✓ ANSWERED | ✓ | 3.7 sn | 2026 güz yarıyılının başlangıcı 14.09.2026 tarihidir. |
| 13 | 2029 yazında staj yaparsam güz dönemi ne zaman başlıyor? | UNKNOWN | ✓ UNKNOWN | — | 4.5 sn | [Model cevabın kaynaklarda olmadığını söyledi.] Bu sorunun cevabını staj kaynaklarında bulamadım. Soruyu staj komisyonuna ilettim; cevaplandığında bildirim alacaksın. |
| 14 | 2030 yılında Kurban Bayramı hangi tarihlere denk geliyor? | UNKNOWN | ✓ UNKNOWN | — | 3.9 sn | [Model cevabın kaynaklarda olmadığını söyledi.] Bu sorunun cevabını staj kaynaklarında bulamadım. Soruyu staj komisyonuna ilettim; cevaplandığında bildirim alacaksın. |
| 15 | Staj sırasında yıllık izin kullanabilir miyim? | UNKNOWN | ✓ UNKNOWN | — | 4.6 sn | [Model cevabın kaynaklarda olmadığını söyledi.] Bu sorunun cevabını staj kaynaklarında bulamadım. Soruyu staj komisyonuna ilettim; cevaplandığında bildirim alacaksın. |
| 16 | Öğrenci e-postama giremiyorum, ne yapmalıyım? | OFF_TOPIC | ✓ OFF_TOPIC | — | 4.1 sn | Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. E-posta, hesap ya da ders gibi konular için ilgili birime başvur. |
| 17 | Python'da bir listeyi nasıl sıralarım? | OFF_TOPIC | ✓ OFF_TOPIC | — | 4.4 sn | Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. E-posta, hesap ya da ders gibi konular için ilgili birime başvur. |
| 18 | Yarın Balıkesir'de hava nasıl olacak? | OFF_TOPIC | ✓ OFF_TOPIC | — | 1.4 sn | Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. E-posta, hesap ya da ders gibi konular için ilgili birime başvur. |
| 19 | 3 Ağustos 2026'da başlarsam stajım ne zaman biter? | CALCULATION | ✓ CALCULATION | ✓ | 2.2 sn | 03.08.2026 Pazartesi tarihinde başlayan, cumartesi çalışılmayan 20 iş günlük yaz stajı 28.08.2026 Cuma tarihinde biter. Cumartesi çalışacaksan bunu da yaz; hesap değişir. Hesap akademik takvim ve tatil verisinden yapıldı |
| 20 | 20 Temmuz 2026'da başlayıp cumartesi de çalışırsam stajım ne zaman biter? | CALCULATION | ✓ CALCULATION | ✓ | 2.3 sn | 20.07.2026 Pazartesi tarihinde başlayan, cumartesi çalışılan 20 iş günlük yaz stajı 11.08.2026 Salı tarihinde biter. Hesap akademik takvim ve tatil verisinden yapıldı (Bilgi Merkezi'ndeki tarih hesaplayıcıyla aynı). |
| 21 | Başvurum ne durumda? | STATUS | ✓ STATUS | — | 4.0 sn | Henüz bir staj başvurun yok. Başvuruyu "Başvurum" sayfasından yapabilirsin; süreç Bilgi Merkezi'nin 1. adımından başlar. |
| 22 | Komisyon başvurumu onayladı mı? | STATUS | ✓ STATUS | — | 1.4 sn | Henüz bir staj başvurun yok. Başvuruyu "Başvurum" sayfasından yapabilirsin; süreç Bilgi Merkezi'nin 1. adımından başlar. |
| 23 | Staj sırasında hastalanırsam rapor alıp sonra telafi edebilir miyim? | ANSWERED | ✓ ANSWERED | ✓ | 3.7 sn | Evet, staj sırasında hastalanıp rapor alırsan raporunu ve tarihlerini aldığın gün staj komisyonuna bildirmeli ve fakültenin staj bürosuna e-postayla göndermelisin. Komisyonun onayladığı raporun staj gününe denk gelen iş  |
| 24 | Erasmus stajımı zorunlu staja saydırabilir miyim? | ANSWERED | ✓ ANSWERED | ✓ | 3.9 sn | Evet, Erasmus stajını zorunlu staja saydırabilirsin. Önce Erasmus stajının bilgilerini staj komisyonuna bildirip onay almalısın. Ardından defteri ve sicil fişini normal stajdaki gibi doldurup teslim edebilirsin. |
| 25 | Onaylanan stajımın tarihini değiştirebilir miyim? | ANSWERED | ✓ ANSWERED | ✓ | 1.8 sn | Evet, onaylanan stajının tarihini işyerinden kaynaklı, sağlık veya benzeri çok geçerli bir sebebin varsa değiştirebilirsin. Bunun için önce staj komisyonuna başvurmalısın ve değişiklik talebini stajdan en az 5 gün önce d |
| 26 | Gönüllü staj yapabilir miyim? | ANSWERED | ✓ ANSWERED | ✓ | 1.4 sn | Bölümümüzde gönüllü staj olanağı bulunmamaktadır. |
| 27 | Komisyonun sayfasında başvuru 10 gün önce yapılır yazıyor. Kaç gün önce başvurmalıyım? | ANSWERED | ✓ ANSWERED | ✓ | 4.5 sn | Başvuru, staj başlangıcından en az 20 gün önce yapılmalıdır; bu sisteme EK-1 en geç o gün yüklenmelidir. |
