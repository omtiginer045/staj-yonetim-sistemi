"""Görsel dil modeli sağlayıcılarının ortak arayüzü.

Kodun başka hiçbir yerinde model SDK'sı doğrudan çağrılmaz (CLAUDE.md, "Model").
"""

from typing import Protocol

from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement
from denetim.model.okuma import Ek1Reading


# judge_marks'a giden kesitlerin anahtarları ve modele söylenen adları.
MARK_CAPTIONS = {
    "authority_stamp": "İmza / Kaşe kutusundaki kaşe",
    "authority_signature": "yetkilinin imzası",
    "student_signature": "Öğrencinin Onayı kutusundaki öğrenci imzası",
}


class ProviderError(RuntimeError):
    """Sağlayıcı isteği reddetti ya da anlaşılmayan bir cevap verdi."""


class ProviderBusyError(ProviderError):
    """Sağlayıcı şu an cevap vermiyor (istek sınırı ya da yoğunluk); denetim sıraya alınmalı."""


class VisionProvider(Protocol):
    name: str
    model: str

    def extract_fields(self, pages: list[bytes]) -> Ek1Reading:
        """Sayfa görüntülerinden (JPEG) EK-1 alanlarının ham değerlerini okur (kural maddeleri için)."""
        ...

    def judge(self, pages: list[bytes]) -> Ek1Judgement:
        """Model maddelerinde (0, 9, 10, 25) karar verir; kaşe ve imzaların (19, 20, 22) var olup olmadığını ve yerini yazar."""
        ...

    def judge_marks(self, crops: dict[str, bytes]) -> Ek1MarksJudgement:
        """Kaşe ve imza kesitlerine (PNG; anahtarlar MARK_CAPTIONS'takiler) bakarak ıslaklık ve yapıştırma gözlemi yazar."""
        ...
