"""POST /denetim: web uygulamasının belge denetim isteği (gerçek modele istek gitmez)."""

import base64
import json

import pytest
from fastapi.testclient import TestClient

from denetim.api import context_from_payload, provider_dependency
from denetim.auth import API_KEY_HEADER
from denetim.degerlendirme.veri import CALENDAR_FILE
from denetim.main import app
from denetim.model.saglayici import ProviderBusyError
from tests.sahte import DOCS_BY_NAME, FakeProvider

SECRET = "test-anahtari"
CALENDAR = json.loads(CALENDAR_FILE.read_text(encoding="utf-8"))


def payload(name: str, **changes) -> dict:
    data = {
        "yukleme_zamani": DOCS_BY_NAME[name].upload_at.isoformat(),
        "takvim": CALENDAR,
        "bilinen_isaretler": [],
    }
    data.update(changes)
    return data


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DENETIM_API_KEY", SECRET)
    yield TestClient(app)
    app.dependency_overrides.clear()


def use_provider(provider) -> None:
    app.dependency_overrides[provider_dependency] = lambda: provider


def post(client, name: str, body: dict | None = None, *, pdf: bytes | None = None, key: str | None = SECRET):
    headers = {API_KEY_HEADER: key} if key else {}
    data = pdf if pdf is not None else DOCS_BY_NAME[name].path.read_bytes()
    return client.post(
        "/denetim",
        headers=headers,
        json={"belge": base64.b64encode(data).decode("ascii"), "demo": True, "baglam": body or payload(name)},
    )


def test_requires_api_key(client):
    use_provider(FakeProvider(["ek1_01.pdf"]))
    assert post(client, "ek1_01.pdf", key=None).status_code == 401


def test_clean_document_passes_every_item(client):
    use_provider(FakeProvider(["ek1_01.pdf"]))
    response = post(client, "ek1_01.pdf")

    assert response.status_code == 200
    body = response.json()
    assert body["belge_turu"] == "EK-1"
    assert body["kural_seti_tanimli"] is True
    assert {m["sonuc"] for m in body["maddeler"]} == {"dogru"}
    assert body["okunan_alanlar"]["baslangic"] == "2026-08-03"
    assert body["okunan_alanlar"]["bitis"] == "2026-08-28"
    assert body["okunan_alanlar"]["ogrenci_no"] == "202313709901"
    assert body["model"] == {"saglayici": "sahte", "model": "sahte-model", "istem_surumleri": {"cikarim": "1", "karar": "2", "isaret": "1"}}


def test_unreadable_pdf_is_422(client):
    use_provider(FakeProvider(["ek1_01.pdf"]))
    response = post(client, "ek1_01.pdf", pdf=b"bu bir PDF degil")

    assert response.status_code == 422


def test_busy_provider_is_503(client):
    use_provider(FakeProvider(["ek1_01.pdf"], judgements={"ek1_01.pdf": ProviderBusyError("kota doldu")}))
    response = post(client, "ek1_01.pdf")

    assert response.status_code == 503


def test_invalid_base64_is_422(client):
    use_provider(FakeProvider(["ek1_01.pdf"]))
    response = client.post("/denetim", headers={API_KEY_HEADER: SECRET}, json={"belge": "%%%", "demo": True, "baglam": payload("ek1_01.pdf")})

    assert response.status_code == 422


def test_bad_context_is_422(client):
    use_provider(FakeProvider(["ek1_01.pdf"]))
    response = post(client, "ek1_01.pdf", {"yukleme_zamani": "2026-06-20T10:00:00"})  # saat dilimi yok

    assert response.status_code == 422


def test_context_from_payload_reads_calendar_and_known_marks():
    context = context_from_payload(
        payload("ek1_01.pdf", bilinen_isaretler=[{"belge": "onceki", "tur": "authority_stamp", "dhash": "a" * 64}])
    )

    assert context.uploaded_at.isoformat() == "2026-06-20T10:00:00+03:00"
    assert context.calendar.year_for_summer(2026) is not None
    assert context.known_marks[0].document == "onceki"
    assert context.known_marks[0].kind == "authority_stamp"


def test_internal_value_error_is_not_reported_as_unreadable_pdf(client):
    # Bir doğrulayıcıdaki hata "dosya bozuk" (422) diye bildirilmemeli: öğrenci sağlam PDF'i yeniden yüklemeye yönlendirilir.
    use_provider(FakeProvider(["ek1_01.pdf"], judgements={"ek1_01.pdf": ValueError("beklenmeyen hata")}))
    with pytest.raises(ValueError):
        post(client, "ek1_01.pdf")


VERSIONS = [
    {"dokuman_no": "KDYS.FR.0296", "ilk_yayin": "19.03.2025", "revizyon_tarihi": None, "revizyon_no": "00", "sayfa_no": "1/1", "yururlukte": False},
    {"dokuman_no": "KDYS.FR.0296", "ilk_yayin": "19.03.2025", "revizyon_tarihi": "08.07.2026", "revizyon_no": "01", "sayfa_no": "1/1", "yururlukte": True},
]


def test_form_versions_and_active_items_reach_the_check(client):
    """GR-81, GR-82: panelden gelen sürümler ve açık maddeler."""
    provider = FakeProvider(["ek1_01.pdf"])
    use_provider(provider)
    body = post(client, "ek1_01.pdf", payload("ek1_01.pdf", form_surumleri=VERSIONS, aktif_maddeler=[1, 25])).json()
    assert [m["madde"] for m in body["maddeler"]] == [0, 1, 25]
    assert [(v.revision_no, v.active) for v in provider.header_versions] == [("00", False), ("01", True)]


def test_at_least_one_active_form_version(client):
    use_provider(FakeProvider(["ek1_01.pdf"]))
    closed = [{**v, "yururlukte": False} for v in VERSIONS]
    assert post(client, "ek1_01.pdf", payload("ek1_01.pdf", form_surumleri=closed)).status_code == 422
