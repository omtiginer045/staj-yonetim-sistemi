import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from denetim.auth import API_KEY_HEADER, require_api_key

SECRET = "test-anahtari"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DENETIM_API_KEY", SECRET)
    app = FastAPI()

    @app.get("/korumali", dependencies=[Depends(require_api_key)])
    def protected():
        return {"ok": True}

    return TestClient(app)


def test_correct_key_is_accepted(client):
    response = client.get("/korumali", headers={API_KEY_HEADER: SECRET})

    assert response.status_code == 200


def test_missing_key_is_rejected(client):
    response = client.get("/korumali")

    assert response.status_code == 401


def test_wrong_key_is_rejected(client):
    response = client.get("/korumali", headers={API_KEY_HEADER: "yanlis"})

    assert response.status_code == 401


def test_unconfigured_server_rejects_everything(client, monkeypatch):
    monkeypatch.delenv("DENETIM_API_KEY")

    response = client.get("/korumali", headers={API_KEY_HEADER: ""})

    assert response.status_code == 503
