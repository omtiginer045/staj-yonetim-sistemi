from pathlib import Path

import pytest

from denetim.takvim.veri import AcademicCalendar, load_calendar

# Depo kökündeki takvim verisi (docs/denetim_kurallari.md, "Akademik takvim").
CALENDAR_FILE = Path(__file__).resolve().parents[3] / "data" / "akademik_takvim.json"


@pytest.fixture(scope="session")
def calendar() -> AcademicCalendar:
    return load_calendar(CALENDAR_FILE)
