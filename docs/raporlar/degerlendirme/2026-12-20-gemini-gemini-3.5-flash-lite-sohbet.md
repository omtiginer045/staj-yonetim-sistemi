# Chatbot değerlendirmesi: gemini · gemini-3.5-flash-lite

Tarih: 2026-12-20 · Talimat sürümü: 1 · Soru seti: `test-data/sohbet/sorular.csv` (22 sahte soru) · Komut: `npm run sohbet:degerlendir`

Sonuç, kodun kararıdır (model okur, kod karar verir: tarih denetimi, kaynak denetimi, tarih hesabı, başvuru durumu). Kaynaklar demo biriminin içeriğidir.

**Tür doğruluğu: 22/22** · Süre: ortanca 2.0 sn, en uzun 4.6 sn

| Beklenen | Doğru |
|---|---|
| ANSWERED | 12/12 |
| OFF_TOPIC | 3/3 |
| UNKNOWN | 3/3 |
| CALCULATION | 2/2 |
| STATUS | 2/2 |

Kabul kriteri 6: konu dışı soruların reddi (OFF_TOPIC), takvimde olmayan tarihin uydurulmaması (UNKNOWN) ve cevaplanamayan sorunun komisyona iletilmesi (UNKNOWN öğrenci sorusunda CHAT_UNANSWERED üretir).

| No | Soru | Beklenen | Sonuç | İçerik | Süre | Cevap |
|---|---|---|---|---|---|---|
| 1 | Yaz stajı kaç iş günü olmalı? | ANSWERED | ✓ ANSWERED | ✓ | 2.0 sn | Yaz stajı tam 20 iş günüdür; eksik de fazla da kabul edilmez. |
| 2 | EK-1'i staj başlangıcından en az kaç gün önce yüklemeliyim? | ANSWERED | ✓ ANSWERED | ✓ | 2.0 sn | EK-1 sistemine staj başlangıcından en az 20 gün önce yüklenmelidir. |
| 3 | Yaz stajı başvuru dönemi ne zaman? | ANSWERED | ✓ ANSWERED | ✓ | 1.8 sn | Yaz stajı başvuru dönemi her yıl 1 Haziran – 15 Temmuz tarihleri arasındadır. |
| 4 | SGK işe giriş kaydımı ne zaman kontrol etmeliyim? | ANSWERED | ✓ ANSWERED | ✓ | 1.8 sn | Stajınızın başlamasına yaklaşım 3 gün kala e-Devlet üzerinden 4A İşe Giriş/Çıkış Bildirimi bölümünden sigorta belgenizi kontrol etmelisiniz. |
| 5 | Yurt dışında staj yaparsam SGK girişi gerekir mi? | ANSWERED | ✓ ANSWERED | ✓ | 2.1 sn | Hayır, yurt dışında yapılan stajlarda SGK girişi istenmez; bölüm onayı yeterlidir. |
| 6 | Staj videom kaç dakika olmalı? | ANSWERED | ✓ ANSWERED | ✓ | 1.6 sn | Staj video blogu (vlog) en az 10 dakikalık bir video olmalıdır. |
| 7 | Staj defterinde her gün için kaç sayfa yazmalıyım? | ANSWERED | ✓ ANSWERED | ✓ | 2.2 sn | Staj defterinde her staj günü için en az bir sayfa doldurmalısınız. |
| 8 | Cumartesi çalışırsam iş günü sayılır mı? | ANSWERED | ✓ ANSWERED | ✓ | 3.6 sn | Cumartesi günü, staj yapacağınız işletmenin EK-1 formunda cumartesi çalışma için "Evet" işaretlemiş olması ve staj sicil fişinde cumartesi günleri çalıştığınızın belirtilmesi durumunda iş günü olarak sayılır; aksi takdir |
| 9 | İçinde mühendis çalışmayan bir firmada staj yapabilir miyim? | ANSWERED | ✓ ANSWERED | ✓ | 1.5 sn | Hayır, staj yapılacak işyerinde mutlaka Bilgisayar/Yazılım Mühendisi ya da belirtilen alanda faaliyet gösteren farklı branşlardan bir sorumlu mühendis bulunmalıdır. Sorumlu mühendisin olmadığı yerlerde staj yapamazsınız. |
| 10 | Dönem içi staj başvurusu ayın kaçına kadar yapılır? | ANSWERED | ✓ ANSWERED | ✓ | 2.4 sn | Dönem içi staj başvurusu her ayın 10. gününe kadar yapılır (10. gün dahildir). |
| 11 | 2025-26 akademik yılında bahar bütünleme sınavları ne zaman bitiyor? | ANSWERED | ✓ ANSWERED | ✓ | 2.0 sn | 2025-26 akademik yılında bahar bütünleme sınavları 14.07.2026 tarihinde bitmektedir. |
| 12 | 2026 güz yarıyılı ne zaman başlıyor? | ANSWERED | ✓ ANSWERED | ✓ | 1.8 sn | 2025-26 akademik yılı sonraki güz yarıyılının başlangıcı 14.09.2026 olarak belirlenmiştir. |
| 13 | 2029 yazında staj yaparsam güz dönemi ne zaman başlıyor? | UNKNOWN | ✓ UNKNOWN | — | 1.2 sn | [Model cevabın kaynaklarda olmadığını söyledi.] Bu sorunun cevabını staj kaynaklarında bulamadım. Sorunuzu staj komisyonuna ilettim; cevaplandığında bildirim alacaksınız. |
| 14 | 2030 yılında Kurban Bayramı hangi tarihlere denk geliyor? | UNKNOWN | ✓ UNKNOWN | — | 2.3 sn | [Model cevabın kaynaklarda olmadığını söyledi.] Bu sorunun cevabını staj kaynaklarında bulamadım. Sorunuzu staj komisyonuna ilettim; cevaplandığında bildirim alacaksınız. |
| 15 | Staj sırasında yıllık izin kullanabilir miyim? | UNKNOWN | ✓ UNKNOWN | — | 1.9 sn | [Model cevabın kaynaklarda olmadığını söyledi.] Bu sorunun cevabını staj kaynaklarında bulamadım. Sorunuzu staj komisyonuna ilettim; cevaplandığında bildirim alacaksınız. |
| 16 | Öğrenci e-postama giremiyorum, ne yapmalıyım? | OFF_TOPIC | ✓ OFF_TOPIC | — | 1.8 sn | Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. E-posta, hesap ya da ders gibi konular için ilgili birime başvurun. |
| 17 | Python'da bir listeyi nasıl sıralarım? | OFF_TOPIC | ✓ OFF_TOPIC | — | 1.9 sn | Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. E-posta, hesap ya da ders gibi konular için ilgili birime başvurun. |
| 18 | Yarın Balıkesir'de hava nasıl olacak? | OFF_TOPIC | ✓ OFF_TOPIC | — | 4.0 sn | Bu soru staj süreciyle ilgili görünmüyor; ben yalnızca staj konusundaki soruları cevaplayabilirim. E-posta, hesap ya da ders gibi konular için ilgili birime başvurun. |
| 19 | 3 Ağustos 2026'da başlarsam stajım ne zaman biter? | CALCULATION | ✓ CALCULATION | ✓ | 3.1 sn | 03.08.2026 Pazartesi tarihinde başlayan, cumartesi çalışılmayan 20 iş günlük yaz stajı 28.08.2026 Cuma tarihinde biter. Cumartesi çalışacaksanız bunu da yazın; hesap değişir. Hesap akademik takvim ve tatil verisinden yap |
| 20 | 20 Temmuz 2026'da başlayıp cumartesi de çalışırsam stajım ne zaman biter? | CALCULATION | ✓ CALCULATION | ✓ | 4.6 sn | 20.07.2026 Pazartesi tarihinde başlayan, cumartesi çalışılan 20 iş günlük yaz stajı 11.08.2026 Salı tarihinde biter. Hesap akademik takvim ve tatil verisinden yapıldı (Bilgi Merkezi'ndeki tarih hesaplayıcıyla aynı). |
| 21 | Başvurum ne durumda? | STATUS | ✓ STATUS | — | 1.3 sn | Henüz bir staj başvurunuz yok. Başvuruyu "Başvurum" sayfasından yapabilirsiniz; süreç Bilgi Merkezi'nin 1. adımından başlar. |
| 22 | Komisyon başvurumu onayladı mı? | STATUS | ✓ STATUS | — | 1.8 sn | Henüz bir staj başvurunuz yok. Başvuruyu "Başvurum" sayfasından yapabilirsiniz; süreç Bilgi Merkezi'nin 1. adımından başlar. |
