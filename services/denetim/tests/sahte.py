"""Testler için sahte sağlayıcı ve test setinden "kusursuz" model cevapları (gerçek API'ye istek gitmez)."""

import functools
import hashlib

from denetim.degerlendirme.veri import DATA_DIR, load_ground_truth, load_test_set
from denetim.model.karar import Ek1Judgement, FormTypeJudgement, ItemJudgement, MarkObservation
from denetim.model.okuma import Ek1Reading, StampReading
from denetim.pdf.sayfalar import render_pages

DOCS = load_test_set(DATA_DIR)
DOCS_BY_NAME = {d.name: d for d in DOCS}
TRUTH = load_ground_truth(DATA_DIR)
JUDGE_ONLY_FIELDS = {"nationality", "employee_count", "engineer_count"}

PAGE_W, PAGE_H = 595.32, 841.92
# Test setindeki işaretlerin yaklaşık yeri (PDF noktası: x0, y0, x1, y1); test_seti/sablon.py ve üretilen PDF'ler.
MARK_RECTS = {
    "authority_stamp": (386, 436, 556, 488),
    "authority_signature": (282, 447, 378, 485),
    "student_signature": (178, 599, 274, 637),
}


def box_2d(rect) -> list[int]:
    """PDF noktası (x0, y0, x1, y1) → modelin kutusu [ymin, xmin, ymax, xmax], 0-1000."""
    x0, y0, x1, y1 = rect
    return [round(y0 / PAGE_H * 1000), round(x0 / PAGE_W * 1000), round(y1 / PAGE_H * 1000), round(x1 / PAGE_W * 1000)]


def perfect_reading(name: str, **changes) -> Ek1Reading:
    data = {k: v for k, v in TRUTH[name].items() if k not in JUDGE_ONLY_FIELDS}
    data["company_stamp"] = StampReading(**data["company_stamp"])
    data["authority_stamp"] = StampReading(**data["authority_stamp"])
    data.update(changes)
    return Ek1Reading(**data)


def mark(kind: str, *, present: bool = True, wet: bool = True, pasted_look: bool = False, **changes) -> MarkObservation:
    data = dict(
        present=present, wet=wet and present, pasted_look=pasted_look, reason="gözlem",
        page=1 if present else None, box_2d=box_2d(MARK_RECTS[kind]) if present else None,
    )
    data.update(changes)
    return MarkObservation(**data)


def perfect_judgement(name: str, **changes) -> Ek1Judgement:
    """Etiketlere göre doğru kararlar. Kaşe ve imzalarda model her işareti ıslak görür (dijital belgelerde de):
    06–08 ve 11'deki yapıştırmayı yalnızca PDF incelemesi yakalamalı."""
    labels = DOCS_BY_NAME[name].labels
    truth = TRUTH.get(name, {})
    form = {"ek1_19.pdf": "celiskili", "ek1_20.pdf": "EK-1A"}.get(name, "EK-1")

    def item(number: int, read: str | None = None) -> ItemJudgement:
        return ItemJudgement(read_value=read, reason="gerekçe", passed=labels.get(number, True))

    data = dict(
        form_type=FormTypeJudgement(top_right_label="EK-1", title="ZORUNLU STAJ KABUL FORMU", form_type=form,
                                    reason="gerekçe", passed=form == "EK-1"),
        employee_count=item(9, truth.get("employee_count")),
        engineer_count=item(10, truth.get("engineer_count")),
        header_box=item(25, "Doküman No: KDYS.FR.0296"),
        authority_stamp=mark("authority_stamp"),
        authority_signature=mark("authority_signature", present=name != "ek1_10.pdf"),
        student_signature=mark("student_signature", present=name != "ek1_09.pdf"),
    )
    data.update(changes)
    return Ek1Judgement(**data)


@functools.lru_cache(maxsize=64)
def cached_render(pdf: bytes) -> list[bytes]:
    """Aynı PDF'i testlerde bir kez çizer (sayfa çizimi belge başına ~0,5 sn)."""
    return render_pages(pdf)


def _page_key(pages: list[bytes]) -> str:
    return hashlib.sha256(pages[0]).hexdigest()


class FakeProvider:
    """Hangi belgenin sorulduğunu ilk sayfa görüntüsünden tanır; verilen cevabı (ya da hatayı) döndürür."""

    name, model = "sahte", "sahte-model"

    def __init__(self, names, *, readings: dict | None = None, judgements: dict | None = None):
        self.readings, self.judgements = readings or {}, judgements or {}
        self._names = {_page_key(cached_render(DOCS_BY_NAME[n].path.read_bytes())): n for n in names}
        self.calls = {"extract_fields": 0, "judge": 0}
        self.last_attempts = 1

    def _answer(self, kind: str, pages, answers: dict, default):
        self.calls[kind] += 1
        name = self._names[_page_key(pages)]
        outcome = answers.get(name) or default(name)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    def extract_fields(self, pages):
        return self._answer("extract_fields", pages, self.readings, perfect_reading)

    def judge(self, pages):
        return self._answer("judge", pages, self.judgements, perfect_judgement)
