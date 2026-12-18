"""Model maddelerinin sonuçları: modelin kararı + PDF yapı incelemesi (saf fonksiyonlar, model gerekmez)."""

import pytest

from denetim.kurallar.alanlar import KnownMark
from denetim.kurallar.model_maddeleri import judge_items, mark_evidence, mark_rect
from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement, FormTypeJudgement, ItemJudgement, MarkLocation
from denetim.pdf.yapi import EmbeddedImage, PdfStructure
from tests.sahte import MARK_RECTS, assessment, box_2d

A4 = ((595.32, 841.92),)
SCAN = EmbeddedImage(0, (0, 0, 595.32, 841.92), 1406, 1988, 170.0, True, None, None, None)
LOGO = EmbeddedImage(0, (46, 34.5, 94, 82.5), 133, 133, 199.5, False, True, "saydam", "0" * 64)
STAMP_HASH = "64d9e4d8e4d864d924db261f4a130b5b121b265b26db2f47a587148714235c98"


def _image(rect, dhash=STAMP_HASH, background="#f0f0eb"):
    return EmbeddedImage(0, rect, 330, 119, 170.0, False, background is not None, background, dhash)


def _mark(kind, **changes):
    data = dict(present=True, reason="kutuda", page=1, box_2d=box_2d(MARK_RECTS[kind]))
    data.update(changes)
    return MarkLocation(**data)


def _marks(**changes) -> Ek1MarksJudgement:
    data = {kind: assessment() for kind in MARK_RECTS}
    data.update(changes)
    return Ek1MarksJudgement(**data)


def _judgement(**changes) -> Ek1Judgement:
    data = dict(
        form_type=FormTypeJudgement(top_right_label="EK-1", title="ZORUNLU STAJ KABUL FORMU (Yaz stajı)",
                                    form_type="EK-1", reason="sağ üstte EK-1, başlıkta yaz stajı", passed=True),
        employee_count=ItemJudgement(read_value="elli", reason="yazıyla sayı", passed=True),
        engineer_count=ItemJudgement(read_value="18", reason="mühendis alanı yazılmamış", passed=False),
        header_box=ItemJudgement(read_value="Doküman No: KDYS.FR.0296", reason="ilk sürümle aynı", passed=True),
        authority_stamp=_mark("authority_stamp"),
        authority_signature=_mark("authority_signature"),
        student_signature=_mark("student_signature"),
    )
    data.update(changes)
    return Ek1Judgement(**data)


def _results(judgement=None, images=(SCAN,), known=(), marks=None):
    structure = PdfStructure(A4, tuple(images))
    return {r.item: r for r in judge_items(judgement or _judgement(), marks or _marks(), structure, known)}


def test_all_model_items_are_returned_in_order():
    results = judge_items(_judgement(), _marks(), PdfStructure(A4, (SCAN,)))
    assert [r.item for r in results] == [0, 9, 10, 19, 20, 22, 25]
    kinds = {r.item: r.decision_type for r in results}
    assert kinds == {0: "model", 9: "model", 10: "model", 25: "model", 19: "model_pdf", 20: "model_pdf", 22: "model_pdf"}


def test_model_items_use_model_decision_and_read_value():
    results = _results()
    assert results[9].passed and results[9].read_value == "elli"
    assert not results[10].passed
    assert results[10].reason == "Madde 10, mühendis sayısı ve alanı: Mühendis alanı yazılmamış."
    assert results[0].read_value == "Sağ üst: EK-1; Başlık: ZORUNLU STAJ KABUL FORMU (Yaz stajı)"


def test_wet_marks_on_a_scan_pass():
    results = _results()
    assert all(results[i].passed for i in (19, 20, 22))
    assert results[19].reason == (
        "Madde 19, kaşe: Kaşe var, ıslak; PDF içinde ayrı resim yok. Model: Kutuda. Mürekkep dağınık."
    )


def test_absent_mark_fails():
    results = _results(_judgement(authority_stamp=_mark("authority_stamp", present=False, box_2d=None, page=None)),
                       marks=_marks(authority_stamp=None))
    assert not results[19].passed and "Kaşe yok" in results[19].reason


@pytest.mark.parametrize("change, expected", [
    ({"visible": False}, "Kaşe kesit görüntüsünde görünmüyor"),
    ({"wet": False}, "Kaşe ıslak görünmüyor"),
    ({"flat_background": True}, "çevresinde düz renkli dikdörtgen zemin var"),
    ({"sharp_edges": True}, "kenarları keskin"),
    ({"resolution_differs": True}, "çözünürlüğü belgenin geri kalanından farklı"),
])
def test_each_rule_condition_alone_fails_a_mark(change, expected):
    results = _results(marks=_marks(authority_stamp=assessment(**change)))
    assert not results[19].passed and expected in results[19].reason
    assert results[20].passed and results[22].passed


def test_missing_assessment_for_present_mark_fails():
    results = _results(marks=_marks(student_signature=None))
    assert not results[22].passed and "değerlendirilemedi" in results[22].reason


def test_separate_image_in_mark_box_fails_even_if_model_says_wet():
    results = _results(images=(LOGO, _image((401, 437, 541, 487))))
    assert not results[19].passed
    assert "PDF içinde ayrı resim olarak eklenmiş (330×119 piksel, 170 dpi, düz renkli dikdörtgen zeminli (#f0f0eb))" in results[19].reason
    assert results[20].passed and results[22].passed  # logo ve kaşe resmi imzalara düşmüyor


def test_logo_never_matches_a_mark():
    evidence = mark_evidence(_judgement(), PdfStructure(A4, (SCAN, LOGO)))
    assert all(e.located and not e.images for e in evidence.values())


def test_repeated_image_is_reported():
    known = (KnownMark("ek1_08.pdf", "authority_stamp", STAMP_HASH),
             KnownMark("ek1_30.pdf", "authority_stamp", "f" * 64))
    results = _results(images=(_image((401, 437, 541, 487)),), known=known)
    assert "aynı görüntü ek1_08.pdf belgesinde de var (kaşe, birebir aynı)" in results[19].reason
    assert "ek1_30.pdf" not in results[19].reason


def test_mark_on_second_page():
    signature = EmbeddedImage(1, (178, 599, 274, 637), 229, 92, 170.0, False, True, "#fafafa", STAMP_HASH)
    structure = PdfStructure(A4 * 2, (SCAN, signature))
    on_first = _judgement()
    on_second = _judgement(student_signature=_mark("student_signature", page=2))
    assert {r.item: r.passed for r in judge_items(on_first, _marks(), structure)}[22]
    assert not {r.item: r.passed for r in judge_items(on_second, _marks(), structure)}[22]


@pytest.mark.parametrize("box, page", [
    (None, 1),               # kutu yok
    ([100, 100, 50, 200], 1),  # ymin > ymax
    ([0, 0, 900, 900], 1),   # sayfanın çoğu: bir işaret için akla yatkın değil
    ([500, 300, 560, 450], 3),  # olmayan sayfa
    ([500, 300], 1),         # eksik
])
def test_invalid_box_is_not_located(box, page):
    observation = _mark("student_signature", box_2d=box, page=page)
    assert mark_rect(observation, PdfStructure(A4, (SCAN,))) is None
    results = _results(_judgement(student_signature=observation), images=(SCAN, _image((178, 599, 274, 637))))
    assert results[22].passed  # model ıslak dedi; PDF kanıtı bağlanamadı
    assert "PDF incelemesi yapılamadı" in results[22].reason


def test_box_is_scaled_and_widened():
    page, rect = mark_rect(_mark("authority_stamp", box_2d=[500, 500, 600, 700]), PdfStructure(A4, (SCAN,)))
    assert page == 0
    assert rect == pytest.approx((0.48 * 595.32, 0.48 * 841.92, 0.72 * 595.32, 0.62 * 841.92))


@pytest.mark.parametrize("form_type, passed, expected_pass", [
    ("EK-1", True, True),
    ("EK-1", False, False),
    ("EK-1A", True, False),     # model tutarsız olsa da EK-1A yaz stajı formu değildir
    ("celiskili", True, False),
    ("diger", False, False),
])
def test_form_type(form_type, passed, expected_pass):
    judgement = _judgement(form_type=FormTypeJudgement(top_right_label=None, title=None, form_type=form_type,
                                                       reason="gerekçe", passed=passed))
    result = _results(judgement)[0]
    assert result.passed is expected_pass and result.read_value is None
    assert ("komisyon elle inceler" in result.reason) is (form_type == "EK-1A")
