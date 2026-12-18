"""Modelle karar verilen maddelerin şemaları (yapılandırılmış JSON çıktısı).

- judge() → Ek1Judgement: madde 0, 9, 10 ve 25'te kararı model verir; kaşe ve imzaların (19, 20, 22)
  yalnızca var olup olmadığını ve yerini bildirir.
- judge_marks() → Ek1MarksJudgement: her işaretin, bildirilen yerden yüksek çözünürlükte kesilmiş
  görüntüsüne bakarak ıslaklık ve "resim olarak yapıştırılmamış" tanımının koşullarını yanıtlar.
Bu gözlemler PDF yapı incelemesiyle birleştirilir (denetim/kurallar/model_maddeleri.py).

Alanların sırası bilinçlidir: model önce okur ve gerekçesini yazar, kararı en son verir.
"""

from typing import Literal

from pydantic import BaseModel, Field

FormType = Literal["EK-1", "EK-1A", "celiskili", "diger"]


class ItemJudgement(BaseModel):
    read_value: str | None = Field(
        None, description="Kararın dayandığı hücre(ler)in içeriği, formda yazıldığı gibi. Hücre boşsa null."
    )
    reason: str = Field(description="Kararın kısa gerekçesi, Türkçe, tek cümle.")
    passed: bool = Field(description="Madde kurala uyuyorsa true, uymuyorsa false.")


class FormTypeJudgement(BaseModel):
    top_right_label: str | None = Field(
        None, description="Sayfanın sağ üst köşesindeki ek etiketi (ör. 'EK-1', 'EK-1A'), yazıldığı gibi. Yoksa null."
    )
    title: str | None = Field(None, description="Formun başlığı, yazıldığı gibi.")
    form_type: FormType = Field(
        description="'EK-1': yaz stajı formu. 'EK-1A': dönem içi staj formu (EK-1A ve Dönem İçi ibareleri birlikte)."
        " 'celiskili': ibareler birbiriyle çelişiyor (ör. sağ üstte EK-1, başlıkta Dönem İçi). 'diger': bu formlardan biri değil."
    )
    reason: str = Field(description="Kararın kısa gerekçesi, Türkçe, tek cümle.")
    passed: bool = Field(description="Belge EK-1 yaz stajı formuysa true, değilse false.")


class MarkLocation(BaseModel):
    present: bool = Field(description="Bu işaret (kaşe ya da imza) belirtilen yerde var mı.")
    reason: str = Field(description="Gözlemin kısa gerekçesi, Türkçe, tek cümle.")
    page: int | None = Field(None, description="İşaretin bulunduğu sayfa, 1'den başlayarak. İşaret yoksa null.")
    box_2d: list[int] | None = Field(
        None,
        description="İşareti çevreleyen kutu: [ymin, xmin, ymax, xmax], sayfa boyutuna göre 0-1000 arasında normalize."
        " İşaret yoksa null.",
    )


class MarkAssessment(BaseModel):
    reason: str = Field(description="Gözlemlerin kısa gerekçesi, Türkçe, en çok iki cümle.")
    visible: bool = Field(description="Görüntüde bu işaret (kaşe ya da imza) görünüyor mu.")
    wet: bool = Field(
        description="Islak mı: kâğıda mürekkeple basılmış ya da atılmış; mürekkep koyuluğu ve çizgi kalınlığı yer yer"
        " değişiyor, kenarlar hafif dağınık, kalemin bastırıldığı yerler belirgin, altındaki matbu yazı ve çizgilerle"
        " üst üste biniyor. İşaret görünmüyorsa false."
    )
    flat_background: bool = Field(
        description="İşaretin çevresinde, kâğıttan ayrı, düz renkli dikdörtgen bir zemin var mı. İşaret görünmüyorsa false."
    )
    sharp_edges: bool = Field(description="İşaretin kenarları keskin mi. İşaret görünmüyorsa false.")
    resolution_differs: bool = Field(
        description="İşaretin çözünürlüğü belgenin geri kalanından (çevresindeki matbu yazı ve çizgilerden) farklı mı."
        " İşaret görünmüyorsa false."
    )


class Ek1MarksJudgement(BaseModel):
    authority_stamp: MarkAssessment | None = Field(None, description="Madde 19: kaşenin görüntüsü. Görüntü gönderilmediyse null.")
    authority_signature: MarkAssessment | None = Field(
        None, description="Madde 20: yetkili imzasının görüntüsü. Görüntü gönderilmediyse null."
    )
    student_signature: MarkAssessment | None = Field(
        None, description="Madde 22: öğrenci imzasının görüntüsü. Görüntü gönderilmediyse null."
    )


class Ek1Judgement(BaseModel):
    form_type: FormTypeJudgement = Field(description="Madde 0: belge EK-1 yaz stajı formu mu.")
    employee_count: ItemJudgement = Field(description="Madde 9: firmanın çalışan sayısı hücresi.")
    engineer_count: ItemJudgement = Field(description="Madde 10: 'Mühendis Sayısı (Alan belirtilmesi)' hücresi.")
    header_box: ItemJudgement = Field(
        description="Madde 25: sağ üstteki form başlık kutusu. read_value'ya beş alanı"
        " 'Doküman No: …; İlk Yayın Tarihi: …; Revizyon Tarihi: …; Revizyon No: …; Sayfa No: …' biçiminde yaz."
    )
    authority_stamp: MarkLocation = Field(
        description="Madde 19: işveren veya yetkili bölümündeki 'İmza / Kaşe' kutusuna basılmış kaşe (firma kaşesi ya da isim kaşesi)."
    )
    authority_signature: MarkLocation = Field(
        description="Madde 20: yetkilinin imzası; 'İmza / Kaşe' kutusunun herhangi bir yerinde, kaşenin üstünde ya da yanında."
    )
    student_signature: MarkLocation = Field(description="Madde 22: 'ÖĞRENCİNİN ONAYI' kutusundaki öğrenci imzası.")
