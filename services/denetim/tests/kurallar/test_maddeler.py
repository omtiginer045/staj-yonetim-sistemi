"""Kuralla karar verilen maddeler (docs/denetim_kurallari.md, "Kurallar").

Örnek numaraları kural belgesindeki 19 örnek belgelik inceleme kümesine aittir.
"""

from datetime import datetime, timezone

import pytest

from denetim.kurallar.alanlar import CheckContext, Ek1Fields, Stamp
from denetim.kurallar.maddeler import RULE_CHECKS, run_rule_checks

# 1 Haziran 2026, 13:00 Türkiye saati
CTX = CheckContext(uploaded_at=datetime(2026, 6, 1, 10, 0, tzinfo=timezone.utc))

VALID_TC = "10000000146"
VALID_FOREIGN_TC = "99123456740"


def check(item: int, ctx: CheckContext = CTX, **fields):
    return RULE_CHECKS[item](Ek1Fields(**fields), ctx)


def test_registry_covers_rule_items():
    assert sorted(RULE_CHECKS) == [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 21, 26]


def test_result_json_shape():
    result = check(1, student_number="202313709045")
    assert result.to_dict() == {
        "madde": 1,
        "sonuc": "dogru",
        "gerekce": result.reason,
        "okunan_deger": "202313709045",
        "karar_turu": "kural",
    }
    assert result.reason.startswith("Madde 1, öğrenci numarası:")


def test_run_rule_checks_returns_every_item_in_order():
    results = run_rule_checks(Ek1Fields(), CTX)
    assert [r.item for r in results] == sorted(RULE_CHECKS)
    assert not any(r.passed for r in results)  # boş formda her madde yanlış


# --- Madde 1: öğrenci numarası ---------------------------------------------------------


@pytest.mark.parametrize("value", ["202313709045", "201513709001", "202613709999"])
def test_item_1_accepts(value):
    assert check(1, student_number=value).passed


@pytest.mark.parametrize(
    "value",
    [
        "201213709045",  # yıl 2015'ten önce
        "20231370904",  # 11 hane
        "202713709045",  # yükleme yılından (2026) sonra
        "202323709045",  # ikinci öğretim değil, 1 olmalı
        "202313710045",  # bölüm kodu 09 değil
        "2023 13709045",
        None,
    ],
)
def test_item_1_rejects(value):
    assert not check(1, student_number=value).passed


def test_item_1_upper_year_follows_upload_year():
    ctx_2027 = CheckContext(uploaded_at=datetime(2027, 3, 1, tzinfo=timezone.utc))
    assert check(1, ctx=ctx_2027, student_number="202713709045").passed


# --- Madde 2: öğrenci adı soyadı ----------------------------------------------------------


@pytest.mark.parametrize("value", ["Ali Yılmaz", "Ayşe Nur ÇELİK", "Şükrü Öğüt", "José García"])
def test_item_2_accepts(value):
    assert check(2, student_name=value).passed


@pytest.mark.parametrize(
    "value",
    [None, "", "Yılmaz", "Ali Y", "A Yılmaz", "Ali Yılmaz2", "Ayşe-Nur Yılmaz", "Can O'Brien", "H. Alper Yılmaz"],
)
def test_item_2_rejects(value):
    assert not check(2, student_name=value).passed


# --- Madde 3: TC kimlik numarası ------------------------------------------------------------


@pytest.mark.parametrize("value", [VALID_TC, "12345678950", f"{VALID_TC} / T.C.", f"{VALID_TC} / Türk"])
def test_item_3_accepts(value):
    assert check(3, tc_number=value).passed


@pytest.mark.parametrize(
    "value",
    [
        None,
        "1000000014",  # 10 hane
        "10000000147",  # 11. hane yanlış
        "10000000156",  # 10. hane yanlış
        "01234567890",  # 0 ile başlıyor
        "1000000014a",
    ],
)
def test_item_3_rejects(value):
    assert not check(3, tc_number=value).passed


def test_item_3_foreign_number_without_nationality_is_wrong():
    # Örnek 01: numara 99 ile başlıyor, uyruk yazılmamış.
    result = check(3, tc_number=VALID_FOREIGN_TC)
    assert not result.passed
    assert "uyruk" in result.reason


def test_item_3_foreign_number_with_nationality():
    assert check(3, tc_number=VALID_FOREIGN_TC, nationality="Azerbaycan").passed
    assert check(3, tc_number=f"{VALID_FOREIGN_TC} / Azerbaycan").passed


# --- Madde 4: öğrencinin e-postası ve telefonu ------------------------------------------------


def test_item_4_accepts_email_and_mobile():
    assert check(4, student_email="ali@ogr.balikesir.edu.tr", student_phone="0532 123 45 67").passed


def test_item_4_missing_phone_is_wrong():
    # Örnek 03 ve 16: telefon yazılmamış, yalnızca e-posta var.
    result = check(4, student_email="ali@gmail.com")
    assert not result.passed
    assert "telefon" in result.reason


@pytest.mark.parametrize(
    "email, phone",
    [
        (None, "0532 123 45 67"),
        ("ali@gmail", "0532 123 45 67"),
        ("ali@gmail.com", "0216 234 34 10"),  # sabit hat, cep olmalı
        ("ali@gmail.com", "444 1 234"),
    ],
)
def test_item_4_rejects(email, phone):
    assert not check(4, student_email=email, student_phone=phone).passed


# --- Madde 5, 6, 16: yalnızca doluluk ----------------------------------------------------------


@pytest.mark.parametrize("item, field", [(5, "company_name"), (6, "company_activity"), (16, "authority_title")])
def test_filled_fields(item, field):
    assert check(item, **{field: "ABC Yazılım A.Ş."}).passed
    assert not check(item, **{field: None}).passed
    assert not check(item, **{field: "—"}).passed
    assert not check(item, **{field: "yok"}).passed


def test_item_5_company_name_from_stamp():
    # Örnek 07: firma adı alanına kaşe basılmış; model kaşedeki adı alanın değeri olarak okur.
    assert check(5, company_name="ABC BİLİŞİM HİZMETLERİ LTD. ŞTİ.").passed


def test_item_16_title_from_name_stamp():
    # Örnek 06: isim kaşesinde "Daire Başkanı" yazıyor.
    assert check(16, authority_title="Daire Başkanı").passed


# --- Madde 7: firma telefonu ---------------------------------------------------------------------


@pytest.mark.parametrize("value", ["0850 222 07 24", "+90 216 234 3410", "444 1 234"])
def test_item_7_accepts(value):
    assert check(7, company_phones=(value,)).passed


def test_item_7_short_number_is_wrong():
    # Örnek 06: 612 1400 (kısa numara).
    result = check(7, company_phones=("612 1400",))
    assert not result.passed
    assert result.reason == "Madde 7, firma telefonu: 612 1400 kısa numara; 10 haneli numara yazılmalı."


def test_item_7_extension_is_wrong():
    result = check(7, company_phones=("10116",))
    assert not result.passed
    assert "dahili numara" in result.reason


def test_item_7_dotted_number_reason():
    result = check(7, company_phones=("0216.234.34.10",))
    assert not result.passed
    assert "telefon biçimine uymuyor" in result.reason


def test_item_7_one_valid_number_is_enough():
    assert check(7, company_phones=("612 1400", "0266 612 14 00")).passed


def test_item_7_stamp_exception():
    stamp = Stamp(present=True, text="ABC A.Ş. Tel: 0266 612 14 00")
    assert check(7, company_stamp=stamp).passed


def test_item_7_stamp_without_phone_does_not_help():
    stamp = Stamp(present=True, text="ABC A.Ş. Balıkesir")
    assert not check(7, company_stamp=stamp).passed


def test_item_7_filled_field_must_still_be_valid_with_stamp():
    stamp = Stamp(present=True, text="ABC A.Ş. Tel: 0266 612 14 00")
    assert not check(7, company_phones=("612 1400",), company_stamp=stamp).passed


def test_item_7_empty_without_stamp_is_wrong():
    assert not check(7).passed
    assert not check(7, company_phones=("—",)).passed


# --- Madde 8: firma e-postası --------------------------------------------------------------------


def test_item_8_accepts_valid_email():
    assert check(8, company_email="ik@abc.com.tr").passed


def test_item_8_empty_without_stamp_is_wrong():
    # Örnek 11: alan boş, kaşe de yok.
    assert not check(8).passed


def test_item_8_stamp_exception():
    stamp = Stamp(present=True, text="ABC A.Ş. info@abc.com.tr")
    assert check(8, company_stamp=stamp).passed
    assert not check(8, company_stamp=Stamp(present=True, text="ABC A.Ş.")).passed


def test_item_8_filled_field_must_still_be_valid():
    stamp = Stamp(present=True, text="ABC A.Ş. info@abc.com.tr")
    assert not check(8, company_email="ik@abc", company_stamp=stamp).passed


# --- Madde 11, 13, 14: E/H alanları ----------------------------------------------------------------


@pytest.mark.parametrize("item, field", [(11, "abroad"), (13, "saturday_work"), (14, "paid")])
@pytest.mark.parametrize("value", ["E", "H", "Evet", "Hayır", "hayır"])
def test_yes_no_items_accept(item, field, value):
    assert check(item, **{field: value}).passed


@pytest.mark.parametrize("item, field", [(11, "abroad"), (13, "saturday_work"), (14, "paid")])
@pytest.mark.parametrize("value", [None, "", "—", "Hayir", "X"])
def test_yes_no_items_reject(item, field, value):
    # Örnek 13 ve 14: alan boş. Örnek 10: yalnızca "—".
    assert not check(item, **{field: value}).passed


# --- Madde 12: staj tarihleri ------------------------------------------------------------------------


def test_item_12_accepts():
    assert check(12, start_date="03.08.2026", end_date="28.08.2026").passed
    assert check(12, start_date="3 Ağustos 2026", end_date="28/08/26").passed


@pytest.mark.parametrize(
    "start, end",
    [
        (None, "28.08.2026"),
        ("03.08.2026", None),
        ("31.06.2026", "28.08.2026"),  # takvimde yok
        ("28.08.2026", "03.08.2026"),  # başlama bitişten sonra
        ("03.08.2026", "03.08.2026"),  # başlama bitişten önce değil
    ],
)
def test_item_12_rejects(start, end):
    assert not check(12, start_date=start, end_date=end).passed


# --- Madde 15: yetkilinin adı soyadı -------------------------------------------------------------------


@pytest.mark.parametrize(
    "value",
    ["Doç. Dr. Hüseyin GÜNEŞ", "H. Alper Yılmaz", "Dr. Ali Yılmaz", "Dr. Yılmaz", "A. Yılmaz", "Ali Yılmaz", "Öğr.Gör. Ali Can"],
)
def test_item_15_accepts(value):
    assert check(15, authority_name=value).passed


@pytest.mark.parametrize("value", [None, "Dr.", "Dr. Prof.", "Yılmaz", "Ali Y.", "Ali Yılmaz2", "Ayşe-Nur Yılmaz", "Ali Y"])
def test_item_15_rejects(value):
    assert not check(15, authority_name=value).passed


# --- Madde 17: yetkilinin e-postası -----------------------------------------------------------------------


def test_item_17():
    assert check(17, authority_email="ali.yilmaz@abc.com.tr").passed
    assert not check(17).passed
    assert not check(17, authority_email="ali.yilmaz@abc").passed
    assert check(17, authority_stamp=Stamp(present=True, text="Ali YILMAZ ali@abc.com")).passed
    # Firma bölümündeki kaşe yetkili bölümü için istisna sağlamaz.
    assert not check(17, company_stamp=Stamp(present=True, text="ABC A.Ş. info@abc.com.tr")).passed


# --- Madde 18: yetkilinin telefonu -------------------------------------------------------------------------


def test_item_18_accepts_valid_phone():
    assert check(18, authority_phone="0532 123 45 67").passed


def test_item_18_extension_with_company_phone_on_form():
    # Örnek 06: firma numarası yazılıyken dahili numara 10116.
    assert check(18, authority_phone="10116", company_phones=("0266 612 14 00",)).passed


def test_item_18_extension_with_company_phone_on_stamp():
    stamp = Stamp(present=True, text="ABC A.Ş. Tel: 0266 612 14 00")
    assert check(18, authority_phone="Dahili 116", company_stamp=stamp).passed


def test_item_18_extension_without_company_phone_is_wrong():
    assert not check(18, authority_phone="10116").passed
    assert not check(18, authority_phone="10116", company_phones=("612 1400",)).passed


def test_item_18_empty():
    # Örnek 16: alan boş, kaşede de numara yok.
    assert not check(18, authority_stamp=Stamp(present=True, text="Ali YILMAZ Genel Müdür")).passed
    assert check(18, authority_stamp=Stamp(present=True, text="Ali YILMAZ 0532 123 45 67")).passed


def test_item_18_invalid_number():
    assert not check(18, authority_phone="612 1400", company_phones=("0266 612 14 00",)).passed


# --- Madde 21: onay tarihi ve teslim ------------------------------------------------------------------------
# Yükleme günü: 1 Haziran 2026 (Türkiye saati).


def test_item_21_accepts():
    assert check(21, approval_date="01.06.2026", start_date="21.06.2026").passed
    assert check(21, approval_date="20.05.2026", start_date="03.08.2026").passed


def test_item_21_approval_after_upload_is_wrong():
    result = check(21, approval_date="02.06.2026", start_date="03.08.2026")
    assert not result.passed
    assert "yükleme" in result.reason


def test_item_21_less_than_20_days_is_wrong():
    result = check(21, approval_date="01.06.2026", start_date="20.06.2026")
    assert not result.passed
    assert "20 gün" in result.reason


@pytest.mark.parametrize("approval, start", [(None, "03.08.2026"), ("32.05.2026", "03.08.2026"), ("01.06.2026", None)])
def test_item_21_missing_dates(approval, start):
    assert not check(21, approval_date=approval, start_date=start).passed


def test_item_21_upload_day_uses_turkey_time():
    # 31 Mayıs 2026 22:30 UTC = 1 Haziran 2026 01:30 Türkiye saati.
    late = CheckContext(uploaded_at=datetime(2026, 5, 31, 22, 30, tzinfo=timezone.utc))
    assert check(21, ctx=late, approval_date="01.06.2026", start_date="21.06.2026").passed


def test_context_requires_timezone():
    with pytest.raises(ValueError):
        CheckContext(uploaded_at=datetime(2026, 6, 1))
