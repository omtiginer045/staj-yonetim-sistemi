"""POST /denetim: web uygulamasının belge denetim isteği (CLAUDE.md, "Belge denetimi").

İstek JSON'dur; PDF base64 olarak gelir (çok parçalı form için yeni bağımlılık gerekmesin). Bağlam,
belgede yazmayan ama denetimde gereken bilgilerdir: yükleme zamanı (madde 21), akademik takvim (madde 26,
data/akademik_takvim.json biçiminde) ve başka belgelerde görülmüş kaşe ve imza özetleri (madde 19, 20, 22).
Servis veritabanına yazmaz; sonucu ve bu belgenin işaret özetlerini döndürür, web uygulaması saklar.
"""

import base64
import binascii

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import AwareDatetime, BaseModel, Field, field_validator

from denetim.akis import CheckReport, check_document
from denetim.auth import require_api_key
from denetim.kilit import require_document_permission
from denetim.kurallar.alanlar import CheckContext, KnownMark
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion
from denetim.kurallar.ortak import parse_date
from denetim.model import get_provider
from denetim.model.istem import JUDGE_PROMPT_VERSION, MARKS_PROMPT_VERSION, PROMPT_VERSION
from denetim.model.okuma import to_fields
from denetim.model.saglayici import ProviderBusyError, ProviderError, VisionProvider
from denetim.pdf.sayfalar import UnreadablePdfError
from denetim.takvim.veri import calendar_from_dict

MAX_PDF_BYTES = 6 * 1024 * 1024  # web uygulaması 4 MB'a kadar kabul eder; bu, servisin kendi sınırı

router = APIRouter()


class KnownMarkIn(BaseModel):
    belge: str
    tur: str
    dhash: str = Field(pattern=r"^[0-9a-f]{64}$")


class HeaderVersionIn(BaseModel):
    dokuman_no: str = Field(min_length=1, max_length=40)
    ilk_yayin: str = Field(min_length=1, max_length=20)
    revizyon_tarihi: str | None = Field(None, max_length=20)
    revizyon_no: str = Field(min_length=1, max_length=10)
    sayfa_no: str = Field(min_length=1, max_length=10)
    yururlukte: bool


class Context(BaseModel):
    yukleme_zamani: AwareDatetime
    takvim: dict = Field(default_factory=dict)
    bilinen_isaretler: list[KnownMarkIn] = Field(default_factory=list)
    # Gönderilmezse kural belgesindeki iki sürüm ve bütün maddeler (GR-81, GR-82).
    form_surumleri: list[HeaderVersionIn] | None = Field(None, max_length=20)
    aktif_maddeler: list[int] | None = Field(None, max_length=60)

    @field_validator("form_surumleri")
    @classmethod
    def _needs_active_version(cls, value: list[HeaderVersionIn] | None) -> list[HeaderVersionIn] | None:
        if value is not None and not any(v.yururlukte for v in value):
            raise ValueError("Yürürlükte en az bir form sürümü olmalı.")
        return value


class CheckRequest(BaseModel):
    belge: str  # base64
    demo: bool = False  # yalnızca demo biriminin sahte belgesi; bildirilmezse gerçek sayılır (denetim/kilit.py)
    baglam: Context


def context_from_payload(payload: dict) -> CheckContext:
    data = Context.model_validate(payload)
    return CheckContext(
        uploaded_at=data.yukleme_zamani,
        calendar=calendar_from_dict(data.takvim),
        known_marks=tuple(KnownMark(m.belge, m.tur, m.dhash) for m in data.bilinen_isaretler),
        header_versions=DEFAULT_HEADER_VERSIONS if data.form_surumleri is None else tuple(
            HeaderVersion(v.dokuman_no, v.ilk_yayin, v.revizyon_tarihi or None, v.revizyon_no, v.sayfa_no, v.yururlukte)
            for v in data.form_surumleri
        ),
        active_items=None if data.aktif_maddeler is None else frozenset(data.aktif_maddeler),
    )


def provider_dependency() -> VisionProvider:
    try:
        return get_provider()
    except ProviderError as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(exc)) from exc


def _iso(value: str | None) -> str | None:
    parsed = parse_date(value)
    return parsed.isoformat() if parsed else None


def report_response(report: CheckReport, provider: VisionProvider) -> dict:
    """CLAUDE.md'deki madde listesi + GR-18 karşılaştırması için okunan alanlar + FO-10 için model bilgisi."""
    fields = to_fields(report.reading) if report.reading else None
    return {
        **report.to_dict(),
        "okunan_alanlar": {
            "ogrenci_no": fields.student_number if fields else None,
            "ad_soyad": fields.student_name if fields else None,
            "firma": fields.company_name if fields else None,
            "baslangic": _iso(fields.start_date) if fields else None,
            "bitis": _iso(fields.end_date) if fields else None,
        },
        "model": {
            "saglayici": provider.name,
            "model": provider.model,
            "istem_surumleri": {"cikarim": PROMPT_VERSION, "karar": JUDGE_PROMPT_VERSION, "isaret": MARKS_PROMPT_VERSION},
        },
    }


@router.post("/denetim", dependencies=[Depends(require_api_key)])
def check(request: CheckRequest, provider: VisionProvider = Depends(provider_dependency)) -> dict:
    require_document_permission(request.demo, provider)
    try:
        pdf = base64.b64decode(request.belge, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Belge base64 olarak okunamadı.") from exc
    if len(pdf) > MAX_PDF_BYTES:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "PDF en çok 6 MB olabilir.")
    context = context_from_payload(request.baglam.model_dump())
    try:
        report = check_document(pdf, context, provider)
    except ProviderBusyError as exc:
        # İstek sınırı ya da yoğunluk: web uygulaması "denetim sırada" gösterir ve sonra yeniden dener.
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    except UnreadablePdfError as exc:  # yalnızca açılamayan PDF; diğer hatalar 500 olarak kalır
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(exc)) from exc
    return report_response(report, provider)
