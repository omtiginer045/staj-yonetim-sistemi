"""Modelin EK-1 formundan okuduğu ham alanlar ve denetim bağlamı.

Alan çıkarımı (geliştirme sırası 5. adım) bu yapıyı doldurur. Model yalnızca okur;
doğru/yanlış kararını kural doğrulayıcıları verir. Okunamayan ya da boş alan None'dır.
"""

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone

from denetim.takvim.veri import AcademicCalendar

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
    internship_days: str | None = None  # "Yapacağı Staj Türü ve Gün Sayısı" alanındaki gün sayısı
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
class KnownMark:
    """Başka bir belgede görülmüş kaşe ya da imza görüntüsünün algısal özeti (madde 19, 20, 22).

    Denetim servisi veritabanına yazmaz: özetleri web uygulaması saklar ve denetim isteğiyle gönderir.
    Aynı başvurunun düzeltilip yeniden yüklenen sürümleri bu listeye konmamalıdır.
    """

    document: str
    kind: str  # "authority_stamp", "authority_signature" ya da "student_signature"
    dhash: str


@dataclass(frozen=True)
class CheckContext:
    """Belgede yazmayan ama denetimde gereken bilgiler."""

    uploaded_at: datetime  # yükleme zaman damgası, saat dilimi bilgisiyle
    # Web uygulamasının gönderdiği akademik takvim ve tatiller (madde 26). Boşsa madde 26 yanlış olur.
    calendar: AcademicCalendar = field(default_factory=AcademicCalendar)
    # Başka belgelerdeki kaşe ve imza görüntülerinin özetleri (birebir tekrar denetimi).
    known_marks: tuple[KnownMark, ...] = ()

    def __post_init__(self) -> None:
        if self.uploaded_at.tzinfo is None:
            raise ValueError("uploaded_at saat dilimi bilgisi içermelidir.")

    @property
    def upload_date(self) -> date:
        """Yükleme günü, Türkiye saatine göre."""
        return self.uploaded_at.astimezone(TURKEY_TZ).date()
