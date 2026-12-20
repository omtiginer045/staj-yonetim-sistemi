"""Gemini sağlayıcısı: gerçek API yerine sahte istemciyle (kota harcamaz)."""

import pytest
from google.genai import errors, types

from denetim.model import get_provider
from denetim.model.gemini import GeminiProvider
from denetim.model.istem import EXTRACTION_PROMPT, JUDGE_PROMPT
from denetim.model.karar import Ek1Judgement
from denetim.model.okuma import Ek1Reading, StampReading, to_fields
from denetim.model.saglayici import ProviderBusyError, ProviderError

READING = Ek1Reading(
    student_number="202313709901",
    student_name="Elif Yıldırım",
    company_phones=["0266 000 12 34"],
    company_stamp=StampReading(present=False),
    authority_stamp=StampReading(present=True, text="Kurgu Yazılım A.Ş.\nTel: 0266 000 12 34"),
)


class FakeResponse:
    def __init__(self, reading):
        self.parsed = reading
        self.text = reading.model_dump_json()


class FakeModels:
    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.calls = []

    def generate_content(self, *, model, contents, config):
        self.calls.append({"model": model, "contents": contents, "config": config})
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome


class FakeClient:
    def __init__(self, outcomes):
        self.models = FakeModels(outcomes)


def _error(code: int, status: str, details=None) -> errors.APIError:
    body = {"error": {"code": code, "message": "deneme", "status": status}}
    if details:
        body["error"]["details"] = details
    return errors.APIError(code, body)


def _provider(outcomes, sleeps):
    client = FakeClient(outcomes)
    provider = GeminiProvider(api_key="sahte", model="gemini-deneme", client=client, sleep=sleeps.append)
    return provider, client


def test_sends_pages_prompt_and_schema():
    provider, client = _provider([FakeResponse(READING)], [])
    result = provider.extract_fields([b"png-1", b"png-2"])
    assert result == READING
    call = client.models.calls[0]
    assert call["model"] == "gemini-deneme"
    images = [part for part in call["contents"] if isinstance(part, types.Part)]
    assert [image.inline_data.data for image in images] == [b"png-1", b"png-2"]
    assert all(image.inline_data.mime_type == "image/jpeg" for image in images)
    assert EXTRACTION_PROMPT in call["contents"]
    assert call["config"].response_mime_type == "application/json"
    assert call["config"].response_schema is Ek1Reading
    assert call["config"].thinking_config.thinking_level == "LOW"


def test_judge_sends_judge_prompt_and_schema():
    from tests.sahte import perfect_judgement

    judgement = perfect_judgement("ek1_01.pdf")
    provider, client = _provider([FakeResponse(judgement)], [])
    assert provider.judge([b"jpeg"]) == judgement
    call = client.models.calls[0]
    assert JUDGE_PROMPT in call["contents"] and EXTRACTION_PROMPT not in call["contents"]
    assert call["config"].response_schema is Ek1Judgement


def test_judge_retries_when_busy():
    from tests.sahte import perfect_judgement

    sleeps = []
    judgement = perfect_judgement("ek1_06.pdf")
    provider, client = _provider([_error(503, "UNAVAILABLE"), FakeResponse(judgement)], sleeps)
    assert provider.judge([b"jpeg"]) == judgement
    assert len(client.models.calls) == 2 and len(sleeps) == 1


def test_judge_marks_sends_captioned_png_crops():
    from denetim.model.istem import MARKS_PROMPT
    from denetim.model.karar import Ek1MarksJudgement
    from tests.sahte import perfect_marks

    marks = perfect_marks("ek1_09.pdf")
    provider, client = _provider([FakeResponse(marks)], [])
    assert provider.judge_marks({"authority_stamp": b"png-1", "authority_signature": b"png-2"}) == marks
    contents = client.models.calls[0]["contents"]
    assert contents[0].startswith("Görüntü: authority_stamp") and contents[2].startswith("Görüntü: authority_signature")
    assert [c.inline_data.data for c in contents if isinstance(c, types.Part)] == [b"png-1", b"png-2"]
    assert all(c.inline_data.mime_type == "image/png" for c in contents if isinstance(c, types.Part))
    assert contents[-1] == MARKS_PROMPT
    assert client.models.calls[0]["config"].response_schema is Ek1MarksJudgement


def test_parses_text_when_sdk_does_not():
    response = FakeResponse(READING)
    response.parsed = None
    provider, _ = _provider([response], [])
    assert provider.extract_fields([b"png"]) == READING


@pytest.mark.parametrize("code, status", [(503, "UNAVAILABLE"), (429, "RESOURCE_EXHAUSTED"), (500, "INTERNAL")])
def test_retries_when_busy(code, status):
    sleeps = []
    provider, client = _provider([_error(code, status), FakeResponse(READING)], sleeps)
    assert provider.extract_fields([b"png"]) == READING
    assert len(client.models.calls) == 2
    assert len(sleeps) == 1
    assert provider.last_attempts == 2


def test_uses_retry_delay_from_error():
    sleeps = []
    details = [{"@type": "type.googleapis.com/google.rpc.RetryInfo", "retryDelay": "31s"}]
    provider, _ = _provider([_error(429, "RESOURCE_EXHAUSTED", details), FakeResponse(READING)], sleeps)
    provider.extract_fields([b"png"])
    assert sleeps == [32.0]


def test_backoff_grows_and_gives_up():
    sleeps = []
    provider, client = _provider([_error(503, "UNAVAILABLE")] * 6, sleeps)
    with pytest.raises(ProviderBusyError):
        provider.extract_fields([b"png"])
    assert len(client.models.calls) == 6
    assert sleeps == sorted(sleeps) and len(sleeps) == 5


def test_client_error_is_not_retried():
    sleeps = []
    provider, client = _provider([_error(400, "INVALID_ARGUMENT")], sleeps)
    with pytest.raises(ProviderError) as info:
        provider.extract_fields([b"png"])
    assert not isinstance(info.value, ProviderBusyError)
    assert len(client.models.calls) == 1 and not sleeps


def test_unreadable_answer_is_an_error():
    response = FakeResponse(READING)
    response.parsed, response.text = None, "json değil"
    provider, _ = _provider([response], [])
    with pytest.raises(ProviderError):
        provider.extract_fields([b"png"])


def test_to_fields_maps_stamps_and_phones():
    fields = to_fields(READING)
    assert fields.student_number == "202313709901"
    assert fields.company_phones == ("0266 000 12 34",)
    assert not fields.company_stamp.present and fields.company_stamp.text is None
    assert fields.authority_stamp.present and "0266 000 12 34" in fields.authority_stamp.text


def test_to_fields_drops_text_of_absent_stamp():
    reading = READING.model_copy(update={"company_stamp": StampReading(present=False, text="hayalet")})
    assert to_fields(reading).company_stamp.text is None


def test_get_provider_reads_environment(monkeypatch):
    monkeypatch.setenv("VISION_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "sahte")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-deneme")
    monkeypatch.setenv("GEMINI_THINKING_LEVEL", "low")
    provider = get_provider()
    assert (provider.name, provider.model, provider.thinking_level) == ("gemini", "gemini-deneme", "LOW")
    assert "thinking=LOW" in provider.cache_tag


@pytest.mark.parametrize("missing", ["GEMINI_API_KEY", "GEMINI_MODEL"])
def test_get_provider_requires_settings(monkeypatch, missing):
    monkeypatch.setenv("VISION_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "sahte")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-deneme")
    monkeypatch.setenv(missing, "")
    with pytest.raises(ProviderError, match=missing):
        get_provider()


def test_get_provider_rejects_unknown(monkeypatch):
    monkeypatch.setenv("VISION_PROVIDER", "ollama")
    with pytest.raises(ProviderError, match="ollama"):
        get_provider()


def test_answer_question_sends_text_prompt_and_chat_schema():
    from denetim.sohbet.sema import ChatReading

    reading = ChatReading(sources=["adim-5"], kind="cevap", answer="Staj 20 iş günüdür.")
    provider, client = _provider([FakeResponse(reading)], [])
    assert provider.answer_question("istem") == reading
    call = client.models.calls[0]
    assert call["contents"] == ["istem"]
    assert call["config"].response_schema is ChatReading


def test_answer_question_waits_briefly_and_gives_up_after_two_attempts():
    sleeps = []
    details = [{"@type": "type.googleapis.com/google.rpc.RetryInfo", "retryDelay": "31s"}]
    provider, client = _provider([_error(429, "RESOURCE_EXHAUSTED", details)] * 2, sleeps)
    with pytest.raises(ProviderBusyError):
        provider.answer_question("istem")
    assert len(client.models.calls) == 2
    assert sleeps == [4.0]  # öğrenci bekliyor: Google 31 sn önerse de kısa beklenir
