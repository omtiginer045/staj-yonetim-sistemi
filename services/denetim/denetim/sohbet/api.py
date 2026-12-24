"""POST /sohbet: chatbot sorusu (GR-60…GR-67). Web uygulaması kaynak parçalarını seçip gönderir.

Servis veritabanına yazmaz ve kaynak tutmaz: istemi kurar, modelin okumasını döndürür. Hangi cevabın
gösterileceğine web uygulaması karar verir (apps/web/src/lib/sohbet/karar.ts).
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from denetim.auth import require_api_key
from denetim.model.saglayici import ProviderBusyError, ProviderError, VisionProvider
from denetim.sohbet.istem import CHAT_PROMPT_VERSION, Chunk, Turn, build_chat_prompt

router = APIRouter()


class ChunkIn(BaseModel):
    kimlik: str = Field(max_length=80)
    kaynak: str = Field(max_length=80)
    baslik: str = Field(max_length=300)
    metin: str = Field(max_length=20_000)


class TurnIn(BaseModel):
    soru: str = Field(max_length=1_000)
    cevap: str = Field(max_length=4_000)


class ChatRequest(BaseModel):
    soru: str = Field(min_length=1, max_length=1_000)
    parcalar: list[ChunkIn] = Field(max_length=400)
    gecmis: list[TurnIn] = Field(default_factory=list, max_length=4)
    bugun: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")


def _provider() -> VisionProvider:
    from denetim.api import provider_dependency  # aynı sağlayıcı seçimi (VISION_PROVIDER)

    return provider_dependency()


@router.post("/sohbet", dependencies=[Depends(require_api_key)])
def answer(request: ChatRequest, provider: VisionProvider = Depends(_provider)) -> dict:
    prompt = build_chat_prompt(
        request.soru,
        [Chunk(c.kimlik, c.kaynak, c.baslik, c.metin) for c in request.parcalar],
        [Turn(t.soru, t.cevap) for t in request.gecmis],
        request.bugun,
    )
    try:
        reading = provider.answer_question(prompt)
    except ProviderBusyError as exc:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    known = {c.kimlik for c in request.parcalar}
    calc = reading.calculation
    return {
        "tur": reading.kind,
        "cevap": reading.answer,
        # Gönderilmeyen bir kimlik modelin uydurmasıdır; atılır.
        "kaynaklar": [s for s in dict.fromkeys(reading.sources) if s in known],
        "hesap": {"baslangic": calc.start, "cumartesi": calc.saturday} if calc else None,
        "model": {"saglayici": provider.name, "model": getattr(provider, "chat_model", provider.model), "istem_surumu": CHAT_PROMPT_VERSION},
    }
