"""Görsel dil modeli sağlayıcılarının ortak arayüzü.

Kodun başka hiçbir yerinde model SDK'sı doğrudan çağrılmaz (CLAUDE.md, "Model").
"""

from typing import Protocol

from denetim.model.okuma import Ek1Reading


class ProviderError(RuntimeError):
    """Sağlayıcı isteği reddetti ya da anlaşılmayan bir cevap verdi."""


class ProviderBusyError(ProviderError):
    """Sağlayıcı şu an cevap vermiyor (istek sınırı ya da yoğunluk); denetim sıraya alınmalı."""


class VisionProvider(Protocol):
    name: str
    model: str

    def extract_fields(self, pages: list[bytes]) -> Ek1Reading:
        """Sayfa görüntülerinden (PNG) EK-1 alanlarını okur."""
        ...
