"""Modelin EK-1'den okuduğu ham alanların şeması (yapılandırılmış JSON çıktısı).

Alan adları `Ek1Fields` ile aynıdır. Açıklamalar modele şemanın içinde gider.
Model yalnızca okur; değerlerin doğru olup olmadığına kural doğrulayıcıları karar verir.
"""

from pydantic import BaseModel, Field

from denetim.kurallar.alanlar import Ek1Fields, Stamp

_AS_WRITTEN = "Yazıldığı gibi, hiçbir düzeltme yapmadan. Hücre boşsa null."


class StampReading(BaseModel):
    present: bool = Field(description="Bu bölgeye kaşe basılmış mı (mürekkep kaşesi ya da kaşe resmi).")
    text: str | None = Field(
        default=None,
        description="Kaşede okunabilen bütün yazı, satır satır, yazıldığı gibi (telefon ve e-posta dahil). Kaşe yoksa null.",
    )


class Ek1Reading(BaseModel):
    # Öğrencinin
    student_number: str | None = Field(None, description=f"'Öğrenci Numarası' hücresi. {_AS_WRITTEN}")
    student_name: str | None = Field(None, description=f"Öğrencinin 'Adı Soyadı' hücresi. {_AS_WRITTEN}")
    tc_number: str | None = Field(
        None, description=f"'T.C. Kimlik No/ Uyruğu' hücresinin tamamı; numaranın yanında uyruk ya da ek varsa onu da yaz. {_AS_WRITTEN}"
    )
    student_email: str | None = Field(None, description=f"'E-Posta Adresi /Telefon No' hücresindeki e-posta adresi. {_AS_WRITTEN}")
    student_phone: str | None = Field(None, description=f"'E-Posta Adresi /Telefon No' hücresindeki telefon numarası. {_AS_WRITTEN}")
    # Staj yapılan yerin
    company_name: str | None = Field(None, description=f"Staj yapılan yerin 'Adı' hücresi. {_AS_WRITTEN}")
    company_activity: str | None = Field(None, description=f"'Faaliyet Alanı' hücresi. {_AS_WRITTEN}")
    company_phones: list[str] = Field(
        default_factory=list,
        description="Staj yapılan yerin 'Telefon No' hücresindeki numaralar, her biri ayrı öğe, yazıldığı gibi. Faks numarasını katma. Hücre boşsa boş liste.",
    )
    company_email: str | None = Field(None, description=f"Staj yapılan yerin 'E-Posta Adresi' hücresi. {_AS_WRITTEN}")
    abroad: str | None = Field(None, description=f"'Yurtdışı Stajımı? (E/H)' hücresi. {_AS_WRITTEN}")
    internship_days: str | None = Field(
        None, description=f"'Yapacağı Staj Türü ve Gün Sayısı' hücresindeki gün sayısı kısmı (ör. '20 iş günü'); staj türünü yazma. {_AS_WRITTEN}"
    )
    start_date: str | None = Field(None, description=f"'Staj Başlama Tarihi' hücresi. {_AS_WRITTEN}")
    end_date: str | None = Field(None, description=f"'Staj Bitiş Tarihi' hücresi. {_AS_WRITTEN}")
    saturday_work: str | None = Field(None, description=f"'Cumartesi günü Çalışılıyor mu? (E / H)' hücresi. {_AS_WRITTEN}")
    paid: str | None = Field(None, description=f"'Ücret Alıyor mu? (E / H)' hücresi. {_AS_WRITTEN}")
    company_stamp: StampReading = Field(
        description="Staj yapılan yerin bilgilerinin bulunduğu tabloya (firma bölümüne) basılmış kaşe. 'İmza / Kaşe' kutusundaki kaşeyi buraya yazma."
    )
    # İşveren veya yetkilinin
    authority_name: str | None = Field(None, description=f"İşveren veya yetkilinin 'Adı Soyadı' hücresi. {_AS_WRITTEN}")
    authority_title: str | None = Field(None, description=f"'Görev Unvanı' hücresi. {_AS_WRITTEN}")
    authority_email: str | None = Field(None, description=f"Yetkilinin 'E-Posta adresi' hücresi. {_AS_WRITTEN}")
    authority_phone: str | None = Field(None, description=f"Yetkilinin 'Telefon No' hücresi. {_AS_WRITTEN}")
    authority_stamp: StampReading = Field(description="'İmza / Kaşe' kutusuna basılmış kaşe (firma kaşesi ya da isim kaşesi).")
    # Öğrencinin onayı
    approval_date: str | None = Field(None, description=f"'ÖĞRENCİNİN ONAYI' kutusundaki 'Tarih:' değeri. {_AS_WRITTEN}")


def _stamp(reading: StampReading) -> Stamp:
    return Stamp(present=reading.present, text=reading.text if reading.present else None)


def to_fields(reading: Ek1Reading) -> Ek1Fields:
    """Modelin okumasını kural doğrulayıcılarının girdisine çevirir."""
    data = reading.model_dump(exclude={"company_stamp", "authority_stamp", "company_phones"})
    return Ek1Fields(
        **data,
        company_phones=tuple(reading.company_phones),
        company_stamp=_stamp(reading.company_stamp),
        authority_stamp=_stamp(reading.authority_stamp),
    )
