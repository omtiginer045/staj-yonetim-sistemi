"""GR-81: yürürlükteki form sürümleri ve pasif sürümün reddi. GR-82: kapalı maddelerin denetlenmemesi."""

import hashlib

import pytest

from denetim.akis import check_document
from denetim.degerlendirme.veri import CALENDAR_FILE
from denetim.kurallar.alanlar import CheckContext
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion, matching_version, parse_header
from denetim.model.istem import JUDGE_PROMPT, build_judge_prompt
from denetim.model.karar import ItemJudgement
from denetim.takvim.veri import load_calendar
from tests.sahte import DOCS_BY_NAME, FakeProvider, perfect_judgement

REV00, REV01 = DEFAULT_HEADER_VERSIONS
OLD_READ = "Doküman No: KDYS.FR.0296; İlk Yayın Tarihi: 19.03.2025; Revizyon Tarihi: ; Revizyon No: 00; Sayfa No: 1/1"
NEW_READ = "Doküman No: KDYS.FR.0296; İlk Yayın Tarihi: 19.03.2025; Revizyon Tarihi: 08.07.2026; Revizyon No: 01; Sayfa No: 1/1"


def passive(version: HeaderVersion) -> HeaderVersion:
    return HeaderVersion(version.document_no, version.first_issue, version.revision_date, version.revision_no, version.page_no, active=False)


def test_default_prompt_text_is_unchanged():
    """Bugünkü iki sürümle metin, ölçümlerin yapıldığı 2. sürüm talimatla aynıdır; değişirse JUDGE_PROMPT_VERSION artar."""
    assert build_judge_prompt(DEFAULT_HEADER_VERSIONS) == JUDGE_PROMPT
    assert hashlib.sha256(JUDGE_PROMPT.encode()).hexdigest() == "0f5fb2bf48a0b8169a1cfaff2200518f2bc57c14b74d0720e7dcd893a9c8db8c"


def test_prompt_lists_only_active_versions():
    prompt = build_judge_prompt((passive(REV00), REV01))
    assert "Revizyon Tarihi 08.07.2026; Revizyon No 01" in prompt
    assert "Revizyon No 00" not in prompt and "İki sürüm" not in prompt and "iki geçerli" not in prompt
    rev02 = HeaderVersion("KDYS.FR.0296", "19.03.2025", "01.02.2027", "02", "1/1")
    three = build_judge_prompt((*DEFAULT_HEADER_VERSIONS, rev02))
    assert "üç" not in three and three.count("Doküman No KDYS.FR.0296") == 3


@pytest.mark.parametrize("read, expected", [
    (OLD_READ, REV00),
    (OLD_READ.replace("Revizyon Tarihi: ;", "Revizyon Tarihi: -;"), REV00),
    (OLD_READ.replace("Revizyon Tarihi: ;", "Revizyon Tarihi: boş;"), REV00),
    (NEW_READ.replace("08.07.2026", "08/07/2026"), REV01),
    (NEW_READ.replace("Revizyon No: 01", "Revizyon No: 00"), None),
    # Gemini'nin gerçek okumaları (24.12.2026): ayraç virgül, iki nokta olmayabiliyor, boş tarih atlanabiliyor.
    ("Doküman No KDYS.FR.0296, İlk Yayın Tarihi 19.03.2025, Revizyon No 00, Sayfa No 1/1", REV00),
    ("Doküman No: KDYS.FR.0296, İlk Yayın Tarihi: 19.03.2025, Revizyon Tarihi: null, Revizyon No: 00, Sayfa No: 1/1", REV00),
    ("Doküman No KDYS.FR.0296, İlk Yayın Tarihi 19.03.2025, Revizyon Tarihi 08.07.2026, Revizyon No 01, Sayfa No 1/1", REV01),
    ("Doküman No KDYS.FR.0296, İlk Yayın Tarihi 19.03.2025, Revizyon Tarihi 08.07.2026, Revizyon No 00, Sayfa No 1/1", None),
    ("okunamadı", None),
    (None, None),
])
def test_matching_version(read, expected):
    assert matching_version(read, DEFAULT_HEADER_VERSIONS) == expected


def test_parse_header_needs_all_fields():
    assert parse_header("Doküman No: KDYS.FR.0296") is None


def run(name: str, *, read: str | None = None, passed: bool = True, **context):
    changes = {"header_box": ItemJudgement(read_value=read, reason="gerekçe", passed=passed)} if read else {}
    provider = FakeProvider([name], judgements={name: perfect_judgement(name, **changes)})
    doc = DOCS_BY_NAME[name]
    ctx = CheckContext(uploaded_at=doc.upload_at, calendar=load_calendar(CALENDAR_FILE), **context)
    return check_document(doc.path.read_bytes(), ctx, provider), provider


def item(report, number):
    return next(r for r in report.items if r.item == number)


@pytest.mark.parametrize("model_says", [True, False])
def test_passive_version_is_rejected_even_if_model_accepts(model_says):
    report, provider = run("ek1_01.pdf", read=OLD_READ, passed=model_says, header_versions=(passive(REV00), REV01))
    result = item(report, 25)
    assert not result.passed
    assert "Rev. 00" in result.reason and "yürürlükten kaldırıldı" in result.reason
    assert provider.header_versions == (passive(REV00), REV01)


def test_active_version_keeps_model_decision():
    report, _ = run("ek1_01.pdf", read=OLD_READ)
    assert item(report, 25).passed
    report, _ = run("ek1_01.pdf", read=NEW_READ, passed=False)
    assert "yürürlükten" not in item(report, 25).reason and not item(report, 25).passed


def test_closed_items_are_not_reported_but_item_zero_always_is():
    report, provider = run("ek1_01.pdf", active_items=frozenset({7, 19, 25}))
    assert [r.item for r in report.items] == [0, 7, 19, 25]
    assert provider.calls["judge_marks"] == 1


def test_marks_call_is_skipped_when_mark_items_are_closed():
    report, provider = run("ek1_01.pdf", active_items=frozenset({1, 26}))
    assert [r.item for r in report.items] == [0, 1, 26]
    assert provider.calls["judge_marks"] == 0


def test_only_needed_crops_are_sent():
    _, provider = run("ek1_01.pdf", active_items=frozenset({22}))
    assert set(provider.crops["ek1_01.pdf"]) == {"student_signature"}
