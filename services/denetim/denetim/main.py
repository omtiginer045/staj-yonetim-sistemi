"""Denetim servisi giriş noktası.

/health herkese açıktır. Bundan sonra eklenecek uç noktalar
`dependencies=[Depends(require_api_key)]` ile korunur.
"""

from fastapi import FastAPI

app = FastAPI(title="Staj Yönetim Sistemi — Denetim Servisi", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
