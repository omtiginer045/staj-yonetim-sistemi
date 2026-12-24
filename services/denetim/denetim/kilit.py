"""Gerçek belge kilidi (KVKK): demo dışındaki belge, izin verilmemiş bir model sağlayıcısına gönderilmez.

İzin REAL_DOCUMENT_PROVIDERS ile verilir (virgülle ayrılmış sağlayıcı adları; varsayılan boş). Belgenin demo
olduğunu web uygulaması bildirir; bildirilmezse gerçek sayılır.
"""

from fastapi import HTTPException

from denetim.ayarlar import setting
from denetim.model.saglayici import VisionProvider

LOCKED_STATUS = 451


def require_document_permission(demo: bool, provider: VisionProvider) -> None:
    allowed = {name.strip() for name in (setting("REAL_DOCUMENT_PROVIDERS") or "").split(",")}
    if not demo and provider.name not in allowed:
        raise HTTPException(LOCKED_STATUS, f"Gerçek belgeler {provider.name} sağlayıcısına gönderilmez.")
