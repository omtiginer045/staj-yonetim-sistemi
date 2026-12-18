"""Görsel dil modeli sağlayıcılarının ortak arayüzü.

Kodun başka hiçbir yerinde model SDK'sı doğrudan çağrılmaz (CLAUDE.md, "Model").
"""

from typing import Protocol

from denetim.model.karar import Ek1Judgement
from denetim.model.okuma import Ek1Reading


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
        """Model maddelerinde (0, 9, 10, 25) karar verir; kaşe ve imzalar (19, 20, 22) için gözlem yazar."""
        ...
