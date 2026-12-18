"""Ölçümler. Pozitif sınıf "yanlis"tır: sistemin bulması gereken şey hatadır.

- Yakalanan hata (TP): etiket yanlış, sistem de yanlış dedi.
- Yanlış red (FP): etiket doğru, sistem yanlış dedi (temiz maddeyi reddetti).
- Kaçan hata (FN): etiket yanlış, sistem doğru dedi.
"""

from dataclasses import dataclass, fields

from denetim.degerlendirme.calistir import DocumentRun
from denetim.kurallar.alanlar import Ek1Fields
from denetim.kurallar.model_maddeleri import MARK_ITEMS
from denetim.kurallar.ortak import find_emails, find_phones, is_blank
from denetim.model.okuma import to_fields

SCALAR_FIELDS = [f.name for f in fields(Ek1Fields) if f.name not in {"nationality", "company_phones", "company_stamp", "authority_stamp"}]
STAMP_FIELDS = ("company_stamp", "authority_stamp")
JUDGE_FIELDS = ("employee_count", "engineer_count")  # model maddeleri 9 ve 10'un okuduğu hücreler


@dataclass
class ItemScore:
    item: int
    tp: int = 0
    fp: int = 0
    fn: int = 0
    tn: int = 0

    @property
    def total(self) -> int:
        return self.tp + self.fp + self.fn + self.tn

    @property
    def correct(self) -> int:
        return self.tp + self.tn


@dataclass
class Acceptance:
    errors: int
    caught: int
    clean_documents: list[str]
    rejected_clean: list[str]

    @property
    def caught_ratio(self) -> float | None:
        return self.caught / self.errors if self.errors else None


def _evaluated(run: DocumentRun):
    for item, expected_ok in sorted(run.document.labels.items()):
        if item in run.results:
            yield item, expected_ok, run.results[item].passed


def score_items(runs: list[DocumentRun], items: set[int] | None = None) -> dict[int, ItemScore]:
    scores: dict[int, ItemScore] = {}
    for run in runs:
        for item, expected_ok, passed in _evaluated(run):
            if items is not None and item not in items:
                continue
            score = scores.setdefault(item, ItemScore(item))
            if not expected_ok and not passed:
                score.tp += 1
            elif expected_ok and not passed:
                score.fp += 1
            elif not expected_ok and passed:
                score.fn += 1
            else:
                score.tn += 1
    return dict(sorted(scores.items()))


def mark_scores_by_source(runs: list[DocumentRun]) -> dict[str, dict[int, ItemScore]]:
    """Madde 19, 20, 22: belgenin kaynağına göre (sentetik / gercek_tarama) ayrı ölçüm.

    Sentetik "ıslak" kaşe ve imzalar gerçek mürekkebin taklididir; ıslaklık yargısı kaynağa göre okunmalı.
    """
    sources = sorted({run.document.source for run in runs})
    return {source: score_items([r for r in runs if r.document.source == source], set(MARK_ITEMS)) for source in sources}


def acceptance(runs: list[DocumentRun]) -> Acceptance:
    """GEREKSINIMLER.md kabul kriteri 2: hataların en az %80'i yakalanır, temiz belgelerin hiçbiri reddedilmez."""
    errors = caught = 0
    clean, rejected = [], []
    for run in runs:
        evaluated = list(_evaluated(run))
        if not evaluated:
            continue
        errors += sum(1 for _, ok, _ in evaluated if not ok)
        caught += sum(1 for _, ok, passed in evaluated if not ok and not passed)
        if all(ok for _, ok, _ in evaluated):
            clean.append(run.document.name)
            if not all(passed for _, _, passed in evaluated):
                rejected.append(run.document.name)
    return Acceptance(errors, caught, clean, rejected)


def _norm(value: str | None) -> str | None:
    return None if is_blank(value) else " ".join(value.split())


def _phones(values) -> tuple[str, ...]:
    return tuple(sorted(v for v in (_norm(x) for x in values) if v))


def _contact(text: str | None) -> tuple[tuple[str, ...], tuple[str, ...]]:
    return tuple(sorted(find_phones(text))), tuple(sorted(find_emails(text)))


def compare_fields(run: DocumentRun, truth: dict) -> dict[str, tuple[object, object]]:
    """Alan adı → (beklenen, okunan); yalnızca karşılaştırılan alanlar."""
    out: dict[str, tuple[object, object]] = {}
    if run.judgement is not None:
        for name in JUDGE_FIELDS:
            if name in truth:
                out[name] = (_norm(truth[name]), _norm(getattr(run.judgement, name).read_value))
    if run.reading is None:
        return out
    read = to_fields(run.reading)
    for name in SCALAR_FIELDS:
        out[name] = (_norm(truth[name]), _norm(getattr(read, name)))
    out["company_phones"] = (_phones(truth["company_phones"]), _phones(read.company_phones))
    for name in STAMP_FIELDS:
        expected, actual = truth[name], getattr(read, name)
        out[f"{name}.present"] = (expected["present"], actual.present)
        out[f"{name}.contact"] = (_contact(expected["text"]), _contact(actual.text))
    return out


def field_accuracy(runs: list[DocumentRun], truth: dict[str, dict]) -> dict[str, tuple[int, int]]:
    """Alan adı → (doğru okunan, toplam)."""
    totals: dict[str, list[int]] = {}
    for run in runs:
        if run.report is None or run.document.name not in truth:
            continue
        for name, (expected, actual) in compare_fields(run, truth[run.document.name]).items():
            entry = totals.setdefault(name, [0, 0])
            entry[0] += expected == actual
            entry[1] += 1
    return {name: (correct, total) for name, (correct, total) in totals.items()}


def field_differences(run: DocumentRun, truth: dict) -> list[tuple[str, object, object]]:
    return [(name, e, a) for name, (e, a) in compare_fields(run, truth).items() if e != a]
