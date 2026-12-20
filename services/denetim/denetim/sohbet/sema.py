"""Modelin chatbot sorusuna verdiği yapılandırılmış cevap (answer_question).

Alanların sırası bilinçlidir: model önce hangi kaynak parçalarının soruyla ilgili olduğunu yazar, sonra
sorunun türüne karar verir, en son cevabı yazar. Gösterilecek cevabı web uygulamasındaki kod seçer
(apps/web/src/lib/sohbet/karar.ts): tarih denetimi, tarih hesabı, konu dışı metni, komisyona iletme.
"""

from typing import Literal

from pydantic import BaseModel, Field

ChatKind = Literal["cevap", "konu_disi", "bilinmiyor", "tarih_hesabi", "basvuru_durumu"]


class Calculation(BaseModel):
    start: str | None = Field(
        None,
        description="Öğrencinin verdiği staj başlangıç tarihi, YYYY-AA-GG biçiminde. Yıl yazılmadıysa bugünden sonraki"
        " ilk o tarih. Başlangıç verilmediyse null.",
    )
    saturday: bool | None = Field(
        None, description="Öğrenci cumartesi de çalışacağını söylediyse true, çalışmayacağını söylediyse false, söylemediyse null."
    )


class ChatReading(BaseModel):
    sources: list[str] = Field(
        description="Cevabın dayandığı kaynak parçalarının kimlikleri (köşeli parantez içindekiler), en ilgiliden başlayarak."
        " Konu dışı ya da cevabı kaynaklarda olmayan soruda boş liste."
    )
    kind: ChatKind = Field(
        description="'cevap': cevap kaynaklarda var. 'konu_disi': soru staj süreciyle ilgili değil. 'bilinmiyor': soru"
        " stajla ilgili ama cevabı kaynaklarda yok. 'tarih_hesabi': öğrenci verdiği başlangıç tarihine göre yaz stajının"
        " bitiş tarihini ya da iş günü hesabını soruyor. 'basvuru_durumu': öğrenci kendi başvurusunun durumunu soruyor."
    )
    answer: str | None = Field(
        None,
        description="Yalnızca 'cevap' türünde: Türkçe, kısa ve açık cevap; yalnızca kaynak parçalarındaki bilgilerle."
        " Diğer türlerde null.",
    )
    calculation: Calculation | None = Field(None, description="Yalnızca 'tarih_hesabi' türünde; diğerlerinde null.")
