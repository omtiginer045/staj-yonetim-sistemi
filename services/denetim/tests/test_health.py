from fastapi.testclient import TestClient

from denetim.main import app


def test_health_is_public_and_reports_ok():
    client = TestClient(app)

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
