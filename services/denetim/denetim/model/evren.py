"""EVREN sağlayıcısı (evren.ssyz.org.tr, Savunma Sanayii Başkanlığı): OpenAI uyumlu API, httpx2 ile doğrudan.

Kullanım şartları (sürüm 2, madde 4g) kişisel veri gönderilmesini yasaklar: gerçek öğrenci belgesi gönderilmez
(denetim/kilit.py). Talimatlar ve şemalar Gemini ile aynıdır.
"""

import base64
import time
from collections.abc import Callable

import httpx2
from pydantic import BaseModel, ValidationError

from denetim.defter.istem import LOGBOOK_MARKS_PROMPT, LOGBOOK_PROMPT
from denetim.defter.sema import LogbookMarks, LogbookReading, PageMarks
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion
from denetim.model.istem import EXTRACTION_PROMPT, MARKS_PROMPT, build_judge_prompt
from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement
from denetim.model.okuma import Ek1Reading
from denetim.model.saglayici import MARK_CAPTIONS, ProviderBusyError, ProviderError
from denetim.pdf.sayfalar import IMAGE_MIME_TYPE
from denetim.sohbet.sema import ChatReading

BUSY_CODES = {408, 429, 500, 502, 503, 504}
MAX_ATTEMPTS = 4
BASE_DELAY_SECONDS = 5.0
MAX_DELAY_SECONDS = 60.0
TIMEOUT_SECONDS = 120.0
MAX_OUTPUT_TOKENS = 4_000  # form okuması ~1.000 token; takılıp uzayan cevap erken kesilir
LOGBOOK_GROUP = 5  # defter sayfaları gruplar halinde: 22 sayfa birden gönderilince çoğu atlandı
# Chatbot: öğrenci cevabı bekliyor (gemini.py ile aynı davranış).
CHAT_ATTEMPTS = 2
CHAT_MAX_DELAY_SECONDS = 4.0


def _text(text: str) -> dict:
    return {"type": "text", "text": text}


def _image(data: bytes, mime_type: str = IMAGE_MIME_TYPE) -> dict:
    return {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{base64.b64encode(data).decode('ascii')}"}}


def _numbered(pages: dict[int, bytes]) -> list[dict]:
    return [part for number, jpeg in pages.items() for part in (_text(f"Sayfa {number}"), _image(jpeg))]


def _strict_schema(schema: type[BaseModel]) -> dict:
    """Bütün alanlar zorunlu: zorunlu olmayanı model hiç yazmıyor, alan boş sanılıyor. Boş hücre null yazılır."""
    result = schema.model_json_schema()
    for part in (result, *result.get("$defs", {}).values()):
        if "properties" in part:
            part["required"] = list(part["properties"])
            part["additionalProperties"] = False
            for field in part["properties"].values():
                field.pop("default", None)
    if schema is ChatReading:  # null yazılabilince model tarih hesabında başlangıcı atlıyor
        result["properties"]["calculation"] = {"$ref": "#/$defs/Calculation"}
    return result


def _retry_after(response: httpx2.Response | None) -> float | None:
    try:
        return max(0.0, float(response.headers["Retry-After"])) if response is not None else None
    except (KeyError, ValueError):
        return None


def _error_text(response: httpx2.Response) -> str:
    try:
        error = response.json()["error"]
        return f"{response.status_code} {error.get('code')}: {str(error.get('message'))[:200]}"
    except (ValueError, KeyError, TypeError, AttributeError):
        return str(response.status_code)


class EvrenProvider:
    name = "evren"

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str,
        model: str,
        chat_model: str | None = None,
        client: httpx2.Client | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ):
        self.model = model
        self.chat_model = chat_model or model
        self.cache_tag = f"thinking=off;schema=strict;image={IMAGE_MIME_TYPE}"
        self._url = f"{base_url.rstrip('/')}/chat/completions"
        self._headers = {"Authorization": f"Bearer {api_key}"}
        self._client = client or httpx2.Client(timeout=TIMEOUT_SECONDS)
        self._sleep = sleep
        self.last_attempts = 0

    def extract_fields(self, pages: list[bytes]) -> Ek1Reading:
        return self._structured([*map(_image, pages), _text(EXTRACTION_PROMPT)], Ek1Reading)

    def judge(self, pages: list[bytes], header_versions: tuple[HeaderVersion, ...] = DEFAULT_HEADER_VERSIONS) -> Ek1Judgement:
        judgement = self._structured([*map(_image, pages), _text(build_judge_prompt(header_versions))], Ek1Judgement)
        if self.model.startswith("qwen3-vl"):  # talimata rağmen [xmin, ymin, xmax, ymax] döndürür
            for mark in (judgement.authority_stamp, judgement.authority_signature, judgement.student_signature):
                if mark.box_2d and len(mark.box_2d) == 4:
                    x0, y0, x1, y1 = mark.box_2d
                    mark.box_2d = [y0, x0, y1, x1]
        return judgement

    def judge_marks(self, crops: dict[str, bytes]) -> Ek1MarksJudgement:
        content: list[dict] = []
        for kind, png in crops.items():
            content += [_text(f"Görüntü: {kind} ({MARK_CAPTIONS[kind]})"), _image(png, "image/png")]
        return self._structured([*content, _text(MARKS_PROMPT)], Ek1MarksJudgement)

    def review_logbook(self, pages: list[bytes]) -> LogbookReading:
        parts: list[LogbookReading] = []
        for start in range(0, len(pages), LOGBOOK_GROUP):
            group = dict(enumerate(pages[start : start + LOGBOOK_GROUP], start + 1))
            part = self._structured([*_numbered(group), _text(LOGBOOK_PROMPT)], LogbookReading)
            if len(part.pages) == len(group):  # model grubu 1'den sayabiliyor: sıra esas
                for number, page in zip(group, part.pages, strict=True):
                    page.page = number
            part.pages = [p for p in part.pages if p.page in group]
            parts.append(part)
        return LogbookReading(
            pages=[p for part in parts for p in part.pages],
            overall_summary=" ".join(part.overall_summary for part in parts),
            technologies=list(dict.fromkeys(t for part in parts for t in part.technologies)),
            last_page=parts[-1].last_page,
        )

    def judge_logbook_marks(self, crops: dict[int, bytes]) -> LogbookMarks:
        items = list(crops.items())
        marks: list[PageMarks] = []
        for start in range(0, len(items), LOGBOOK_GROUP):
            group = dict(items[start : start + LOGBOOK_GROUP])
            part = self._structured([*_numbered(group), _text(LOGBOOK_MARKS_PROMPT)], LogbookMarks)
            marks += [m for m in part.pages if m.page in group]
        return LogbookMarks(pages=marks)

    def answer_question(self, prompt: str) -> ChatReading:
        return self._structured([_text(prompt)], ChatReading, model=self.chat_model, attempts=CHAT_ATTEMPTS, max_delay=CHAT_MAX_DELAY_SECONDS)

    def _structured[T: BaseModel](
        self, content: list[dict], schema: type[T], *, model: str | None = None, attempts: int = MAX_ATTEMPTS,
        max_delay: float = MAX_DELAY_SECONDS,
    ) -> T:
        model = model or self.model
        body = {
            "model": model,
            "messages": [{"role": "user", "content": content}],
            "temperature": 0,
            "max_tokens": MAX_OUTPUT_TOKENS,
            "response_format": {"type": "json_schema", "json_schema": {"name": schema.__name__, "strict": True, "schema": _strict_schema(schema)}},
        }
        if not model.startswith("qwen3-vl"):  # qwen3-vl'de düşünme modu yok
            body["thinking"] = False
        problem: ValidationError | None = None
        for _ in range(2):  # yarıda kesilen ya da şemaya uymayan cevap bir kez daha istenir
            choice = self._post(body, attempts, max_delay)
            truncated = choice.get("finish_reason") == "length"
            try:
                return schema.model_validate_json(choice["message"]["content"] or "")
            except ValidationError as exc:
                problem = exc
        raise ProviderError("EVREN cevabı çıktı sınırında yarıda kesildi." if truncated else "EVREN cevabı beklenen JSON biçiminde değil.") from problem

    def _post(self, body: dict, max_attempts: int, max_delay: float) -> dict:
        for attempt in range(1, max_attempts + 1):
            self.last_attempts = attempt
            response = None
            try:
                response = self._client.post(self._url, headers=self._headers, json=body)
            except httpx2.TransportError as exc:  # zaman aşımı ve bağlantı hataları
                reason = type(exc).__name__
            else:
                if response.is_success:
                    try:
                        return response.json()["choices"][0]
                    except (ValueError, KeyError, IndexError, TypeError) as exc:
                        raise ProviderError("EVREN beklenmeyen bir cevap döndürdü.") from exc
                reason = _error_text(response)
                if response.status_code not in BUSY_CODES:
                    raise ProviderError(f"EVREN isteği reddetti ({reason})")
            if attempt == max_attempts:
                raise ProviderBusyError(f"EVREN {max_attempts} denemede cevap vermedi ({reason}).")
            delay = _retry_after(response)
            self._sleep(min(BASE_DELAY_SECONDS * 2 ** (attempt - 1) if delay is None else delay, max_delay))
        raise AssertionError("ulaşılamaz")
