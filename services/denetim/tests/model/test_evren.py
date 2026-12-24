"""EVREN sağlayıcısı (FO-06): istek biçimi, hatalar ve ayarla seçim. Gerçek modele istek gitmez."""

import base64
import json

import httpx2
import pytest

from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS
from denetim.model import get_provider
from denetim.model.evren import CHAT_ATTEMPTS, MAX_ATTEMPTS, EvrenProvider
from denetim.model.istem import EXTRACTION_PROMPT, JUDGE_PROMPT, MARKS_PROMPT
from denetim.model.okuma import Ek1Reading
from denetim.model.saglayici import ProviderBusyError, ProviderError
from tests.sahte import perfect_judgement, perfect_marks, perfect_reading

READING = perfect_reading("ek1_01.pdf")
KEY = "evren_llm_sahte"


def ok(content, finish="stop"):
    text = content if isinstance(content, str) else content.model_dump_json()
    return httpx2.Response(200, json={"choices": [{"message": {"content": text}, "finish_reason": finish}]})


def error(status, code="x", headers=None):
    return httpx2.Response(status, json={"error": {"message": "açıklama", "code": code}}, headers=headers or {})


def make(responses, **options):
    requests, sleeps, queue = [], [], list(responses)

    def handle(request):
        requests.append(request)
        response = queue.pop(0)
        if isinstance(response, Exception):
            raise response
        return response

    client = httpx2.Client(transport=httpx2.MockTransport(handle))
    provider = EvrenProvider(api_key=KEY, base_url="https://evren.test/v1", model="gorsel-model", client=client, sleep=sleeps.append, **options)
    return provider, requests, sleeps


def body(request):
    return json.loads(request.content)


def test_sends_images_prompt_and_schema():
    provider, requests, _ = make([ok(READING)])
    assert provider.extract_fields([b"jpeg-1", b"jpeg-2"]) == READING
    request, sent = requests[0], body(requests[0])
    assert str(request.url) == "https://evren.test/v1/chat/completions"
    assert request.headers["Authorization"] == f"Bearer {KEY}"
    parts = sent["messages"][0]["content"]
    images = [p["image_url"]["url"] for p in parts if p["type"] == "image_url"]
    assert images == ["data:image/jpeg;base64," + base64.b64encode(x).decode() for x in (b"jpeg-1", b"jpeg-2")]
    assert parts[-1] == {"type": "text", "text": EXTRACTION_PROMPT}
    assert sent["model"] == "gorsel-model" and sent["temperature"] == 0
    assert sent["response_format"]["type"] == "json_schema"
    schema = sent["response_format"]["json_schema"]["schema"]
    assert schema["properties"].keys() == Ek1Reading.model_fields.keys()


def test_every_field_is_required_so_the_model_cannot_skip_it():
    """Zorunlu olmayan alanı EVREN modelleri hiç yazmıyor, alan boş sanılıyordu (24.12.2026 ölçümü)."""
    provider, requests, _ = make([ok(READING)])
    provider.extract_fields([b"x"])
    schema = body(requests[0])["response_format"]["json_schema"]["schema"]
    for part in (schema, *schema["$defs"].values()):
        assert part["required"] == list(part["properties"])
        assert all("default" not in p for p in part["properties"].values())
    assert {"type": "null"} in schema["properties"]["student_number"]["anyOf"]  # boş hücre yine null yazılabilir


def test_judge_uses_header_versions_and_marks_are_captioned_png():
    judgement, marks = perfect_judgement("ek1_01.pdf"), perfect_marks("ek1_01.pdf")
    provider, requests, _ = make([ok(judgement), ok(marks)])
    assert provider.judge([b"x"], DEFAULT_HEADER_VERSIONS) == judgement
    assert provider.judge_marks({"authority_stamp": b"png"}) == marks
    assert body(requests[0])["messages"][0]["content"][-1]["text"] == JUDGE_PROMPT
    parts = body(requests[1])["messages"][0]["content"]
    assert parts[0]["text"].startswith("Görüntü: authority_stamp")
    assert parts[1]["image_url"]["url"].startswith("data:image/png;base64,")
    assert parts[-1]["text"] == MARKS_PROMPT


@pytest.mark.parametrize("first", [error(429), error(503), error(500), httpx2.ReadTimeout("yavaş"), httpx2.ConnectError("yok")])
def test_retries_when_busy(first):
    provider, requests, sleeps = make([first, ok(READING)])
    assert provider.extract_fields([b"x"]) == READING
    assert len(requests) == 2 and len(sleeps) == 1 and provider.last_attempts == 2


def test_uses_retry_after_header():
    provider, _, sleeps = make([error(429, headers={"Retry-After": "7"}), ok(READING)])
    provider.extract_fields([b"x"])
    assert sleeps == [7.0]


def test_gives_up_as_busy_and_chat_gives_up_sooner():
    provider, requests, _ = make([error(503)] * MAX_ATTEMPTS)
    with pytest.raises(ProviderBusyError):
        provider.extract_fields([b"x"])
    assert len(requests) == MAX_ATTEMPTS
    provider, requests, sleeps = make([error(503)] * CHAT_ATTEMPTS, chat_model="sohbet-modeli")
    with pytest.raises(ProviderBusyError):
        provider.answer_question("soru")
    assert len(requests) == CHAT_ATTEMPTS and max(sleeps) <= 4
    assert body(requests[0])["model"] == "sohbet-modeli"


@pytest.mark.parametrize("status, code", [(401, "invalid_api_key"), (402, "insufficient_credits"), (403, "terms_not_accepted")])
def test_rejection_is_not_retried_and_names_the_reason_without_the_key(status, code):
    provider, requests, _ = make([error(status, code)])
    with pytest.raises(ProviderError) as info:
        provider.extract_fields([b"x"])
    assert not isinstance(info.value, ProviderBusyError)
    assert code in str(info.value) and KEY not in str(info.value)
    assert len(requests) == 1


def test_invalid_json_is_asked_once_more():
    provider, requests, _ = make([ok("{bozuk"), ok(READING)])
    assert provider.extract_fields([b"x"]) == READING
    provider, requests, _ = make([ok("{bozuk"), ok("{bozuk")])
    with pytest.raises(ProviderError):
        provider.extract_fields([b"x"])
    assert len(requests) == 2


def test_truncated_answer_is_asked_once_more():
    provider, requests, _ = make([ok('{"yarım', finish="length"), ok(READING)])
    assert provider.extract_fields([b"x"]) == READING
    assert body(requests[0])["max_tokens"] == 4_000  # form okuması kısadır; uzayıp giden cevap FO-07'yi aşmasın
    provider, _, _ = make([ok('{"yarım', finish="length")] * 2)
    with pytest.raises(ProviderError, match="yarıda"):
        provider.extract_fields([b"x"])


def test_provider_is_selected_by_settings_only(monkeypatch):
    """Kabul kriteri 8."""
    for name, value in {"VISION_PROVIDER": "evren", "EVREN_API_KEY": KEY, "EVREN_BASE_URL": "https://evren.test/v1", "EVREN_MODEL": "m"}.items():
        monkeypatch.setenv(name, value)
    provider = get_provider()
    assert (provider.name, provider.model) == ("evren", "m")
    monkeypatch.setenv("EVREN_API_KEY", "")
    with pytest.raises(ProviderError, match="EVREN_API_KEY"):
        get_provider()


@pytest.mark.parametrize("model, expected", [("qwen3-vl-30b", [514, 650, 574, 940]), ("gemma-4-31b", [650, 514, 940, 574])])
def test_qwen_boxes_are_converted_to_y_first(model, expected):
    """qwen3-vl talimata rağmen [xmin, ymin, xmax, ymax] döndürür (gerçek cevap, 24.12.2026)."""
    judgement = perfect_judgement("ek1_01.pdf")
    judgement.authority_stamp.box_2d = [650, 514, 940, 574]
    provider, _, _ = make([ok(judgement)])
    provider.model = model
    result = provider.judge([b"x"])
    assert result.authority_stamp.box_2d == expected


def reading_part(numbers, *, link=None):
    from denetim.defter.sema import LastPage, LogbookPage, LogbookReading

    return LogbookReading(
        pages=[LogbookPage(page=n, page_type="gunluk") for n in numbers], overall_summary=f"Özet {numbers[0]}.",
        technologies=["Python", f"Araç {len(numbers)}"], last_page=LastPage(video_link=link, qr_observation="g", qr_present=link is not None),
    )


def test_logbook_is_sent_in_small_numbered_groups_and_merged():
    """22 sayfa birden gönderilince qwen3-vl yalnızca son 6 sayfayı listeledi (24.12.2026 ölçümü)."""
    # İkinci grupta model sayfaları 1'den saymış: sıra esas alınır.
    provider, requests, _ = make([ok(reading_part([1, 2, 3, 4, 5], link="yanlis")), ok(reading_part([1, 2], link="https://v"))])
    result = provider.review_logbook([b"x"] * 7)
    assert [p.page for p in result.pages] == [1, 2, 3, 4, 5, 6, 7]
    assert result.last_page.video_link == "https://v"  # yalnızca son gruptan
    assert result.overall_summary == "Özet 1. Özet 1."
    assert result.technologies == ["Python", "Araç 5", "Araç 2"]
    second = [p.get("text") for p in body(requests[1])["messages"][0]["content"]]
    assert second[:4] == ["Sayfa 6", None, "Sayfa 7", None]


def test_logbook_page_the_model_skipped_stays_missing():
    provider, _, _ = make([ok(reading_part([1, 3, 9]))])
    assert [p.page for p in provider.review_logbook([b"x"] * 4).pages] == [1, 3]


def test_logbook_marks_are_sent_in_groups():
    from denetim.defter.sema import LogbookMarks, PageMarks

    part = lambda numbers: LogbookMarks(pages=[PageMarks(page=n, observation="g", signature_present=True, stamp_present=True) for n in numbers])
    provider, requests, _ = make([ok(part([2, 3, 4, 5, 6])), ok(part([7]))])
    assert [p.page for p in provider.judge_logbook_marks({n: b"x" for n in range(2, 8)}).pages] == [2, 3, 4, 5, 6, 7]
    assert len(requests) == 2


def test_chat_must_always_fill_the_calculation_object():
    """Boş bırakılabilince model tarih hesabında başlangıcı yazmıyordu; kod nesneyi yalnızca tarih hesabında kullanır."""
    provider, requests, _ = make([ok('{"sources": [], "kind": "bilinmiyor", "answer": null, "calculation": {"start": null, "saturday": null}}')])
    assert provider.answer_question("soru").kind == "bilinmiyor"
    schema = body(requests[0])["response_format"]["json_schema"]["schema"]
    assert schema["properties"]["calculation"] == {"$ref": "#/$defs/Calculation"}
