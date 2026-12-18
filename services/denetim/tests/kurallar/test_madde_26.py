"""Madde 26: staj tarihleri staj yapmaya uygun mu (docs/denetim_kurallari.md)."""

from datetime import datetime, timezone

import pytest

from denetim.kurallar.alanlar import CheckContext, Ek1Fields
from denetim.kurallar.maddeler import RULE_CHECKS


@pytest.fixture
def ctx(calendar):
    return CheckContext(uploaded_at=datetime(2026, 6, 1, 10, 0, tzinfo=timezone.utc), calendar=calendar)


def check(ctx, days="20", start=None, end=None, saturday="H"):
    fields = Ek1Fields(internship_days=days, start_date=start, end_date=end, saturday_work=saturday)
    return RULE_CHECKS[26](fields, ctx)


def test_correct_example(ctx):
    # 03.08–28.08.2026: 20 iş günü; 30 Ağustos pazara denk geliyor.
    result = check(ctx, start="03.08.2026", end="28.08.2026")
    assert result.passed
    assert result.reason.startswith("Madde 26, staj tarihlerinin uygunluğu:")


@pytest.mark.parametrize("days", ["20", "20 gün", "20 iş günü", "20 İŞ GÜNÜ", " 20 "])
def test_day_field_accepted(ctx, days):
    assert check(ctx, days=days, start="03.08.2026", end="28.08.2026").passed


@pytest.mark.parametrize("days", [None, "", "—", "15", "25 gün", "yirmi", "20 hafta", "Yaz stajı"])
def test_day_field_rejected(ctx, days):
    result = check(ctx, days=days, start="03.08.2026", end="28.08.2026")
    assert not result.passed
    assert "gün sayısı" in result.reason.lower()


def test_example_19_too_many_workdays(ctx):
    # Örnek 19: 20.07–21.08.2026 arası 25 iş günü, formda 20 gün yazıyor.
    result = check(ctx, start="20.07.2026", end="21.08.2026")
    assert not result.passed
    assert "25 iş günü" in result.reason
    assert "14.08.2026" in result.reason  # 20 iş gününün bittiği gün


def test_too_few_workdays(ctx):
    result = check(ctx, start="03.08.2026", end="21.08.2026")
    assert not result.passed
    assert "15 iş günü" in result.reason


def test_example_01_overlaps_fall_semester(ctx):
    # Örnek 01: 21.09–13.10.2026, 14.09.2026'da başlayan güz yarıyılına denk geliyor.
    result = check(ctx, start="21.09.2026", end="13.10.2026")
    assert not result.passed
    assert "14.09.2026" in result.reason


def test_ending_on_fall_start_is_wrong(ctx):
    # 18.08–14.09.2026: 20 iş günü (30 Ağustos pazar), ama güz yarıyılının ilk günü bitiyor.
    result = check(ctx, start="18.08.2026", end="14.09.2026")
    assert not result.passed
    assert "güz" in result.reason


def test_ending_day_before_fall_start(ctx):
    assert check(ctx, start="17.08.2026", end="11.09.2026").passed


def test_starting_during_makeup_exams_is_wrong(ctx):
    # 2026 bahar bütünleme sınavları 08.07–14.07.2026.
    result = check(ctx, start="14.07.2026", end="10.08.2026")
    assert not result.passed
    assert "bütünleme" in result.reason


def test_starting_day_after_makeup_exams(ctx):
    # 15 Temmuz tatil; ilk iş günü 16 Temmuz.
    assert check(ctx, start="15.07.2026", end="12.08.2026").passed


def test_saturday_work_counts_saturdays(ctx):
    assert check(ctx, start="03.08.2026", end="25.08.2026", saturday="E").passed
    assert check(ctx, start="03.08.2026", end="25.08.2026", saturday="Evet").passed
    assert not check(ctx, start="03.08.2026", end="25.08.2026", saturday="H").passed


def test_invalid_saturday_field_does_not_count_saturdays(ctx):
    # Madde 13 ayrıca yanlış olur; burada cumartesiler yalnızca E/Evet ise sayılır.
    assert check(ctx, start="03.08.2026", end="28.08.2026", saturday=None).passed


def test_summer_2027_without_fall_start_is_wrong(ctx):
    # 05.07–02.08.2027: 20 iş günü (15 Temmuz perşembe), ama 2027-28 takvimi yayımlanmadığı için güz başlangıcı bilinmiyor.
    result = check(ctx, start="05.07.2027", end="02.08.2027")
    assert not result.passed
    assert "akademik takvim" in result.reason


def test_year_without_calendar_is_wrong(ctx):
    result = check(ctx, start="03.07.2028", end="28.07.2028")
    assert not result.passed
    assert "2028" in result.reason


def test_unreadable_dates(ctx):
    assert not check(ctx, start=None, end="28.08.2026").passed
    assert not check(ctx, start="03.08.2026", end="32.08.2026").passed
    assert not check(ctx, start="28.08.2026", end="03.08.2026").passed


def test_all_problems_are_reported_together(ctx):
    result = check(ctx, days="15", start="20.07.2026", end="21.08.2026")
    assert "gün sayısı" in result.reason.lower()
    assert "25 iş günü" in result.reason


def test_empty_calendar_is_wrong():
    no_calendar = CheckContext(uploaded_at=datetime(2026, 6, 1, tzinfo=timezone.utc))
    result = check(no_calendar, start="03.08.2026", end="28.08.2026")
    assert not result.passed
    assert "akademik takvim" in result.reason
