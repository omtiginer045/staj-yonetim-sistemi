"""POST /sohbet ve istem kurma (sahte sağlayıcıyla; gerçek API'ye istek gitmez)."""

import pytest
from fastapi.testclient import TestClient

from denetim.auth import API_KEY_HEADER
from denetim.main import app
from denetim.model.saglayici import ProviderBusyError, ProviderError
from denetim.sohbet.api import _provider
from denetim.sohbet.istem import CHAT_PROMPT_VERSION, Chunk, Turn, build_chat_prompt
from denetim.sohbet.sema import Calculation, ChatReading

SECRET = "test-anahtari"
CHUNKS = [
    {"kimlik": "adim-5", "kaynak": "Bilgi Merkezi", "baslik": "5. adım: Tarihleri planla", "metin": "Tam 20 iş günü olmalı."},
    {"kimlik": "takvim-2025-26", "kaynak": "Akademik takvim", "baslik": "2025-26", "metin": "Güz yarıyılı 14.09.2026'da başlar."},
]


class FakeChatProvider:
    name, model = "sahte", "sahte-model"

    def __init__(self, reading=None, error=None):
        self.reading, self.error, self.prompts = reading, error, []

    def answer_question(self, prompt):
        self.prompts.append(prompt)
        if self.error:
            raise self.error
        return self.reading


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DENETIM_API_KEY", SECRET)
    yield TestClient(app)
    app.dependency_overrides.clear()


def ask(client, provider, **changes):
    app.dependency_overrides[_provider] = lambda: provider
    body = {"soru": "Staj kaç gün?", "parcalar": CHUNKS, "gecmis": [], "bugun": "2026-12-20"} | changes
    return client.post("/sohbet", json=body, headers={API_KEY_HEADER: SECRET})


def test_prompt_lists_chunks_history_today_and_question_last():
    prompt = build_chat_prompt(
        "Defter kaç sayfa?",
        [Chunk("adim-14", "Bilgi Merkezi", "14. adım", "Her iş günü için en az bir sayfa.")],
        [Turn("Staj kaç gün?", "20 iş günü.")],
        "2026-12-20",
    )
    assert "Bugünün tarihi: 2026-12-20" in prompt
    assert "[adim-14] Bilgi Merkezi · 14. adım\nHer iş günü için en az bir sayfa." in prompt
    assert "Öğrenci: Staj kaç gün?\nAsistan: 20 iş günü." in prompt
    assert prompt.rstrip().endswith("ÖĞRENCİNİN SORUSU\nDefter kaç sayfa?")
    # Başlıklar talimat metninde de geçer: bölümlerin yeri son geçişlerine göre.
    assert prompt.rindex("KAYNAKLAR") < prompt.rindex("ÖNCEKİ KONUŞMA") < prompt.rindex("ÖĞRENCİNİN SORUSU")


def test_prompt_without_history_has_no_history_section():
    assert "ÖNCEKİ KONUŞMA" not in build_chat_prompt("Soru?", [], [], "2026-12-20")


def test_requires_api_key(client):
    assert client.post("/sohbet", json={"soru": "x", "parcalar": [], "bugun": "2026-12-20"}).status_code in (401, 403)


def test_returns_reading_and_drops_unknown_sources(client):
    provider = FakeChatProvider(ChatReading(sources=["adim-5", "uydurma", "adim-5"], kind="cevap", answer="Tam 20 iş günü."))
    response = ask(client, provider)
    assert response.status_code == 200
    assert response.json() == {
        "tur": "cevap",
        "cevap": "Tam 20 iş günü.",
        "kaynaklar": ["adim-5"],
        "hesap": None,
        "model": {"saglayici": "sahte", "model": "sahte-model", "istem_surumu": CHAT_PROMPT_VERSION},
    }
    assert "[takvim-2025-26] Akademik takvim · 2025-26" in provider.prompts[0]


def test_returns_calculation_request(client):
    reading = ChatReading(sources=[], kind="tarih_hesabi", calculation=Calculation(start="2026-07-15", saturday=False))
    body = ask(client, FakeChatProvider(reading), soru="15 Temmuz'da başlarsam ne zaman biter?").json()
    assert body["tur"] == "tarih_hesabi"
    assert body["hesap"] == {"baslangic": "2026-07-15", "cumartesi": False}


def test_history_is_sent(client):
    provider = FakeChatProvider(ChatReading(sources=[], kind="konu_disi"))
    ask(client, provider, gecmis=[{"soru": "Önceki?", "cevap": "Önceki cevap."}])
    assert "Öğrenci: Önceki?\nAsistan: Önceki cevap." in provider.prompts[0]


@pytest.mark.parametrize(("error", "code"), [(ProviderBusyError("meşgul"), 503), (ProviderError("bozuk"), 502)])
def test_provider_errors(client, error, code):
    assert ask(client, FakeChatProvider(error=error)).status_code == code


@pytest.mark.parametrize("changes", [{"soru": ""}, {"soru": "x" * 1001}, {"bugun": "20.12.2026"}, {"gecmis": [{"soru": "a", "cevap": "b"}] * 5}])
def test_rejects_invalid_requests(client, changes):
    assert ask(client, FakeChatProvider(ChatReading(sources=[], kind="konu_disi")), **changes).status_code == 422


def test_response_names_the_chat_model_when_it_differs(monkeypatch):
    """EVREN_CHAT_MODEL: kayıtta cevabı üreten model görünür, belge modeli değil."""
    from types import SimpleNamespace

    from fastapi.testclient import TestClient

    from denetim.main import app
    from denetim.sohbet.api import _provider
    from denetim.sohbet.sema import ChatReading

    monkeypatch.setenv("DENETIM_API_KEY", "k")
    reading = ChatReading.model_construct(kind="bilinmiyor", answer=None, sources=[], calculation=None)
    provider = SimpleNamespace(name="evren", model="gorsel", chat_model="sohbet", answer_question=lambda prompt: reading)
    app.dependency_overrides[_provider] = lambda: provider
    try:
        response = TestClient(app).post("/sohbet", headers={"X-API-Key": "k"}, json={"soru": "s", "parcalar": [], "bugun": "2026-12-24"})
    finally:
        app.dependency_overrides.clear()
    assert response.json()["model"]["model"] == "sohbet"


def test_talimat_kaynak_onceligi_komisyon_sayfasini_icerir():
    prompt = build_chat_prompt("Soru?", [], [], "2027-01-01")
    rule = prompt[prompt.index("5. Kaynaklar çelişirse"):prompt.index("6. Cevap Türkçe")]
    order = ["Sistem kuralları", "Bilgi Merkezi", "Komisyonun cevabı", "Komisyon sayfası", "El kitabı", "Yönerge"]
    positions = [rule.index(f'"{name}"') for name in order]
    assert positions == sorted(positions)
