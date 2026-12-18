"""Değerlendirme komutu: sahte sağlayıcıyla (gerçek API'ye istek gitmez)."""

from datetime import date

import pytest

from denetim.degerlendirme.calistir import ExtractionCache, run_evaluation
from denetim.degerlendirme.olcum import acceptance, field_accuracy, score_items
from denetim.degerlendirme.rapor import write_report
from denetim.degerlendirme.veri import DATA_DIR, load_ground_truth, load_test_set
from denetim.kurallar.maddeler import RULE_CHECKS
from denetim.model.okuma import Ek1Reading, StampReading
from denetim.model.saglayici import ProviderBusyError

DOCS = load_test_set(DATA_DIR)
TRUTH = load_ground_truth(DATA_DIR)


def perfect_reading(name: str, **changes) -> Ek1Reading:
    data = {k: v for k, v in TRUTH[name].items() if k != "nationality"}
    data["company_stamp"] = StampReading(**data["company_stamp"])
    data["authority_stamp"] = StampReading(**data["authority_stamp"])
    data.update(changes)
    return Ek1Reading(**data)


class FakeProvider:
    """Belgeleri sırayla okur; her belge için verilen okumayı ya da hatayı döndürür."""

    name, model = "sahte", "sahte-model"

    def __init__(self, outcomes: dict):
        self.outcomes = outcomes
        self.queue: list[str] = []
        self.calls = 0
        self.last_attempts = 1

    def extract_fields(self, pages):
        self.calls += 1
        outcome = self.outcomes[self.queue.pop(0)]
        if isinstance(outcome, Exception):
            raise outcome
        return outcome


def _run(tmp_path, outcomes, names=None, **kwargs):
    docs = [d for d in DOCS if names is None or d.name in names]
    provider = FakeProvider(outcomes)
    provider.queue = [d.name for d in docs if d.name in outcomes]
    cache = ExtractionCache(tmp_path / "onbellek")
    runs = run_evaluation(docs, provider, cache=cache, wait_seconds=0, log=lambda *_: None, **kwargs)
    return runs, provider


def test_test_set_is_loaded():
    assert len(DOCS) == 24
    first = next(d for d in DOCS if d.name == "ek1_01.pdf")
    assert first.upload_at.isoformat() == "2026-06-20T10:00:00+03:00"
    assert first.labels[1] is True and len(first.labels) == 25


def test_perfect_reading_scores_every_rule_item_correctly(tmp_path):
    outcomes = {name: perfect_reading(name) for name in TRUTH}
    runs, provider = _run(tmp_path, outcomes)
    assert provider.calls == 23  # EK-1A belgesinde kural maddesi etiketi yok, okunmaz
    scores = score_items(runs)
    assert set(scores) == set(RULE_CHECKS)
    assert all(s.fp == 0 and s.fn == 0 for s in scores.values())
    result = acceptance(runs)
    assert result.caught_ratio == 1.0 and result.rejected_clean == []
    fields = field_accuracy(runs, TRUTH)
    assert all(correct == total for correct, total in fields.values())


def test_misreading_shows_up_as_missed_error_and_false_rejection(tmp_path):
    outcomes = {
        # 10. belgede kısa numara yanlış (madde 7); model numarayı tamamlayıp okursa hata kaçar.
        "ek1_10.pdf": perfect_reading("ek1_10.pdf", company_phones=["0266 612 14 00"]),
        # 01. belge temiz; model öğrenci numarasını yanlış okursa temiz belge reddedilir.
        "ek1_01.pdf": perfect_reading("ek1_01.pdf", student_number="20231370990"),
    }
    runs, _ = _run(tmp_path, outcomes, names=set(outcomes))
    scores = score_items(runs)
    assert (scores[7].tp, scores[7].fn) == (0, 1)
    assert scores[1].fp == 1
    result = acceptance(runs)
    assert result.rejected_clean == ["ek1_01.pdf"]
    fields = field_accuracy(runs, TRUTH)
    assert fields["student_number"] == (1, 2)
    assert fields["company_phones"] == (1, 2)


def test_blank_equivalents_count_as_correct_reading(tmp_path):
    # 03. belgede firma e-postası boş bırakılmış (""); model null okursa doğru okuma sayılır.
    outcomes = {"ek1_03.pdf": perfect_reading("ek1_03.pdf", company_email=None, company_phones=[])}
    runs, _ = _run(tmp_path, outcomes, names=set(outcomes))
    fields = field_accuracy(runs, TRUTH)
    assert fields["company_email"] == (1, 1)


def test_stamp_contact_is_compared_by_phone_and_email(tmp_path):
    truth_stamp = TRUTH["ek1_03.pdf"]["company_stamp"]
    reworded = StampReading(present=True, text="ÖRNEK TEKNOLOJİ " + truth_stamp["text"].replace("\n", "  "))
    outcomes = {"ek1_03.pdf": perfect_reading("ek1_03.pdf", company_stamp=reworded)}
    runs, _ = _run(tmp_path, outcomes, names=set(outcomes))
    fields = field_accuracy(runs, TRUTH)
    assert fields["company_stamp.present"] == (1, 1)
    assert fields["company_stamp.contact"] == (1, 1)


def test_cache_prevents_second_request(tmp_path):
    outcomes = {"ek1_01.pdf": perfect_reading("ek1_01.pdf")}
    _run(tmp_path, outcomes, names=set(outcomes))
    runs, provider = _run(tmp_path, outcomes, names=set(outcomes))
    assert provider.calls == 0
    assert runs[0].from_cache


def test_cache_only_mode_does_not_call_provider(tmp_path):
    runs, provider = _run(tmp_path, {}, names={"ek1_01.pdf"}, use_api=False)
    assert provider.calls == 0
    assert runs[0].error and "önbellek" in runs[0].error


def test_busy_provider_is_recorded_and_excluded(tmp_path):
    outcomes = {
        "ek1_01.pdf": ProviderBusyError("yoğun"),
        "ek1_02.pdf": perfect_reading("ek1_02.pdf"),
    }
    runs, _ = _run(tmp_path, outcomes, names=set(outcomes))
    failed = [r for r in runs if r.error]
    assert [r.document.name for r in failed] == ["ek1_01.pdf"]
    assert all(s.total == 1 for s in score_items(runs).values())


def test_report_is_written(tmp_path):
    outcomes = {"ek1_10.pdf": perfect_reading("ek1_10.pdf", company_phones=["0266 612 14 00"])}
    runs, provider = _run(tmp_path, outcomes, names=set(outcomes))
    md, js = write_report(runs, TRUTH, provider, tmp_path / "rapor", today=date(2026, 12, 19))
    assert md.name == "2026-12-19-sahte-sahte-model.md" and js.suffix == ".json"
    text = md.read_text(encoding="utf-8")
    assert "Kabul kriteri 2" in text
    assert "| 7 |" in text
    assert "0266 612 14 00" in text  # alan farkı listelenir


@pytest.mark.parametrize("name", ["ek1_20.pdf"])
def test_ek1a_has_no_rule_labels(name):
    doc = next(d for d in DOCS if d.name == name)
    assert set(doc.labels) == {0}
