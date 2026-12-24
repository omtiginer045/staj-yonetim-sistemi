"""EK-1 başlık kutusunun geçerli sürümleri (madde 25, GR-81).

Sürümleri komisyon panelden yönetir; web uygulaması denetim isteğiyle gönderir. Gönderilmezse kural
belgesindeki iki sürüm geçerlidir. Kararı model verir (docs/denetim_kurallari.md, madde 25); buradaki kod yalnızca
yürürlükten kaldırılmış bir sürümü tanır: okunan değerler pasif bir sürümle aynıysa madde yanlıştır.
"""

import re
from dataclasses import dataclass

from denetim.kurallar.ortak import parse_date

EMPTY = {"", "-", "—", "yok", "boş", "null"}


@dataclass(frozen=True)
class HeaderVersion:
    document_no: str
    first_issue: str  # GG.AA.YYYY
    revision_date: str | None  # boşsa None
    revision_no: str
    page_no: str
    active: bool = True

    @property
    def label(self) -> str:
        return f"Rev. {self.revision_no}"


DEFAULT_HEADER_VERSIONS = (
    HeaderVersion("KDYS.FR.0296", "19.03.2025", None, "00", "1/1"),
    HeaderVersion("KDYS.FR.0296", "19.03.2025", "08.07.2026", "01", "1/1"),
)

FIELDS = ("Doküman No", "İlk Yayın Tarihi", "Revizyon Tarihi", "Revizyon No", "Sayfa No")
OPTIONAL = "Revizyon Tarihi"  # ilk sürümde boştur; model boş alanı yazmayabiliyor


def parse_header(read_value: str | None) -> tuple[str, ...] | None:
    """Okunan beş alan; Revizyon Tarihi dışında biri bile bulunamazsa None.

    İstenen biçim "Doküman No: …; İlk Yayın Tarihi: …" ama model ayraç olarak virgül de kullanıyor, iki noktayı da
    atlayabiliyor.
    """
    values = []
    for name in FIELDS:
        match = re.search(rf"{name}\s*:?\s*([^;,]*)", read_value or "")
        if not match and name != OPTIONAL:
            return None
        value = match.group(1).strip().rstrip(".") if match else ""
        values.append("" if value.lower() in EMPTY else value)
    return tuple(values)


def _normal(value: str | None) -> str:
    parsed = parse_date(value) if value else None
    return parsed.isoformat() if parsed else re.sub(r"\s+", "", value or "").upper()


def matching_version(read_value: str | None, versions: tuple[HeaderVersion, ...]) -> HeaderVersion | None:
    """Okunan başlık kutusunun beş alanı da aynı olan sürüm."""
    read = parse_header(read_value)
    if read is None:
        return None
    key = tuple(_normal(v) for v in read)
    for v in versions:
        if key == tuple(_normal(x) for x in (v.document_no, v.first_issue, v.revision_date, v.revision_no, v.page_no)):
            return v
    return None
