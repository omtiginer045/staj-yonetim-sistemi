"""Defter denetimi (GR-41, GR-42): kod kararları, sayfa özetleri ve POST /defter (gerçek modele istek gitmez).

Beklenen sonuçlar test-data/defter/etiketler.csv'dedir (python -m test_seti.defter).
"""

import base64
import csv

import pytest
from fastapi.testclient import TestClient

from denetim.defter.api import _provider
from denetim.defter.karar import duplicate_pairs, evaluate, normalize_link
from denetim.defter.sayfalar import MAX_LOGBOOK_PAGES, TooManyPagesError, open_logbook, page_hashes
from denetim.defter.sema import LastPage, LogbookMarks, LogbookPage, LogbookReading, PageMarks
from denetim.main import app
from denetim.model.saglayici import ProviderBusyError
from test_seti.defter import DOC_DIR, LOGBOOKS, OUT_DIR, VIDEO_LINK

SECRET = "test-anahtari"
LABELS = list(csv.DictReader(open(OUT_DIR / "etiketler.csv", encoding="utf-8")))


def perfect_reading(name: str) -> LogbookReading:
    """Defterin üretim tanımından "kusursuz" model gözlemi."""
    spec = next(s for s in LOGBOOKS if s.name == name)
    total = spec.days + 2
    pages = [LogbookPage(page=1, page_type="kapak")]
    pages += [LogbookPage(page=n, page_type="gunluk", date="03.08.2026", summary="iş") for n in range(2, total)]
    pages.append(LogbookPage(page=total, page_type="son_sayfa"))
    return LogbookReading(pages=pages, overall_summary="Özet.", technologies=["Python", "React"],
                          last_page=LastPage(video_link=VIDEO_LINK, qr_observation="karekod gözlemi", qr_present=spec.qr))


def perfect_marks(name: str) -> LogbookMarks:
    spec = next(s for s in LOGBOOKS if s.name == name)
    return LogbookMarks(pages=[
        PageMarks(page=n, observation="gözlem", signature_present=n not in spec.no_signature, stamp_present=n not in spec.no_stamp)
        for n in range(2, spec.days + 2)
    ])


def report_for(name: str, marks: LogbookMarks | None = None, **kwargs):
    doc = open_logbook((DOC_DIR / name).read_bytes())
    options = {"workdays": 20, "entered_link": VIDEO_LINK} | kwargs
    return evaluate(perfect_reading(name), marks or perfect_marks(name), doc.page_count, page_hashes(doc), **options)


# ── Kod kararları ────────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "a, b",
    [
        ("https://youtu.be/abc", "youtu.be/abc"),
        ("https://www.YouTube.com/watch?v=abc", "http://youtube.com/watch?v=abc"),
        ("https://youtu.be/abc/", "https://youtu.be/abc"),
        ("https://youtu.be/ abc", "https://youtu.be/abc"),
    ],
)
def test_normalized_links_match(a, b):
    assert normalize_link(a) == normalize_link(b)


def test_different_links_and_empty():
    assert normalize_link("https://youtu.be/abc") != normalize_link("https://youtu.be/abd")
    assert normalize_link("") is None and normalize_link(None) is None


@pytest.mark.parametrize("row", LABELS, ids=lambda r: f"{r['belge']}-{r['kontrol']}")
def test_labels(row):
    """Kusursuz gözlemle kod, etiketlerdeki sonucu ve sayfaları verir (kopya sayfa gerçek görüntüden)."""
    checks = {c.kod: c for c in report_for(row["belge"]).checks}
    check = checks[row["kontrol"]]
    assert check.sonuc == row["beklenen"], check.gerekce
    assert " ".join(str(n) for n in check.sayfalar) == row["sayfalar"]


def test_missing_signature_message_names_pages():
    checks = {c.kod: c for c in report_for("defter_02.pdf").checks}
    assert checks["imza"].gerekce == "İmzası olmayan sayfalar: 6, 13."
    assert checks["kase"].gerekce == "Kaşesi olmayan sayfalar: 18."


def test_page_count_at_least_workdays():
    assert {c.kod: c.sonuc for c in report_for("defter_01.pdf", workdays=19).checks}["sayfa_sayisi"] == "dogru"
    assert {c.kod: c.sonuc for c in report_for("defter_01.pdf", workdays=21).checks}["sayfa_sayisi"] == "yanlis"
    assert {c.kod: c.sonuc for c in report_for("defter_01.pdf", workdays=None).checks}["sayfa_sayisi"] == "bilinmiyor"


def test_link_mismatch_and_missing_entered_link():
    checks = {c.kod: c for c in report_for("defter_01.pdf", entered_link="https://youtu.be/baska").checks}
    assert checks["link_eslesmesi"].sonuc == "yanlis"
    assert "link_eslesmesi" not in {c.kod for c in report_for("defter_01.pdf", entered_link=None).checks}


def test_reading_page_count_mismatch_is_reported():
    doc = open_logbook((DOC_DIR / "defter_01.pdf").read_bytes())
    reading = perfect_reading("defter_01.pdf")
    reading.pages = reading.pages[:-3]
    checks = {c.kod: c for c in evaluate(reading, perfect_marks("defter_01.pdf"), doc.page_count, {}, workdays=20, entered_link=None).checks}
    assert checks["okuma"].sonuc == "bilinmiyor"


def test_unseen_crop_is_reported_not_counted_as_missing():
    marks = perfect_marks("defter_01.pdf")
    marks.pages = [m for m in marks.pages if m.page != 7]
    checks = {c.kod: c for c in report_for("defter_01.pdf", marks=marks).checks}
    assert checks["kesit"].sonuc == "bilinmiyor" and checks["kesit"].sayfalar == (7,)
    assert checks["imza"].sonuc == "dogru"


def test_mark_crops_are_bottom_of_daily_pages():
    from denetim.defter.sayfalar import mark_crops

    doc = open_logbook((DOC_DIR / "defter_01.pdf").read_bytes())
    crops = mark_crops(doc, [2, 3])
    assert list(crops) == [2, 3] and all(c[:2] == b"\xff\xd8" for c in crops.values())  # JPEG


def test_duplicate_pairs():
    assert duplicate_pairs({1: "0" * 64, 2: "0" * 63 + "1", 3: "f" * 64}) == [(1, 2)]


def test_too_many_pages():
    import pymupdf

    doc = pymupdf.open()
    for _ in range(MAX_LOGBOOK_PAGES + 1):
        doc.new_page()
    with pytest.raises(TooManyPagesError):
        open_logbook(doc.tobytes())


# ── POST /defter ──────────────────────────────────────────────────────────────────


class FakeLogbookProvider:
    name, model = "sahte", "sahte-model"

    def __init__(self, reading=None, marks=None, error=None):
        self.reading, self.marks, self.error = reading, marks, error
        self.calls, self.pages, self.crops = 0, 0, []

    def review_logbook(self, pages):
        self.calls += 1
        self.pages = len(pages)
        if self.error:
            raise self.error
        return self.reading

    def judge_logbook_marks(self, crops):
        self.calls += 1
        self.crops = list(crops)
        return self.marks


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("DENETIM_API_KEY", SECRET)
    yield TestClient(app)
    app.dependency_overrides.clear()


def post(client, name: str, **context):
    body = {"belge": base64.b64encode((DOC_DIR / name).read_bytes()).decode(), "demo": True, "baglam": {"is_gunu": 20, "video_linki": VIDEO_LINK} | context}
    return client.post("/defter", json=body, headers={"X-API-Key": SECRET})


def test_requires_api_key(client):
    assert client.post("/defter", json={"belge": ""}).status_code in (401, 403)


def test_endpoint_returns_summary_pages_and_checks(client):
    provider = FakeLogbookProvider(perfect_reading("defter_02.pdf"), perfect_marks("defter_02.pdf"))
    app.dependency_overrides[_provider] = lambda: provider
    response = post(client, "defter_02.pdf")
    assert response.status_code == 200
    data = response.json()
    assert provider.calls == 2 and provider.pages == 22  # iki istek: bütün sayfalar, sonra günlük sayfa kesitleri
    assert provider.crops == list(range(2, 22))
    assert data["sayfa_sayisi"] == 22
    assert data["ozet"]["teknolojiler"] == ["Python", "React"]
    assert len(data["ozet"]["gunler"]) == 20
    assert {c["kod"]: c["sonuc"] for c in data["kontroller"]}["imza"] == "yanlis"
    assert [p["imza"] for p in data["sayfalar"]][:7] == [None, True, True, True, True, False, True]
    assert data["model"] == {"saglayici": "sahte", "model": "sahte-model", "istem_surumleri": {"defter": "1", "defter_isaret": "1"}}


def test_busy_provider_is_503(client):
    app.dependency_overrides[_provider] = lambda: FakeLogbookProvider(error=ProviderBusyError("meşgul"))
    assert post(client, "defter_01.pdf").status_code == 503


def test_unreadable_pdf_is_422(client):
    app.dependency_overrides[_provider] = lambda: FakeLogbookProvider(perfect_reading("defter_01.pdf"), perfect_marks("defter_01.pdf"))
    body = {"belge": base64.b64encode(b"%PDF-bozuk").decode(), "demo": True}
    assert client.post("/defter", json=body, headers={"X-API-Key": SECRET}).status_code == 422
