"""Görsel dil modeli sağlayıcıları. Sağlayıcı .env'deki VISION_PROVIDER ile seçilir."""

from denetim.ayarlar import setting
from denetim.model.saglayici import ProviderError, VisionProvider

SUPPORTED = ("gemini", "evren")  # FO-06, kabul kriteri 8


def _required(name: str) -> str:
    value = setting(name)
    if not value:
        raise ProviderError(f"{name} ayarlanmamış; services/denetim/.env dosyasına ekleyin.")
    return value


def get_provider() -> VisionProvider:
    name = setting("VISION_PROVIDER", "gemini")
    if name == "gemini":
        from denetim.model.gemini import DEFAULT_THINKING_LEVEL, GeminiProvider

        return GeminiProvider(
            api_key=_required("GEMINI_API_KEY"),
            model=_required("GEMINI_MODEL"),
            thinking_level=setting("GEMINI_THINKING_LEVEL", DEFAULT_THINKING_LEVEL),
        )
    if name == "evren":
        from denetim.model.evren import EvrenProvider

        return EvrenProvider(
            api_key=_required("EVREN_API_KEY"),
            base_url=_required("EVREN_BASE_URL"),
            model=_required("EVREN_MODEL"),
            chat_model=setting("EVREN_CHAT_MODEL"),
        )
    raise ProviderError(f"Bilinmeyen VISION_PROVIDER: {name}. Desteklenenler: {', '.join(SUPPORTED)}.")
