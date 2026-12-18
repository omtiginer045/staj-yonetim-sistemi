from datetime import date

import pytest

from denetim.takvim.is_gunu import add_workdays, count_workdays, is_workday


@pytest.mark.parametrize(
    "start, end, saturday, expected",
    [
        (date(2026, 8, 3), date(2026, 8, 28), False, 20),  # kural belgesindeki doğru örnek
        (date(2026, 7, 20), date(2026, 8, 21), False, 25),  # Örnek 19
        (date(2026, 8, 3), date(2026, 8, 28), True, 23),  # 8, 15, 22 Ağustos cumartesileri de sayılır
        (date(2026, 8, 3), date(2026, 8, 25), True, 20),
        (date(2026, 7, 13), date(2026, 7, 17), False, 4),  # 15 Temmuz çarşamba
        (date(2024, 6, 17), date(2024, 6, 21), False, 2),  # Kurban Bayramı pazartesi–çarşamba
        (date(2027, 8, 30), date(2027, 9, 3), False, 4),  # 30 Ağustos pazartesi
        (date(2026, 8, 29), date(2026, 8, 30), True, 1),  # cumartesi sayılır, 30 Ağustos pazar ve tatil
        (date(2026, 8, 3), date(2026, 8, 3), False, 1),
        (date(2026, 8, 8), date(2026, 8, 9), False, 0),  # hafta sonu
    ],
)
def test_count_workdays(calendar, start, end, saturday, expected):
    assert count_workdays(start, end, calendar, saturday) == expected


def test_count_workdays_reversed_range_is_zero(calendar):
    assert count_workdays(date(2026, 8, 28), date(2026, 8, 3), calendar, False) == 0


@pytest.mark.parametrize(
    "start, count, saturday, expected",
    [
        (date(2026, 8, 3), 20, False, date(2026, 8, 28)),
        (date(2026, 7, 20), 20, False, date(2026, 8, 14)),
        (date(2026, 8, 3), 20, True, date(2026, 8, 25)),
        (date(2026, 7, 13), 5, False, date(2026, 7, 20)),  # 15 Temmuz atlanır
        (date(2026, 8, 1), 20, False, date(2026, 8, 28)),  # cumartesi başlangıç sayılmaz
        (date(2026, 7, 15), 1, False, date(2026, 7, 16)),  # tatilde başlangıç sayılmaz
    ],
)
def test_add_workdays(calendar, start, count, saturday, expected):
    assert add_workdays(start, count, calendar, saturday) == expected


def test_add_workdays_requires_positive_count(calendar):
    with pytest.raises(ValueError):
        add_workdays(date(2026, 8, 3), 0, calendar, False)


def test_is_workday(calendar):
    assert is_workday(date(2026, 8, 3), calendar, False)
    assert not is_workday(date(2026, 8, 8), calendar, False)  # cumartesi
    assert is_workday(date(2026, 8, 8), calendar, True)
    assert not is_workday(date(2026, 8, 9), calendar, True)  # pazar
    assert not is_workday(date(2026, 7, 15), calendar, False)
