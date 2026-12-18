"""Modelle karar verilen maddelerin şeması: judge() çağrısının yapılandırılmış JSON çıktısı.

Madde 0, 9, 10 ve 25'te kararı model verir. Madde 19, 20 ve 22'de model kaşe ve imzalar için
gözlemini (var mı, ıslak mı, yapıştırılmış görünüyor mu, nerede) yazar; bu gözlem PDF yapı
incelemesiyle birleştirilir (denetim/kurallar/model_maddeleri.py).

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


class MarkObservation(BaseModel):
    present: bool = Field(description="Bu işaret (kaşe ya da imza) belirtilen yerde var mı.")
    wet: bool = Field(
        description="Islak mı: kâğıda mürekkeple basılmış ya da atılmış; mürekkep koyuluğu ve çizgi kalınlığı yer yer"
        " değişiyor, kenarlar hafif dağınık, altındaki matbu yazı ve çizgilerle üst üste biniyor. İşaret yoksa false."
    )
    pasted_look: bool = Field(
        description="Resim olarak yapıştırılmış görünüyor mu: çevresinde düz renkli dikdörtgen bir zemin var, kenarları"
        " keskin ya da çözünürlüğü belgenin geri kalanından farklı. İşaret yoksa false."
    )
    reason: str = Field(description="Gözlemin kısa gerekçesi, Türkçe, tek cümle.")
    page: int | None = Field(None, description="İşaretin bulunduğu sayfa, 1'den başlayarak. İşaret yoksa null.")
    box_2d: list[int] | None = Field(
        None,
        description="İşareti çevreleyen kutu: [ymin, xmin, ymax, xmax], sayfa boyutuna göre 0-1000 arasında normalize."
        " İşaret yoksa null.",
    )


class Ek1Judgement(BaseModel):
    form_type: FormTypeJudgement = Field(description="Madde 0: belge EK-1 yaz stajı formu mu.")
    employee_count: ItemJudgement = Field(description="Madde 9: firmanın çalışan sayısı hücresi.")
    engineer_count: ItemJudgement = Field(description="Madde 10: 'Mühendis Sayısı (Alan belirtilmesi)' hücresi.")
    header_box: ItemJudgement = Field(
        description="Madde 25: sağ üstteki form başlık kutusu. read_value'ya beş alanı"
        " 'Doküman No: …; İlk Yayın Tarihi: …; Revizyon Tarihi: …; Revizyon No: …; Sayfa No: …' biçiminde yaz."
    )
    authority_stamp: MarkObservation = Field(
        description="Madde 19: işveren veya yetkili bölümündeki 'İmza / Kaşe' kutusuna basılmış kaşe (firma kaşesi ya da isim kaşesi)."
    )
    authority_signature: MarkObservation = Field(
        description="Madde 20: yetkilinin imzası; 'İmza / Kaşe' kutusunun herhangi bir yerinde, kaşenin üstünde ya da yanında."
    )
    student_signature: MarkObservation = Field(description="Madde 22: 'ÖĞRENCİNİN ONAYI' kutusundaki öğrenci imzası.")
