"""Denetim servisi giriş noktası.

/health herkese açıktır. Diğer uç noktalar `dependencies=[Depends(require_api_key)]` ile korunur
(POST /denetim: denetim/api.py).
"""

from fastapi import FastAPI

from denetim.api import router

app = FastAPI(title="Staj Yönetim Sistemi — Denetim Servisi", version="0.1.0")
app.include_router(router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
