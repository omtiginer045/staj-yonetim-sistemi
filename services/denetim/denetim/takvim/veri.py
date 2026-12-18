"""Akademik takvim ve tatil verisi.

Takvim kodda sabit yazılmaz. Web uygulaması her denetim isteğinde takvimi bu yapıda gönderir
(calendar_from_dict); ilk veri depo kökündeki data/akademik_takvim.json dosyasındadır
(load_calendar).
"""

import json
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path


@dataclass(frozen=True)
class AcademicYear:
    name: str
    spring_makeup_end: date  # bahar bütünleme sınavlarının son günü
    next_fall_start: date | None  # sonraki güz yarıyılının ilk günü; yayımlanmadıysa None


@dataclass(frozen=True)
class AcademicCalendar:
    academic_years: tuple[AcademicYear, ...] = ()
    # Resmî ve dinî bayramlar. Yarım günler (28 Ekim) de iş günü sayılmadığı için buradadır.
    holidays: frozenset[date] = field(default_factory=frozenset)

    def year_for_summer(self, year: int) -> AcademicYear | None:
        """Bahar bütünleme sınavları verilen yılda biten eğitim yılı (o yılın yazı)."""
        for academic_year in self.academic_years:
            if academic_year.spring_makeup_end.year == year:
                return academic_year
        return None

    def is_holiday(self, day: date) -> bool:
        return day in self.holidays


def _date(text: str | None) -> date | None:
    return date.fromisoformat(text) if text else None


def _days(start: date, end: date) -> list[date]:
    return [start + timedelta(days=offset) for offset in range((end - start).days + 1)]


def calendar_from_dict(data: dict) -> AcademicCalendar:
    """data/akademik_takvim.json ve denetim isteğindeki takvim biçiminden AcademicCalendar üretir."""
    years = tuple(
        AcademicYear(
            name=item["name"],
            spring_makeup_end=_date(item["spring_makeup_exams"]["end"]),
            next_fall_start=_date(item.get("next_fall_start")),
        )
        for item in data.get("academic_years", [])
    )
    holidays = frozenset(
        day
        for item in data.get("holidays", [])
        for day in _days(_date(item["start"]), _date(item["end"]))
    )
    return AcademicCalendar(academic_years=years, holidays=holidays)


def load_calendar(path: Path) -> AcademicCalendar:
    return calendar_from_dict(json.loads(Path(path).read_text(encoding="utf-8")))
