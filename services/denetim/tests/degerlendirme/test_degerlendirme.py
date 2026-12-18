"""Değerlendirme komutu: sahte sağlayıcıyla (gerçek API'ye istek gitmez)."""

import json
from datetime import date

import pytest

from denetim.degerlendirme.calistir import ModelCache, run_evaluation
from denetim.degerlendirme.olcum import acceptance, field_accuracy, mark_scores_by_source, score_items
from denetim.degerlendirme.rapor import write_report
from denetim.kurallar.maddeler import RULE_CHECKS
from denetim.model.saglayici import ProviderBusyError
from tests.sahte import DOCS, TRUTH, FakeProvider, assessment, cached_render, perfect_marks, perfect_reading

ALL_ITEMS = set(RULE_CHECKS) | {0, 9, 10, 19, 20, 22, 25}


@pytest.fixture(scope="module", autouse=True)
def _render_once():
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr("denetim.akis.render_pages", cached_render)
        yield


def _run(tmp_path, names=None, *, readings=None, judgements=None, marks=None, **kwargs):
    docs = [d for d in DOCS if names is None or d.name in names]
    provider = FakeProvider([d.name for d in docs], readings=readings, judgements=judgements, marks=marks)
    cache = ModelCache(tmp_path / "onbellek")
    runs = run_evaluation(docs, provider, cache=cache, wait_seconds=0, log=lambda *_: None, **kwargs)
    return runs, provider


@pytest.fixture(scope="module")
def full_run(tmp_path_factory):
    return _run(tmp_path_factory.mktemp("tam"))


def test_test_set_is_loaded():
    assert len(DOCS) == 24
    first = next(d for d in DOCS if d.name == "ek1_01.pdf")
    assert first.upload_at.isoformat() == "2026-06-20T10:00:00+03:00"
    assert first.labels[1] is True and len(first.labels) == 25


def test_perfect_model_scores_every_item_correctly(full_run):
    runs, provider = full_run
    # EK-1A belgesinde (20) yalnızca model kararı istenir; alan çıkarımı ve kesit değerlendirmesi yapılmaz.
    assert provider.calls == {"judge": 24, "extract_fields": 23, "judge_marks": 23}
    scores = score_items(runs)
    assert set(scores) == ALL_ITEMS
    wrong = {i: (s.fp, s.fn) for i, s in scores.items() if s.fp or s.fn}
    assert wrong == {}
    result = acceptance(runs)
    assert result.caught_ratio == 1.0 and result.rejected_clean == []
    fields = field_accuracy(runs, TRUTH)
    assert all(correct == total for correct, total in fields.values())
    assert fields["employee_count"] == (23, 23)


def test_pasted_marks_are_caught_by_pdf_inspection(full_run):
    """Sahte model kesitlerde her işareti ıslak görüyor: 06–08 ve 11'deki yapıştırmayı PDF incelemesi yakalar."""
    runs, _ = full_run
    by_name = {r.document.name: r for r in runs}
    for name in ("ek1_06.pdf", "ek1_07.pdf", "ek1_08.pdf"):
        for item in (19, 20, 22):
            result = by_name[name].results[item]
            assert not result.passed and "ayrı resim" in result.reason, (name, item)
    assert "#76a870" in by_name["ek1_11.pdf"].results[22].reason  # yeşil zemin
    assert by_name["ek1_11.pdf"].results[20].passed  # taramanın kendisi yapıştırma sayılmaz


def test_repeated_stamp_is_found_in_second_pass(full_run):
    runs, _ = full_run
    by_name = {r.document.name: r for r in runs}
    assert "ek1_08.pdf belgesinde de var" in by_name["ek1_07.pdf"].results[19].reason
    assert "ek1_07.pdf belgesinde de var" in by_name["ek1_08.pdf"].results[19].reason
    assert "belgesinde de var" not in by_name["ek1_06.pdf"].results[19].reason


def test_logo_is_not_a_mark(full_run):
    runs, _ = full_run
    for run in runs:
        assert all(m.page == 0 and m.kind != "logo" for m in run.report.marks)
    digital = next(r for r in runs if r.document.name == "ek1_06.pdf")
    assert len(digital.report.structure.separate_images) == 4  # logo + kaşe + iki imza
    assert len(digital.report.marks) == 3


def test_ek1a_is_flagged_not_rejected_for_rules(full_run):
    runs, _ = full_run
    run = next(r for r in runs if r.document.name == "ek1_20.pdf")
    assert run.report.form_type == "EK-1A" and run.report.ruleset_defined is False
    assert set(run.results) == {0} and not run.results[0].passed
    assert "komisyon elle inceler" in run.results[0].reason


def test_marks_are_scored_by_source(full_run):
    runs, _ = full_run
    by_source = mark_scores_by_source(runs)
    assert set(by_source) == {"sentetik"}
    assert set(by_source["sentetik"]) == {19, 20, 22}


def test_misreading_shows_up_as_missed_error_and_false_rejection(tmp_path):
    readings = {
        # 10. belgede kısa numara yanlış (madde 7); model numarayı tamamlayıp okursa hata kaçar.
        "ek1_10.pdf": perfect_reading("ek1_10.pdf", company_phones=["0266 612 14 00"]),
        # 01. belge temiz; model öğrenci numarasını yanlış okursa temiz belge reddedilir.
        "ek1_01.pdf": perfect_reading("ek1_01.pdf", student_number="20231370990"),
    }
    runs, _ = _run(tmp_path, set(readings), readings=readings)
    scores = score_items(runs)
    assert (scores[7].tp, scores[7].fn) == (0, 1)
    assert scores[1].fp == 1
    assert acceptance(runs).rejected_clean == ["ek1_01.pdf"]
    fields = field_accuracy(runs, TRUTH)
    assert fields["student_number"] == (1, 2)
    assert fields["company_phones"] == (1, 2)


def test_crops_are_sent_for_present_marks_only(full_run):
    runs, provider = full_run
    assert set(provider.crops["ek1_01.pdf"]) == {"authority_stamp", "authority_signature", "student_signature"}
    assert set(provider.crops["ek1_09.pdf"]) == {"authority_stamp", "authority_signature"}  # öğrenci imzası yok
    assert "ek1_20.pdf" not in provider.crops  # EK-1A
    import pymupdf

    stamp = pymupdf.Pixmap(provider.crops["ek1_01.pdf"]["authority_stamp"])
    # Kutu (170 × 52 pt) + her yönde %2 eşleştirme ve %3 kesit payı (sayfanın %5'i), 300 dpi: ~958 × 570 piksel.
    assert 900 < stamp.width < 1050 and 520 < stamp.height < 620
    assert provider.crops["ek1_01.pdf"]["authority_stamp"][:4] == b"\x89PNG"


def test_model_item_mistakes_are_scored(tmp_path):
    from denetim.model.karar import ItemJudgement
    from tests.sahte import perfect_judgement

    judgements = {
        # 08'de mühendis alanı yazılmamış (madde 10); model doğru derse hata kaçar.
        "ek1_08.pdf": perfect_judgement("ek1_08.pdf", engineer_count=ItemJudgement(read_value="18", reason="sayı var", passed=True)),
    }
    # 01 temiz; model kesitte kaşeyi ıslak bulmazsa temiz belge reddedilir.
    marks = {"ek1_01.pdf": perfect_marks("ek1_01.pdf", authority_stamp=assessment(wet=False))}
    runs, _ = _run(tmp_path, {"ek1_01.pdf", "ek1_08.pdf"}, judgements=judgements, marks=marks)
    scores = score_items(runs)
    assert scores[10].fn == 1
    assert scores[19].fp == 1
    assert "ıslak görünmüyor" in next(r for r in runs if r.document.name == "ek1_01.pdf").results[19].reason


def test_blank_equivalents_count_as_correct_reading(tmp_path):
    # 03. belgede firma e-postası boş bırakılmış (""); model null okursa doğru okuma sayılır.
    readings = {"ek1_03.pdf": perfect_reading("ek1_03.pdf", company_email=None, company_phones=[])}
    runs, _ = _run(tmp_path, set(readings), readings=readings)
    assert field_accuracy(runs, TRUTH)["company_email"] == (1, 1)


def test_cache_prevents_second_request(tmp_path):
    names = {"ek1_01.pdf", "ek1_20.pdf"}
    _run(tmp_path, names)
    runs, provider = _run(tmp_path, names)
    assert provider.calls == {"judge": 0, "extract_fields": 0, "judge_marks": 0}
    assert all(r.from_cache for r in runs)


def test_extraction_cache_key_is_unchanged(tmp_path):
    """5. adımın önbelleğindeki okumalar geçerli kalmalı: anahtar ve klasör değişmedi."""
    import hashlib

    from denetim.model.istem import PROMPT_VERSION

    runs, provider = _run(tmp_path, {"ek1_01.pdf"})
    pdf = runs[0].document.path.read_bytes()
    key = hashlib.sha256(pdf + f"|{provider.name}|{provider.model}|{PROMPT_VERSION}|".encode()).hexdigest()[:24]
    assert (tmp_path / "onbellek" / "cikarim" / f"{key}.json").is_file()
    assert len(list((tmp_path / "onbellek" / "karar").glob("*.json"))) == 1
    assert len(list((tmp_path / "onbellek" / "isaret").glob("*.json"))) == 1


def test_cache_only_mode_does_not_call_provider(tmp_path):
    runs, provider = _run(tmp_path, {"ek1_01.pdf"}, use_api=False)
    assert provider.calls == {"judge": 0, "extract_fields": 0, "judge_marks": 0}
    assert runs[0].error and "önbellek" in runs[0].error


def test_busy_provider_is_recorded_and_excluded(tmp_path):
    judgements = {"ek1_01.pdf": ProviderBusyError("yoğun")}
    runs, _ = _run(tmp_path, {"ek1_01.pdf", "ek1_02.pdf"}, judgements=judgements)
    failed = [r for r in runs if r.error]
    assert [r.document.name for r in failed] == ["ek1_01.pdf"]
    assert all(s.total == 1 for s in score_items(runs).values())


def test_report_is_written(tmp_path):
    readings = {"ek1_10.pdf": perfect_reading("ek1_10.pdf", company_phones=["0266 612 14 00"])}
    runs, provider = _run(tmp_path, {"ek1_10.pdf", "ek1_07.pdf", "ek1_08.pdf"}, readings=readings)
    md, js = write_report(runs, TRUTH, provider, tmp_path / "rapor", today=date(2026, 12, 19))
    assert md.name == "2026-12-19-sahte-sahte-model.md" and js.suffix == ".json"
    # Aynı çalıştırmayı önceki raporla karşılaştır; ek ad ve küme adı dosya adına girer.
    md2, _ = write_report(runs, TRUTH, provider, tmp_path / "rapor", today=date(2026, 12, 19), suffix="sinama-v2",
                          set_name="sinama", previous=js)
    assert md2.name == "2026-12-19-sahte-sahte-model-sinama-v2.md"
    compared = md2.read_text(encoding="utf-8")
    assert "Önceki raporla karşılaştırma" in compared and "Değişen madde yok" in compared
    assert "Küme: sınama" in compared
    text = md.read_text(encoding="utf-8")
    assert "Kabul kriteri 2" in text
    assert "| 7 |" in text and "| 19 | kaşe | model + PDF |" in text
    assert "0266 612 14 00" in text  # alan farkı listelenir
    assert "belge kaynağına göre" in text and "PDF yapı incelemesi" in text and "koşul bazında" in text
    assert "ek1_07.pdf | 1 | (401, 437, 541, 487)" in text
    data = json.loads(js.read_text(encoding="utf-8"))
    assert data["judge_prompt_version"] and data["marks_prompt_version"]
    assert data["runs"][0]["judgement"] and data["runs"][0]["marks_judgement"]


def test_ek1a_has_only_item_0_label():
    doc = next(d for d in DOCS if d.name == "ek1_20.pdf")
    assert set(doc.labels) == {0}


def test_set_without_ground_truth_is_loaded(tmp_path):
    """Sınama kümesinin alanlar.json'u olmayabilir: alan okuma ölçülmez, maddeler ölçülür."""
    import shutil

    from denetim.degerlendirme.veri import load_ground_truth, load_test_set

    (tmp_path / "belgeler").mkdir()
    shutil.copy(DOCS[0].path, tmp_path / "belgeler" / "tarama_01.pdf")
    (tmp_path / "belgeler.csv").write_text(
        "belge,sablon,stil,yukleme_zamani,kaynak,aciklama,bilincli_hatalar\n"
        "tarama_01.pdf,rev01,tarama,2026-06-20T10:00:00+03:00,gercek_tarama,Temiz.,—\n", encoding="utf-8")
    (tmp_path / "etiketler.csv").write_text("belge,madde,beklenen\ntarama_01.pdf,19,dogru\n", encoding="utf-8")
    [doc] = load_test_set(tmp_path)
    assert doc.source == "gercek_tarama" and doc.labels == {19: True}
    assert load_ground_truth(tmp_path) == {}
