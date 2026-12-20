"""Modelin defterden okudukları ve gözlemleri (yapılandırılmış JSON).

- review_logbook() → LogbookReading: bütün sayfalar tek çağrıda; sayfa türü, tarih, günlük özet, son sayfa.
- judge_logbook_marks() → LogbookMarks: günlük sayfaların alt kısmından kesitler (200 dpi); imza ve kaşe var mı.
  Tek çağrıda 20+ sayfanın imza ve kaşesi güvenilir gözlenemedi (rapor 12); EK-1'deki kesit yaklaşımıyla aynı.

Alanların sırası bilinçlidir: model önce okur ve gözlemini yazar, evet/hayır cevabını en son verir.
Doğru/yanlış kararını model vermez; kurallar denetim/defter/karar.py'dedir.
"""

from typing import Literal

from pydantic import BaseModel, Field

PageType = Literal["kapak", "gunluk", "son_sayfa", "diger"]


class LogbookPage(BaseModel):
    page: int = Field(description="Sayfa numarası, PDF'teki sıraya göre 1'den başlayarak.")
    page_type: PageType = Field(
        description="'kapak': defterin kapağı ya da öğrenci/firma bilgi sayfası. 'gunluk': bir staj gününde yapılan"
        " işlerin yazıldığı sayfa. 'son_sayfa': video linkinin ve karekodun bulunduğu son sayfa. 'diger': bunların dışında."
    )
    date: str | None = Field(None, description="Sayfada yazan tarih, yazıldığı gibi. Tarih yoksa null.")
    summary: str | None = Field(
        None, description="Günlük sayfada o gün yapılan işin tek cümlelik Türkçe özeti. Günlük sayfa değilse null."
    )


class LastPage(BaseModel):
    video_link: str | None = Field(None, description="Son sayfada yazan video linki, karakteri karakterine. Yoksa null.")
    qr_observation: str = Field(description="Karekod gözleminin kısa gerekçesi, Türkçe, tek cümle.")
    qr_present: bool = Field(description="Son sayfada bir karekod (QR kod) var mı.")


class PageMarks(BaseModel):
    page: int = Field(description="Kesitin önünde yazan sayfa numarası.")
    observation: str = Field(description="Gözlemin kısa gerekçesi, Türkçe, tek cümle.")
    signature_present: bool = Field(description="Kesitte el ile atılmış bir imza var mı.")
    stamp_present: bool = Field(description="Kesitte basılmış bir kaşe var mı.")


class LogbookMarks(BaseModel):
    pages: list[PageMarks] = Field(description="Her kesit için bir kayıt, sırayla; hiçbir kesit atlanmaz.")


class LogbookReading(BaseModel):
    pages: list[LogbookPage] = Field(description="Her sayfa için bir kayıt, sırayla; hiçbir sayfa atlanmaz.")
    overall_summary: str = Field(description="Stajda yapılan işlerin 3-5 cümlelik Türkçe özeti.")
    technologies: list[str] = Field(description="Defterde geçen yazılım, araç, dil ve teknolojiler; her biri bir kez.")
    last_page: LastPage = Field(description="Defterin son sayfası: video linki ve karekod.")
