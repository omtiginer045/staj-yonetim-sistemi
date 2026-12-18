from datetime import date

import pytest

from denetim.takvim.veri import AcademicCalendar, calendar_from_dict


def test_calendar_file_has_every_year(calendar):
    assert [year.name for year in calendar.academic_years] == ["2022-23", "2023-24", "2024-25", "2025-26", "2026-27"]


@pytest.mark.parametrize(
    "summer, makeup_end, fall_start",
    [
        (2023, date(2023, 7, 7), date(2023, 10, 2)),
        (2024, date(2024, 6, 14), date(2024, 9, 9)),
        (2025, date(2025, 6, 20), date(2025, 9, 22)),
        (2026, date(2026, 7, 14), date(2026, 9, 14)),
        (2027, date(2027, 7, 2), None),  # 2027-28 takvimi henüz yayımlanmadı
    ],
)
def test_year_for_summer(calendar, summer, makeup_end, fall_start):
    year = calendar.year_for_summer(summer)
    assert year.spring_makeup_end == makeup_end
    assert year.next_fall_start == fall_start


def test_year_for_summer_without_calendar(calendar):
    assert calendar.year_for_summer(2028) is None


@pytest.mark.parametrize(
    "day",
    [
        date(2023, 6, 27),  # Kurban Bayramı ilk günü
        date(2023, 7, 1),  # Kurban Bayramı son günü
        date(2024, 6, 17),
        date(2026, 7, 15),  # 15 Temmuz
        date(2027, 8, 30),  # 30 Ağustos
        date(2026, 10, 28),  # yarım gün, iş günü sayılmaz
        date(2026, 10, 29),
    ],
)
def test_holidays(calendar, day):
    assert calendar.is_holiday(day)


@pytest.mark.parametrize("day", [date(2023, 7, 2), date(2026, 7, 14), date(2026, 8, 31), date(2026, 10, 27)])
def test_not_holidays(calendar, day):
    assert not calendar.is_holiday(day)


def test_calendar_from_dict_matches_request_payload():
    calendar = calendar_from_dict(
        {
            "academic_years": [
                {"name": "2025-26", "spring_makeup_exams": {"start": "2026-07-08", "end": "2026-07-14"}, "next_fall_start": None}
            ],
            "holidays": [{"name": "Zafer Bayramı", "start": "2026-08-30", "end": "2026-08-30", "half_day": False}],
        }
    )
    assert calendar.year_for_summer(2026).next_fall_start is None
    assert calendar.is_holiday(date(2026, 8, 30))


def test_empty_calendar():
    empty = AcademicCalendar()
    assert empty.year_for_summer(2026) is None
    assert not empty.is_holiday(date(2026, 7, 15))
