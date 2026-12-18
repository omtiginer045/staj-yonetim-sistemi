"""İş günü hesabı (madde 26; ileride Bilgi Merkezi'ndeki tarih hesaplayıcısı, GR-08).

Pazar ve bayramlar iş günü değildir. Cumartesi, madde 13'te E/Evet yazıyorsa iş günüdür.
"""

from datetime import date, timedelta

from denetim.takvim.veri import AcademicCalendar

SATURDAY, SUNDAY = 5, 6


def is_workday(day: date, calendar: AcademicCalendar, saturday_work: bool) -> bool:
    if day.weekday() == SUNDAY or calendar.is_holiday(day):
        return False
    return day.weekday() != SATURDAY or saturday_work


def count_workdays(start: date, end: date, calendar: AcademicCalendar, saturday_work: bool) -> int:
    """Başlama ve bitiş günleri dahil, aradaki iş günü sayısı."""
    days = (end - start).days + 1
    return sum(is_workday(start + timedelta(days=offset), calendar, saturday_work) for offset in range(max(days, 0)))


def add_workdays(start: date, count: int, calendar: AcademicCalendar, saturday_work: bool) -> date:
    """Başlama günü dahil `count` iş gününün son günü (stajın bitmesi gereken gün)."""
    if count < 1:
        raise ValueError("count en az 1 olmalıdır.")
    day, counted = start, 0
    while True:
        if is_workday(day, calendar, saturday_work):
            counted += 1
            if counted == count:
                return day
        day += timedelta(days=1)
