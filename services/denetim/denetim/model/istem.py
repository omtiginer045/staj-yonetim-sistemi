"""Model talimatları. Metin değişirse ilgili sürüm artırılır (önbellek anahtarına girer).

- EXTRACTION_PROMPT / PROMPT_VERSION: alan çıkarımı (extract_fields), kural maddeleri için.
- JUDGE_PROMPT / JUDGE_PROMPT_VERSION: model maddeleri (judge): 0, 9, 10, 25 ve kaşe/imzaların yeri. Madde 25'in
  sürüm satırları yürürlükteki form sürümlerinden kurulur (build_judge_prompt, GR-81); varsayılan iki sürümle metin sabittir.
- MARKS_PROMPT / MARKS_PROMPT_VERSION: kaşe ve imza kesitleri (judge_marks): ıslaklık ve yapıştırma.
Model talimatları docs/denetim_kurallari.md'deki madde tanımlarından ve ortak tanımlardan ("Islak",
"Resim olarak yapıştırılmamış") yazılır; belgeye özgü ipucu eklenmez.

Sürüm geçmişi (judge): 1 → kaşe/imza için var mı, ıslak mı, yapıştırılmış görünüyor mu ve yeri tek çağrıda
(rapor 06). 2 → kaşe/imza için yalnızca var mı ve yeri; ıslaklık ve yapıştırma kesitlerle ayrı çağrıda.
"""

from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion

PROMPT_VERSION = "1"
JUDGE_PROMPT_VERSION = "2"
MARKS_PROMPT_VERSION = "1"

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

_JUDGE_TEMPLATE = """\
Ekteki görüntüler, Balıkesir Üniversitesi staj kabul formu olarak yüklenmiş bir belgenin sayfalarıdır.
Bir staj komisyonu üyesi gibi aşağıdaki maddeleri değerlendir ve şemadaki alanları doldur.
Her maddede önce ilgili yeri oku, gerekçeni yaz, kararı en son ver. Gerekçeler Türkçe ve kısa olsun.
Belgede gördüğünü yaz; görmediğin bir şeyi varsayma, eksik yazıyı tamamlama.

Madde 0 — Belge EK-1 yaz stajı formu mu?
- Sağ üst köşede "EK-1" yazar ve başlıkta "ZORUNLU STAJ KABUL FORMU (Yaz stajı)" yazar: belge EK-1'dir, madde doğrudur.
- Belgede "EK-1A" ya da "Dönem İçi" yazıyorsa belge dönem içi staj formudur (EK-1A); madde yanlıştır.
- Bu iki ibare birbiriyle çelişiyorsa (ör. sağ üstte EK-1, başlıkta Dönem İçi) form_type "celiskili" olur ve madde yanlıştır.

Madde 9 — Firma çalışan sayısı girilmiş mi?
- Alan boş değildir ("-", "—" ya da "yok" boş sayılır).
- Yazılan değer bir sayıya karşılık gelir; rakamla ya da yazıyla yazılmış olabilir ("elli").
- Sayı sıfırdan büyüktür.

Madde 10 — Mühendis sayısı ve alanları girilmiş mi?
- Sıfırdan büyük bir sayı yazılmıştır.
- Mühendislerin alanı da belirtilmiştir (bilgisayar, elektrik, elektronik, makine vb.). Formdaki başlık
  "Mühendis Sayısı (Alan belirtilmesi)" olduğu için alan zorunludur. Yalnızca sayı yazılmışsa madde yanlıştır.
- Doğru örnekler: "2 (Bilgisayar Mühendisi)", "10 Elektronik, 20 Makine".

Madde 25 — Form başlık kutusundaki bilgiler değiştirilmemiş mi?
%%BASLIK%%
sonradan elle eklenmiş ya da değiştirilmişse madde yanlıştır.

Madde 19, 20 ve 22 — Kaşe ve imzaların yeri
Bu çağrıda kaşe ve imzaların yalnızca var olup olmadığını ve yerini bildir; ıslak olup olmadıklarını
ayrı bir adımda, yüksek çözünürlüklü görüntüleriyle değerlendireceğiz.
- authority_stamp: işveren veya yetkili bölümündeki "İmza / Kaşe" kutusundaki kaşe. Firma kaşesi de isim kaşesi de geçerlidir.
- authority_signature: yetkilinin imzası; "İmza / Kaşe" kutusunun herhangi bir yerinde, kaşenin üstünde ya da yanında olabilir.
- student_signature: "ÖĞRENCİNİN ONAYI" kutusundaki öğrenci imzası.
Her işaret için:
- present: işaret orada var mı. İmzayı kaşe, kaşeyi imza sayma. Kaşenin üstüne atılmış imza, kaşeden ayrı bir işarettir.
- page ve box_2d: işaretin bulunduğu sayfa ve onu sıkıca çevreleyen kutu ([ymin, xmin, ymax, xmax], 0-1000 arası).
"""

def _header_rules(versions: tuple[HeaderVersion, ...]) -> str:
    """Madde 25'in yürürlükteki sürümlere göre değişen satırları."""
    active = sorted((v for v in versions if v.active), key=lambda v: v.revision_no)
    if not active:
        raise ValueError("Yürürlükte en az bir EK-1 sürümü olmalı.")
    lines = [
        f"Doküman No {v.document_no}; İlk Yayın Tarihi {v.first_issue}; Revizyon Tarihi {v.revision_date or 'boş'};"
        f" Revizyon No {v.revision_no}; Sayfa No {v.page_no}."
        for v in active
    ]
    if len(active) == 1:
        return (
            "Sağ üstteki başlık kutusunun beş alanı, formun geçerli sürümünün değerlerini eksiksiz taşımalıdır:\n"
            f"- Geçerli sürüm: {lines[0]}\n"
            "Bir alan farklıysa ya da"
        )
    names = ["İlk sürüm", *(f"Ara sürüm {v.revision_no}" for v in active[1:-1]), "Güncel sürüm"]
    two = len(active) == 2
    mixed = (
        "İki sürümün değerleri karıştırılmışsa (ör. Revizyon No 01 ama Revizyon Tarihi boş), bir alan farklıysa ya da"
        if two else "Sürümlerin değerleri birbirine karıştırılmışsa, bir alan farklıysa ya da"
    )
    return "\n".join([
        "Sağ üstteki başlık kutusunun beş alanı, formun iki geçerli sürümünden birinin değerlerini eksiksiz taşımalıdır:"
        if two else "Sağ üstteki başlık kutusunun beş alanı, formun geçerli sürümlerinden birinin değerlerini eksiksiz taşımalıdır:",
        *(f"- {name}: {line}" for name, line in zip(names, lines, strict=True)),
        mixed,
    ])


def build_judge_prompt(versions: tuple[HeaderVersion, ...]) -> str:
    return _JUDGE_TEMPLATE.replace("%%BASLIK%%", _header_rules(versions))


JUDGE_PROMPT = build_judge_prompt(DEFAULT_HEADER_VERSIONS)

MARKS_PROMPT = """\
Yukarıdaki görüntüler, bir staj kabul formundaki kaşe ve imzaların yakından, belgenin kendi çözünürlüğüyle
kesilmiş görüntüleridir. Her görüntünün önünde hangi işarete ait olduğu yazar. Kesitlerde işaretin çevresindeki
matbu yazı ve çizgiler de görünür; bunlar "belgenin geri kalanı"dır. Belge taranmış olabilir: taramanın kendi
kâğıt rengi ve dokusu işaretin zemini sayılmaz.

Her işaret için gözlemlerini şemadaki alanlara yaz; önce gerekçeni, sonra gözlemlerini:
- visible: görüntüde bu işaret görünüyor mu. Kaşe için kaşe, imza için imza ara; kaşenin üstündeki imza ayrı bir işarettir.
- wet (ıslak): kaşe ya da imza kâğıda mürekkeple basılmış veya atılmıştır: mürekkep koyuluğu ve çizgi kalınlığı
  yer yer değişir, kenarlar hafif dağınıktır, kalemin bastırıldığı yerler belirgindir, altındaki matbu yazı ve
  çizgilerle üst üste biner.
- Resim olarak yapıştırılmamış bir işaretin özellikleri: çevresinde düz renkli dikdörtgen bir zemin yoktur;
  kenarları keskin değildir; çözünürlüğü belgenin geri kalanıyla aynıdır. Buna göre:
  - flat_background: işaretin çevresinde, kâğıttan ayrı, düz renkli dikdörtgen bir zemin var mı;
  - sharp_edges: işaretin kenarları keskin mi;
  - resolution_differs: işaretin çözünürlüğü çevresindeki matbu yazı ve çizgilerden farklı mı (daha bulanık,
    daha keskin, pikselli ya da sıkıştırma izli).
Görüntüsü gönderilmeyen işaret için null yaz. Görmediğin bir şeyi varsayma.
"""
