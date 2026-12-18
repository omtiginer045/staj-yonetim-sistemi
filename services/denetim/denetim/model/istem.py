"""Alan çıkarımı talimatı. Metin değişirse PROMPT_VERSION artırılır (önbellek anahtarına girer)."""

PROMPT_VERSION = "1"

EXTRACTION_PROMPT = """\
Ekteki görüntüler, Balıkesir Üniversitesi "ZORUNLU STAJ KABUL FORMU" (EK-1) belgesinin sayfalarıdır.
Görevin yalnızca okumaktır: formdaki hücrelerin içeriğini şemadaki alanlara yaz.

Kurallar:
1. Her değeri formda yazıldığı gibi, karakteri karakterine aktar. Düzeltme, tamamlama, biçimlendirme,
   büyük/küçük harf değiştirme, tarih ya da telefon biçimini çevirme YAPMA. Yazım hatası varsa olduğu gibi bırak.
2. Hücre boşsa null yaz. Hücrede yalnızca "-", "—" ya da "yok" yazıyorsa onu aynen yaz.
3. Değerin doğru olup olmadığına karar verme; eksik ya da hatalı görünse de yalnızca oku.
4. Firma adı, faaliyet alanı, yetkilinin adı soyadı ve görev unvanı hücrelerine yazı yerine kaşe basılmış olabilir;
   o zaman kaşedeki ilgili yazıyı o hücrenin değeri olarak oku. Telefon ve e-posta hücreleri boşsa null bırak:
   kaşedeki telefon ve e-postayı yalnızca kaşe alanlarına yaz.
5. Kaşeleri iki ayrı yerde değerlendir: staj yapılan yerin tablosuna (firma bölümüne) basılmış kaşe ve
   "İmza / Kaşe" kutusundaki kaşe. Her biri için kaşe var mı ve üzerinde ne yazıyor, onu yaz. İmzayı kaşe sayma.
6. Form birden fazla sayfaya taşmış olabilir; alanları hangi sayfada olursa olsun bul.
7. "BÖLÜM STAJ KOMİSYON YETKİLİSİ ONAYI" kutusunu okuma.
"""
