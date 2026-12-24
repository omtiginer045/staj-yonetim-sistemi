"""Gemini sağlayıcısı (Google AI Studio, google-genai SDK)."""

import re
import time
from collections.abc import Callable

from google import genai
from google.genai import errors, types
from pydantic import BaseModel, ValidationError

from denetim.defter.istem import LOGBOOK_MARKS_PROMPT, LOGBOOK_PROMPT
from denetim.defter.sema import LogbookMarks, LogbookReading
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion
from denetim.model.istem import EXTRACTION_PROMPT, MARKS_PROMPT, build_judge_prompt
from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement
from denetim.model.okuma import Ek1Reading
from denetim.model.saglayici import ProviderBusyError, ProviderError
from denetim.model.saglayici import MARK_CAPTIONS
from denetim.pdf.sayfalar import IMAGE_MIME_TYPE
from denetim.sohbet.sema import ChatReading

DEFAULT_THINKING_LEVEL = "LOW"  # alanları okumak için uzun düşünme gerekmez; süreyi kısaltır (FO-07). gemini-3.8-flash MINIMAL desteklemiyor.
BUSY_CODES = {429, 500, 503, 504}  # istek sınırı ya da geçici yoğunluk: bekleyip yeniden dene
MAX_ATTEMPTS = 6
BASE_DELAY_SECONDS = 10.0
MAX_DELAY_SECONDS = 120.0
# Chatbot: öğrenci cevabı bekliyor; bir kez kısa bekleyip yeniden denenir, olmazsa "şu an yoğun".
CHAT_ATTEMPTS = 2
CHAT_MAX_DELAY_SECONDS = 4.0


def _suggested_delay(error: errors.APIError) -> float | None:
    """Google hata cevabında önerilen bekleme süresi (ör. "retryDelay": "31s")."""
    body = error.details if isinstance(error.details, dict) else {}
    for detail in body.get("error", {}).get("details", []) or []:
        match = re.fullmatch(r"(\d+(?:\.\d+)?)s", str(detail.get("retryDelay", "")))
        if match:
            return float(match[1]) + 1.0
    return None


class GeminiProvider:
    name = "gemini"

    def __init__(
        self,
        *,
        api_key: str,
        model: str,
        thinking_level: str = DEFAULT_THINKING_LEVEL,
        client=None,
        sleep: Callable[[float], None] = time.sleep,
        max_attempts: int = MAX_ATTEMPTS,
    ):
        self.model = model
        self.thinking_level = thinking_level.upper()
        # Okumayı etkileyen ayarlar; değerlendirme önbelleğinin anahtarına girer.
        self.cache_tag = f"thinking={self.thinking_level};image={IMAGE_MIME_TYPE}"
        self._client = client or genai.Client(api_key=api_key)
        self._sleep = sleep
        self._max_attempts = max_attempts
        self.last_attempts = 0  # son istekte yapılan deneme sayısı (değerlendirme raporu için)

    def extract_fields(self, pages: list[bytes]) -> Ek1Reading:
        return self._structured(pages, EXTRACTION_PROMPT, Ek1Reading)

    def judge(self, pages: list[bytes], header_versions: tuple[HeaderVersion, ...] = DEFAULT_HEADER_VERSIONS) -> Ek1Judgement:
        return self._structured(pages, build_judge_prompt(header_versions), Ek1Judgement)

    def judge_marks(self, crops: dict[str, bytes]) -> Ek1MarksJudgement:
        contents: list = []
        for kind, png in crops.items():
            contents += [f"Görüntü: {kind} ({MARK_CAPTIONS[kind]})", types.Part.from_bytes(data=png, mime_type="image/png")]
        return self._structured_contents(contents + [MARKS_PROMPT], Ek1MarksJudgement)

    def review_logbook(self, pages: list[bytes]) -> LogbookReading:
        return self._structured(pages, LOGBOOK_PROMPT, LogbookReading)

    def judge_logbook_marks(self, crops: dict[int, bytes]) -> LogbookMarks:
        contents: list = []
        for number, jpeg in crops.items():
            contents += [f"Sayfa {number}", types.Part.from_bytes(data=jpeg, mime_type=IMAGE_MIME_TYPE)]
        return self._structured_contents(contents + [LOGBOOK_MARKS_PROMPT], LogbookMarks)

    def answer_question(self, prompt: str) -> ChatReading:
        return self._structured_contents([prompt], ChatReading, attempts=CHAT_ATTEMPTS, max_delay=CHAT_MAX_DELAY_SECONDS)

    def _structured[T: BaseModel](self, pages: list[bytes], prompt: str, schema: type[T]) -> T:
        contents = [types.Part.from_bytes(data=page, mime_type=IMAGE_MIME_TYPE) for page in pages] + [prompt]
        return self._structured_contents(contents, schema)

    def _structured_contents[T: BaseModel](
        self, contents: list, schema: type[T], *, attempts: int | None = None, max_delay: float = MAX_DELAY_SECONDS
    ) -> T:
        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=schema,
            thinking_config=types.ThinkingConfig(thinking_level=self.thinking_level),
        )
        response = self._generate(contents, config, attempts or self._max_attempts, max_delay)
        if isinstance(response.parsed, schema):
            return response.parsed
        try:
            return schema.model_validate_json(response.text or "")
        except ValidationError as exc:
            raise ProviderError("Gemini cevabı beklenen JSON biçiminde değil.") from exc

    def _generate(self, contents, config, max_attempts: int, max_delay: float):
        for attempt in range(1, max_attempts + 1):
            self.last_attempts = attempt
            try:
                return self._client.models.generate_content(model=self.model, contents=contents, config=config)
            except errors.APIError as exc:
                if exc.code not in BUSY_CODES:
                    raise ProviderError(f"Gemini isteği reddetti ({exc.code} {exc.status}): {exc.message}") from exc
                if attempt == max_attempts:
                    raise ProviderBusyError(
                        f"Gemini {max_attempts} denemede cevap vermedi ({exc.code} {exc.status})."
                    ) from exc
                delay = _suggested_delay(exc) or BASE_DELAY_SECONDS * 2 ** (attempt - 1)
                self._sleep(min(delay, max_delay))
        raise AssertionError("ulaşılamaz")
