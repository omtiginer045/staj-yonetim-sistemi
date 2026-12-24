"""POST /defter: staj defterinin özeti ve kontrolü (GR-41, GR-42). Web uygulaması arka planda çağırır.

İstek JSON'dur; PDF base64 olarak gelir. Bağlam: stajın iş günü sayısı ve öğrencinin girdiği video linki.
Servis veritabanına yazmaz; özeti, sayfa gözlemlerini ve kod kontrollerini döndürür.
"""

import base64
import binascii

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from denetim.auth import require_api_key
from denetim.defter.istem import LOGBOOK_MARKS_PROMPT_VERSION, LOGBOOK_PROMPT_VERSION
from denetim.defter.karar import daily_pages, evaluate
from denetim.defter.sayfalar import mark_crops, open_logbook, page_hashes, page_images
from denetim.defter.sema import LogbookMarks
from denetim.kilit import require_document_permission
from denetim.model.saglayici import ProviderBusyError, ProviderError, VisionProvider
from denetim.pdf.sayfalar import UnreadablePdfError

MAX_LOGBOOK_BYTES = 8 * 1024 * 1024

router = APIRouter()


class LogbookContext(BaseModel):
    is_gunu: int | None = Field(None, ge=1, le=200)
    video_linki: str | None = Field(None, max_length=500)


class LogbookRequest(BaseModel):
    belge: str  # base64
    demo: bool = False  # yalnızca demo biriminin sahte belgesi; bildirilmezse gerçek sayılır (denetim/kilit.py)
    baglam: LogbookContext = Field(default_factory=LogbookContext)


def _provider() -> VisionProvider:
    from denetim.api import provider_dependency  # aynı sağlayıcı seçimi (VISION_PROVIDER)

    return provider_dependency()


@router.post("/defter", dependencies=[Depends(require_api_key)])
def review(request: LogbookRequest, provider: VisionProvider = Depends(_provider)) -> dict:
    require_document_permission(request.demo, provider)
    try:
        pdf = base64.b64decode(request.belge, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Belge base64 olarak okunamadı.") from exc
    if len(pdf) > MAX_LOGBOOK_BYTES:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "Defter PDF'i en çok 8 MB olabilir.")
    try:
        doc = open_logbook(pdf)
        images = page_images(doc)
        hashes = page_hashes(doc)
    except UnreadablePdfError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(exc)) from exc
    try:
        reading = provider.review_logbook(images)
        daily = [n for n in daily_pages(reading) if 1 <= n <= doc.page_count]
        marks = provider.judge_logbook_marks(mark_crops(doc, daily)) if daily else LogbookMarks(pages=[])
    except ProviderBusyError as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    report = evaluate(reading, marks, len(images), hashes, workdays=request.baglam.is_gunu, entered_link=request.baglam.video_linki)
    observed = {m.page: m for m in marks.pages}
    return {
        "sayfa_sayisi": report.page_count,
        "ozet": {
            "genel": reading.overall_summary,
            "teknolojiler": reading.technologies,
            "gunler": [{"sayfa": p.page, "tarih": p.date, "ozet": p.summary} for p in reading.pages if p.page_type == "gunluk"],
        },
        "sayfalar": [
            {
                "sayfa": p.page, "tur": p.page_type, "tarih": p.date,
                "imza": observed[p.page].signature_present if p.page in observed else None,
                "kase": observed[p.page].stamp_present if p.page in observed else None,
                "gozlem": observed[p.page].observation if p.page in observed else None,
            }
            for p in reading.pages
        ],
        "son_sayfa": {"video_linki": reading.last_page.video_link, "karekod": reading.last_page.qr_present},
        "kontroller": [c.to_dict() for c in report.checks],
        "model": {
            "saglayici": provider.name, "model": provider.model,
            "istem_surumleri": {"defter": LOGBOOK_PROMPT_VERSION, "defter_isaret": LOGBOOK_MARKS_PROMPT_VERSION},
        },
    }
