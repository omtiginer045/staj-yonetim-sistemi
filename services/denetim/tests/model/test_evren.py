"""EVREN sağlayıcısı (FO-06): istek biçimi, hatalar ve ayarla seçim. Gerçek modele istek gitmez."""

import base64
import json

import httpx2
import pytest

from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS
from denetim.model import get_provider
from denetim.model.evren import CHAT_ATTEMPTS, MAX_ATTEMPTS, EvrenProvider
from denetim.model.istem import EXTRACTION_PROMPT, JUDGE_PROMPT, MARKS_PROMPT
from denetim.model.karar import Ek1Judgement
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


def by_schema(answers):
    """İstekler aynı anda gidebildiği için cevap sıraya göre değil, istenen alanlara göre seçilir."""
    requests = []

    def handle(request):
        requests.append(request)
        fields = body(request)["response_format"]["json_schema"]["schema"]["properties"]
        return ok(json.dumps({name: answers[name] for name in fields}))

    client = httpx2.Client(transport=httpx2.MockTransport(handle))
    return EvrenProvider(api_key=KEY, base_url="https://evren.test/v1", model="gorsel-model", client=client), requests


def asked_fields(request):
    return list(body(request)["response_format"]["json_schema"]["schema"]["properties"])


def test_reading_asks_fields_in_the_order_of_the_form_rows():
    """Firma tablosunda iki sütun yan yana; alanlar satır sırasıyla sorulmayınca model komşu hücreyi okuyor (25.12.2026)."""
    provider, requests, _ = make([ok(READING)])
    provider.extract_fields([b"x"])
    fields = asked_fields(requests[0])
    assert sorted(fields) == sorted(Ek1Reading.model_fields)
    assert fields[:3] == ["tc_number", "student_name", "student_number"]
    company = ["company_name", "abroad", "company_activity", "start_date", "company_phones", "end_date", "internship_days", "company_email"]
    assert [f for f in fields if f in company] == company


def test_employee_count_is_asked_again_on_its_own():
    """Birlikte sorulunca bu hücre gün sayısıyla karışıyor. Ana soru tam kalır: kısaltılınca madde 25 hiç hata yakalamadı."""
    judgement = perfect_judgement("ek1_01.pdf")
    confused = judgement.model_copy(deep=True)
    confused.employee_count.passed = False
    requests = []

    def handle(request):
        requests.append(request)
        return ok(judgement if len(asked_fields(request)) == 1 else confused)

    client = httpx2.Client(transport=httpx2.MockTransport(handle))
    provider = EvrenProvider(api_key=KEY, base_url="https://evren.test/v1", model="gorsel-model", client=client)
    assert provider.judge([b"x"], DEFAULT_HEADER_VERSIONS) == judgement
    assert sorted(map(asked_fields, requests), key=len) == [["employee_count"], list(Ek1Judgement.model_fields)]
    assert all(body(r)["messages"][0]["content"][-1]["text"] == JUDGE_PROMPT for r in requests)


def test_each_mark_is_asked_separately_with_its_own_png():
    """Kaşe ve imza kesitleri tek istekte gidince model "imza yok, yalnızca kaşe var" diyordu (24.12.2026)."""
    marks = perfect_marks("ek1_01.pdf")
    provider, requests = by_schema(marks.model_dump())
    kinds = ["authority_stamp", "authority_signature", "student_signature"]
    assert provider.judge_marks({kind: kind.encode() for kind in kinds}) == marks
    assert sorted(asked_fields(r) for r in requests) == sorted([k] for k in kinds * 2)  # iki cevap aynıysa üçüncü sorulmaz
    for request in requests:
        [kind], parts = asked_fields(request), body(request)["messages"][0]["content"]
        assert len(parts) == 3 and parts[0]["text"].startswith(f"Görüntü: {kind}")
        assert parts[1]["image_url"]["url"] == "data:image/png;base64," + base64.b64encode(kind.encode()).decode()
        assert parts[2]["text"] == MARKS_PROMPT
        assert body(request)["max_tokens"] == 1_000  # kısa cevap; takılan erken kesilip yeniden sorulur (FO-07)


@pytest.mark.parametrize("answers, clean", [([True, False, True], True), ([False, True, False], False), ([False, False], False), ([True, True], True)])
def test_mark_is_decided_by_majority(answers, clean):
    """Model aynı kesite farklı cevaplar veriyor (25.12.2026): iki cevap ayrışırsa üçüncüsü belirler, iki yönde de."""
    good = perfect_marks("ek1_01.pdf").authority_signature
    bad = good.model_copy(update={"visible": False, "wet": False})
    provider, requests, _ = make([ok(json.dumps({"authority_signature": (good if a else bad).model_dump()})) for a in answers])
    result = provider.judge_marks({"authority_signature": b"png"})
    assert result.authority_signature == (good if clean else bad)
    assert len(requests) == len(answers)


def test_marks_without_a_crop_stay_empty():
    marks = perfect_marks("ek1_01.pdf")
    provider, _ = by_schema(marks.model_dump())
    result = provider.judge_marks({"authority_stamp": b"png"})
    assert (result.authority_stamp, result.authority_signature) == (marks.authority_stamp, None)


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


def test_invalid_json_is_asked_at_most_three_times():
    provider, requests, _ = make([ok("{bozuk"), ok("{bozuk"), ok(READING)])
    assert provider.extract_fields([b"x"]) == READING
    provider, requests, _ = make([ok("{bozuk")] * 3)
    with pytest.raises(ProviderError):
        provider.extract_fields([b"x"])
    assert len(requests) == 3


def test_answer_is_cut_at_the_first_tab():
    """Model JSON'un ortasında durmadan boşluk ve sekme yazabiliyor; geçerli JSON'da ham sekme olmaz (25.12.2026)."""
    provider, requests, _ = make([ok('{"student_number": \n  '), ok(READING)])
    assert provider.extract_fields([b"x"]) == READING
    assert all(body(r)["stop"] == ["\t"] for r in requests)


def test_reasons_have_a_length_limit():
    """Model gerekçede takılıp cevabı çıktı sınırına kadar uzatıyor, belge okunamıyordu (25.12.2026)."""
    provider, requests = by_schema(perfect_judgement("ek1_01.pdf").model_dump())
    provider.judge([b"x"])
    for request in requests:
        parts = body(request)["response_format"]["json_schema"]["schema"]["$defs"].values()
        reasons = [p["properties"]["reason"] for p in parts if "reason" in p["properties"]]
        assert reasons and all(reason["maxLength"] == 600 for reason in reasons)


def test_truncated_answer_is_asked_again():
    provider, requests, _ = make([ok('{"yarım', finish="length"), ok(READING)])
    assert provider.extract_fields([b"x"]) == READING
    assert [body(r)["temperature"] for r in requests] == [0, 0.3]  # aynı istek aynı yerde takılıyor
    assert body(requests[0])["max_tokens"] == 4_000  # form okuması kısadır; uzayıp giden cevap FO-07'yi aşmasın
    provider, _, _ = make([ok('{"yarım', finish="length")] * 3)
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
    provider, _ = by_schema(judgement.model_dump())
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
