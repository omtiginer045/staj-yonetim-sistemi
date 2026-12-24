"""Gerçek belge kilidi (KVKK): demo dışı belge, izin verilmemiş sağlayıcıya gönderilmez."""

import base64

import pytest
from fastapi.testclient import TestClient

from denetim.api import provider_dependency
from denetim.auth import API_KEY_HEADER
from denetim.main import app
from tests.sahte import DOCS_BY_NAME, FakeProvider
from tests.test_api import payload


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DENETIM_API_KEY", "k")
    monkeypatch.delenv("REAL_DOCUMENT_PROVIDERS", raising=False)
    yield TestClient(app)
    app.dependency_overrides.clear()


def send(client, path, provider, **extra):
    app.dependency_overrides[provider_dependency] = lambda: provider
    if path == "/defter":
        from denetim.defter.api import _provider

        app.dependency_overrides[_provider] = lambda: provider
    pdf = DOCS_BY_NAME["ek1_01.pdf"].path.read_bytes()
    baglam = payload("ek1_01.pdf") if path == "/denetim" else {}
    return client.post(path, headers={API_KEY_HEADER: "k"}, json={"belge": base64.b64encode(pdf).decode(), "baglam": baglam, **extra})


@pytest.mark.parametrize("path", ["/denetim", "/defter"])
@pytest.mark.parametrize("extra", [{}, {"demo": False}])
def test_real_document_never_reaches_the_model(client, path, extra):
    provider = FakeProvider(["ek1_01.pdf"])
    assert send(client, path, provider, **extra).status_code == 451
    assert sum(provider.calls.values()) == 0


def test_demo_document_is_checked(client):
    assert send(client, "/denetim", FakeProvider(["ek1_01.pdf"]), demo=True).status_code == 200


def test_allowed_provider_checks_real_documents(client, monkeypatch):
    monkeypatch.setenv("REAL_DOCUMENT_PROVIDERS", "yerel, sahte")
    assert send(client, "/denetim", FakeProvider(["ek1_01.pdf"])).status_code == 200
    monkeypatch.setenv("REAL_DOCUMENT_PROVIDERS", "yerel")
    assert send(client, "/denetim", FakeProvider(["ek1_01.pdf"])).status_code == 451
