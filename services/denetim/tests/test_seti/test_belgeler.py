"""Sentetik EK-1 test setinin tanımları ve etiketleri (test_seti/belgeler.py)."""

import csv

import pytest

from denetim.kurallar.maddeler import RULE_CHECKS
from test_seti import yollar
from test_seti.belgeler import DOCUMENTS, ITEMS, ground_truth, labels_rows, manifest_rows

LABELED = [d for d in DOCUMENTS if d.template != "ek1a"]


@pytest.mark.parametrize("doc", LABELED, ids=lambda d: f"ek1_{d.id}")
def test_rule_item_labels_match_validators(doc):
    """Kural türündeki maddelerin etiketi, doğrulayıcının kusursuz okumayla vereceği kararla aynı olmalı."""
    fields, ctx = doc.fields(), doc.context()
    labels = doc.labels()
    mismatches = {}
    for item, check in RULE_CHECKS.items():
        result = check(fields, ctx)
        expected = labels[item] == "dogru"
        if result.passed != expected:
            mismatches[item] = (labels[item], result.reason)
    assert not mismatches


def test_ids_are_unique_and_sequential():
    assert [d.id for d in DOCUMENTS] == [f"{n:02d}" for n in range(1, len(DOCUMENTS) + 1)]


def test_errors_only_name_known_items():
    for doc in DOCUMENTS:
        assert set(doc.errors) <= set(ITEMS)


def test_every_item_has_both_outcomes():
    for item in ITEMS:
        outcomes = {d.labels()[item] for d in LABELED}
        assert outcomes == {"dogru", "yanlis"}, f"madde {item}"


def test_ek1a_document_is_labeled_only_for_item_0():
    (ek1a,) = [d for d in DOCUMENTS if d.template == "ek1a"]
    assert ek1a.labels() == {0: "yanlis"}


def test_acceptance_criteria():
    # GEREKSINIMLER.md, Bölüm 9, kriter 2 ve 3.
    assert len(DOCUMENTS) >= 10
    pasted_stamps = [d for d in DOCUMENTS if any(s.look == "pasted" for s in d.stamps)]
    assert len(pasted_stamps) >= 2
    assert any("eski form sürümü" in d.errors.get(25, "") for d in DOCUMENTS)
    assert any("19 iş günü" in d.errors.get(26, "") for d in DOCUMENTS)
    assert any(d.student_signature is None or d.authority_signature is None for d in DOCUMENTS)
    assert any(d.two_pages for d in DOCUMENTS)
    clean = [d for d in LABELED if not d.errors]
    assert len(clean) >= 5


def test_identical_stamp_image_is_shared_by_two_documents():
    keys = [s.image_key for d in DOCUMENTS for s in d.stamps if s.image_key]
    assert keys.count("ortak-kase") == 2


def test_uploads_are_timezone_aware():
    assert all(d.upload_at.tzinfo is not None for d in DOCUMENTS)


def test_labels_csv_is_up_to_date():
    with open(yollar.LABELS_CSV, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    assert [(r["belge"], int(r["madde"]), r["beklenen"]) for r in rows] == labels_rows()


def test_manifest_csv_is_up_to_date():
    with open(yollar.MANIFEST_CSV, encoding="utf-8", newline="") as f:
        assert list(csv.DictReader(f)) == manifest_rows()


def test_ground_truth_json_is_up_to_date():
    import json

    data = json.loads(yollar.GROUND_TRUTH_JSON.read_text(encoding="utf-8"))
    assert data == ground_truth()
    assert len(data) == len(LABELED)


def test_every_document_pdf_exists():
    for doc in DOCUMENTS:
        assert (yollar.DOCUMENT_DIR / f"ek1_{doc.id}.pdf").is_file()
