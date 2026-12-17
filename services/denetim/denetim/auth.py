"""Web uygulaması ile denetim servisi arasındaki paylaşılan gizli anahtar doğrulaması."""

import os
import secrets

from fastapi import Header, HTTPException, status

API_KEY_HEADER = "X-API-Key"


def require_api_key(x_api_key: str | None = Header(default=None, alias=API_KEY_HEADER)) -> None:
    """Korumalı uç noktalar için FastAPI bağımlılığı.

    Sunucuda DENETIM_API_KEY tanımlı değilse hiçbir isteği kabul etmez (503).
    Anahtar eksik ya da yanlışsa 401 döndürür.
    """
    expected = os.environ.get("DENETIM_API_KEY", "")
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Sunucuda DENETIM_API_KEY tanımlı değil.",
        )
    if x_api_key is None or not secrets.compare_digest(x_api_key, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Geçersiz ya da eksik API anahtarı.",
        )
