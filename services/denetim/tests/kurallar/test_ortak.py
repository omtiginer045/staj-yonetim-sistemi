"""Ortak tanımlar (docs/denetim_kurallari.md, "Ortak tanımlar") ve onaylanan yorum kararları."""

from datetime import date

import pytest

from denetim.kurallar.ortak import (
    find_emails,
    find_phones,
    is_blank,
    is_extension,
    is_mobile_phone,
    is_valid_email,
    is_valid_phone,
    normalize_phone,
    parse_date,
    parse_yes_no,
    tr_lower,
)


def test_tr_lower_handles_turkish_i():
    assert tr_lower("HAYIR") == "hayır"
    assert tr_lower("İSTANBUL") == "istanbul"


# --- Boş sayılan değer ---------------------------------------------------------


@pytest.mark.parametrize("value", [None, "", "   ", "-", "—", "yok", "Yok", "YOK", " - "])
def test_blank_values(value):
    assert is_blank(value)


@pytest.mark.parametrize("value", ["H", "0", "x", "--", "yoktur"])
def test_non_blank_values(value):
    assert not is_blank(value)


# --- E/H alanı -------------------------------------------------------------------


@pytest.mark.parametrize(
    "value, expected",
    [
        ("E", True),
        ("Evet", True),
        ("evet", True),
        ("EVET", True),
        ("H", False),
        ("Hayır", False),
        ("hayır", False),
        ("HAYIR", False),
        (" h ", False),
    ],
)
def test_yes_no_accepted(value, expected):
    assert parse_yes_no(value) is expected


@pytest.mark.parametrize("value", [None, "", "—", "yok", "Hayir", "HAYİR", "X", "Var", "Yes"])
def test_yes_no_rejected(value):
    assert parse_yes_no(value) is None


# --- Tarih biçimi ----------------------------------------------------------------


@pytest.mark.parametrize(
    "value, expected",
    [
        ("03.08.2026", date(2026, 8, 3)),
        ("03/08/2026", date(2026, 8, 3)),
        ("03-08-2026", date(2026, 8, 3)),
        ("3 Ağustos 2026", date(2026, 8, 3)),
        ("3 ağustos 2026", date(2026, 8, 3)),
        ("3 AĞUSTOS 2026", date(2026, 8, 3)),
        ("3.8.2026", date(2026, 8, 3)),
        ("03.08.26", date(2026, 8, 3)),
        ("29.02.2024", date(2024, 2, 29)),
        ("1 Ocak 2027", date(2027, 1, 1)),
        ("31 Aralık 2026", date(2026, 12, 31)),
    ],
)
def test_dates_accepted(value, expected):
    assert parse_date(value) == expected


@pytest.mark.parametrize(
    "value",
    [
        None,
        "",
        "—",
        "31.02.2026",  # takvimde yok
        "29.02.2025",  # artık yıl değil
        "2026-08-03",  # sıra gün, ay, yıl olmalı
        "08.2026",
        "3 Ağu 2026",  # kısaltılmış ay adı
        "3 August 2026",
        "03 08 2026",
        "03.08.202",
    ],
)
def test_dates_rejected(value):
    assert parse_date(value) is None


# --- E-posta biçimi ----------------------------------------------------------------


@pytest.mark.parametrize("value", ["ali@gmail.com", "ali.veli@ogr.balikesir.edu.tr", " ik@firma.com.tr "])
def test_emails_accepted(value):
    assert is_valid_email(value)


@pytest.mark.parametrize(
    "value",
    [None, "", "yok", "ali@gmail", "@gmail.com", "ali@@gmail.com", "ali@a@b.com", "ali veli@gmail.com", "aligmail.com"],
)
def test_emails_rejected(value):
    assert not is_valid_email(value)


# --- Telefon biçimi ----------------------------------------------------------------


@pytest.mark.parametrize(
    "value, digits",
    [
        ("0850 222 07 24", "8502220724"),
        ("+90 216 234 3410", "2162343410"),
        ("444 1 234", "4441234"),
        ("0 (532) 123-45-67", "5321234567"),
        ("905321234567", "5321234567"),
        ("0266 612 14 00", "2666121400"),
        ("0 444 1 234", "4441234"),
    ],
)
def test_phones_accepted(value, digits):
    assert normalize_phone(value) == digits
    assert is_valid_phone(value)


@pytest.mark.parametrize(
    "value",
    [
        None,
        "",
        "612 1400",  # kısa numara (Örnek 06)
        "10116",  # dahili
        "0216.234.34.10",  # nokta ayraç kabul edilmez
        "0612 123 45 67",  # 6 ile başlayan 10 hane
        "+1 212 555 0100",
        "0532 123 45 6",
        "4441234 5",
        "+90 0532 123 45 67",  # yalnızca bir önek atılır
    ],
)
def test_phones_rejected(value):
    assert not is_valid_phone(value)


def test_mobile_phone_requires_5():
    assert is_mobile_phone("0532 123 45 67")
    assert not is_mobile_phone("0216 234 34 10")
    assert not is_mobile_phone("444 1 234")


@pytest.mark.parametrize("value", ["10116", "116", "Dahili 116", "dahili: 10116", "Dah. 22", "DAHİLİ 116"])
def test_extensions_accepted(value):
    assert is_extension(value)


@pytest.mark.parametrize("value", [None, "", "1", "1234567", "dahili", "0532 123 45 67", "116a"])
def test_extensions_rejected(value):
    assert not is_extension(value)


# --- Kaşe metninde arama ------------------------------------------------------------


def test_find_phones_in_stamp_text():
    text = "ABC YAZILIM A.Ş.\nTel: 0216 234 34 10 Faks: 0216 234 34 11\nKadıköy/İstanbul"
    assert find_phones(text) == ["2162343410", "2162343411"]


def test_find_phones_ignores_short_numbers():
    assert find_phones("Sicil No: 612 1400") == []
    assert find_phones(None) == []


def test_find_emails_in_stamp_text():
    assert find_emails("ABC A.Ş. info@abc.com.tr Kadıköy") == ["info@abc.com.tr"]
    assert find_emails("ABC A.Ş. Kadıköy") == []
    assert find_emails(None) == []
