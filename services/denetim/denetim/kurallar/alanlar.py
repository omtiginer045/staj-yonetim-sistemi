"""Modelin EK-1 formundan okuduğu ham alanlar ve denetim bağlamı.

Alan çıkarımı (geliştirme sırası 5. adım) bu yapıyı doldurur. Model yalnızca okur;
doğru/yanlış kararını kural doğrulayıcıları verir. Okunamayan ya da boş alan None'dır.
"""

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone

# Türkiye 2016'dan beri yıl boyu UTC+3 kullanır.
TURKEY_TZ = timezone(timedelta(hours=3), "TRT")


@dataclass(frozen=True)
class Stamp:
    """Bir bölüme basılmış kaşe: var mı, üzerinde ne yazıyor."""

    present: bool = False
    text: str | None = None


@dataclass(frozen=True)
class Ek1Fields:
    # Öğrencinin
    student_number: str | None = None
    student_name: str | None = None
    tc_number: str | None = None
    nationality: str | None = None
    student_email: str | None = None
    student_phone: str | None = None
    # Staj yapılan yerin
    company_name: str | None = None
    company_activity: str | None = None
    company_phones: tuple[str, ...] = ()
    company_email: str | None = None
    abroad: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    saturday_work: str | None = None
    paid: str | None = None
    company_stamp: Stamp = Stamp()
    # İşveren veya yetkilinin
    authority_name: str | None = None
    authority_title: str | None = None
    authority_email: str | None = None
    authority_phone: str | None = None
    authority_stamp: Stamp = Stamp()
    # Öğrencinin onayı
    approval_date: str | None = None


@dataclass(frozen=True)
class CheckContext:
    """Belgede yazmayan ama denetimde gereken bilgiler."""

    uploaded_at: datetime  # yükleme zaman damgası, saat dilimi bilgisiyle

    def __post_init__(self) -> None:
        if self.uploaded_at.tzinfo is None:
            raise ValueError("uploaded_at saat dilimi bilgisi içermelidir.")

    @property
    def upload_date(self) -> date:
        """Yükleme günü, Türkiye saatine göre."""
        return self.uploaded_at.astimezone(TURKEY_TZ).date()
