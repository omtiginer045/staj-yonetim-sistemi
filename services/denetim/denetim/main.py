"""Denetim servisi giriş noktası.

/health herkese açıktır. Diğer uç noktalar `dependencies=[Depends(require_api_key)]` ile korunur
(POST /denetim: denetim/api.py; POST /defter: denetim/defter/api.py; POST /sohbet: denetim/sohbet/api.py).
"""

from fastapi import FastAPI

from denetim.api import router
from denetim.defter.api import router as logbook_router
from denetim.sohbet.api import router as chat_router

app = FastAPI(title="Staj Yönetim Sistemi — Denetim Servisi", version="0.1.0")
app.include_router(router)
app.include_router(logbook_router)
app.include_router(chat_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
