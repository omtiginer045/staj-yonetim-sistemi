"""Kuralla karar verilen maddelerin doğrulayıcıları (docs/denetim_kurallari.md, "Kurallar").

Her doğrulayıcı saf bir fonksiyondur: modelin okuduğu ham alanları (Ek1Fields) ve denetim
bağlamını (CheckContext) alır, madde sonucunu (ItemResult) döndürür. Madde 26 iş günü hesabı
için denetim/takvim modülünü ve bağlamdaki akademik takvimi kullanır.
"""

import re
from collections.abc import Callable
from datetime import date

from denetim.kurallar.alanlar import CheckContext, Ek1Fields, Stamp
from denetim.kurallar.ortak import (
    find_emails,
    find_phones,
    is_blank,
    is_extension,
    is_mobile_phone,
    is_valid_email,
    is_valid_phone,
    parse_date,
    parse_yes_no,
    tr_lower,
)
from denetim.kurallar.sonuc import ItemResult
from denetim.takvim.is_gunu import add_workdays, count_workdays

FIRST_ENTRY_YEAR = 2015  # Bölüm 2015'te öğrenci almaya başladı.
MIN_SUBMISSION_DAYS = 20  # Formdaki not: staj başlangıcından yirmi (20) gün önce.
SUMMER_INTERNSHIP_WORKDAYS = 20  # Yaz stajı her zaman 20 iş günüdür (madde 26).

LABELS = {
    0: "belge türü",
    1: "öğrenci numarası",
    2: "öğrencinin adı soyadı",
    3: "TC kimlik numarası",
    4: "öğrencinin e-postası ve telefonu",
    5: "firma adı",
    6: "faaliyet alanı",
    7: "firma telefonu",
    8: "firma e-postası",
    9: "firma çalışan sayısı",
    10: "mühendis sayısı ve alanı",
    11: "yurt dışı stajı",
    12: "staj başlama ve bitiş tarihleri",
    13: "cumartesi çalışma",
    14: "ücret",
    15: "yetkilinin adı soyadı",
    16: "yetkilinin görev unvanı",
    17: "yetkilinin e-postası",
    18: "yetkilinin telefonu",
    19: "kaşe",
    20: "yetkilinin imzası",
    21: "onay tarihi ve teslim",
    22: "öğrenci imzası",
    25: "form başlık kutusu",
    26: "staj tarihlerinin uygunluğu",
}

_STUDENT_NUMBER = re.compile(r"^(\d{4})13709\d{3}$")
_DAY_COUNT = re.compile(r"^(\d+)\s*(?:iş\s+)?(?:günü|gün)?$")
_ABBREVIATION = re.compile(r"^(?:[^\W\d_]+\.)+$")
_TC_WITH_SUFFIX = re.compile(r"^(\d+)(.*)$", re.DOTALL)

Check = Callable[[Ek1Fields, CheckContext], ItemResult]


def _result(item: int, passed: bool, detail: str, read_value: str | None) -> ItemResult:
    read = None if read_value is None else read_value.strip()
    return ItemResult(item=item, passed=passed, reason=f"Madde {item}, {LABELS[item]}: {detail}", read_value=read)


def _shown(value: str | None) -> str:
    return "alan boş" if is_blank(value) else value.strip()


def _is_letter_word(word: str) -> bool:
    return word.isalpha() and len(word) >= 2


def _name_problem(value: str | None) -> str | None:
    """Madde 2'deki ad-soyad kuralı; uyuyorsa None, uymuyorsa sorunun açıklaması."""
    if is_blank(value):
        return "alan boş; ad ve soyad yazılmalı."
    words = value.split()
    if not all(word.isalpha() for word in words):
        return f"{value.strip()} rakam ya da işaret içeriyor; yalnızca harf ve boşluk olmalı."
    if len(words) < 2:
        return f"{value.strip()} tek sözcük; ad ve soyad birlikte yazılmalı."
    if not all(len(word) >= 2 for word in words):
        return f"{value.strip()} tek harfli sözcük içeriyor; her sözcük en az iki harf olmalı."
    return None


def _phone_problem(value: str) -> str:
    """Telefon biçimine uymayan bir numaranın sorununu kısaca adlandırır."""
    if is_extension(value):
        return "dahili numara"
    if not re.search(r"[^\d\s()\-–+]", value) and len(re.sub(r"\D", "", value)) < 10:
        return "kısa numara"
    return "telefon biçimine uymuyor"


def _stamp_phones(*stamps: Stamp) -> list[str]:
    return [phone for stamp in stamps if stamp.present for phone in find_phones(stamp.text)]


def _stamp_emails(stamp: Stamp) -> list[str]:
    return find_emails(stamp.text) if stamp.present else []


def _filled(item: int, value: str | None) -> ItemResult:
    if is_blank(value):
        return _result(item, False, "alan boş; doldurulmalı.", value)
    return _result(item, True, f"{value.strip()} yazılmış.", value)


def _yes_no(item: int, value: str | None) -> ItemResult:
    if is_blank(value):
        return _result(item, False, "alan boş; E, H, Evet ya da Hayır yazılmalı.", value)
    if parse_yes_no(value) is None:
        return _result(item, False, f"{value.strip()} geçersiz; E, H, Evet ya da Hayır yazılmalı.", value)
    return _result(item, True, f"{value.strip()} geçerli.", value)


def _email_with_stamp(item: int, value: str | None, stamp: Stamp) -> ItemResult:
    if not is_blank(value):
        if is_valid_email(value):
            return _result(item, True, f"{value.strip()} geçerli.", value)
        return _result(item, False, f"{value.strip()} e-posta biçimine uymuyor.", value)
    if _stamp_emails(stamp):
        return _result(item, True, "alan boş, ancak bölüme basılan kaşede e-posta adresi var.", value)
    return _result(item, False, "alan boş ve kaşede e-posta adresi yok; geçerli bir e-posta yazılmalı.", value)


# --- Madde doğrulayıcıları ------------------------------------------------------------------------


def check_student_number(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    value = fields.student_number
    if is_blank(value):
        return _result(1, False, "alan boş; 12 haneli öğrenci numarası yazılmalı.", value)
    number = value.strip()
    if not (number.isdigit() and len(number) == 12):
        return _result(1, False, f"{number} 12 haneli bir sayı değil; numara 12 rakamdan oluşmalı.", value)
    match = _STUDENT_NUMBER.match(number)
    if not match:
        return _result(1, False, f"{number} YYYY13709NNN düzenine uymuyor.", value)
    year, last_year = int(match[1]), ctx.upload_date.year
    if not FIRST_ENTRY_YEAR <= year <= last_year:
        return _result(1, False, f"{number} giriş yılı {year}; yıl {FIRST_ENTRY_YEAR} ile {last_year} arasında olmalı.", value)
    return _result(1, True, f"{number} doğru biçimde.", value)


def check_student_name(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    problem = _name_problem(fields.student_name)
    if problem:
        return _result(2, False, problem, fields.student_name)
    return _result(2, True, f"{fields.student_name.strip()} geçerli.", fields.student_name)


def check_tc_number(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    value = fields.tc_number
    if is_blank(value):
        return _result(3, False, "alan boş; 11 haneli TC kimlik numarası yazılmalı.", value)
    match = _TC_WITH_SUFFIX.match(value.strip())
    suffix = match[2].strip() if match else ""
    if not match or len(match[1]) != 11 or any(ch.isdigit() for ch in suffix):
        return _result(3, False, f"{value.strip()} 11 haneli bir numara değil.", value)
    digits = [int(ch) for ch in match[1]]
    if digits[0] == 0:
        return _result(3, False, f"{match[1]} 0 ile başlıyor; ilk hane 0 olamaz.", value)
    tenth = (sum(digits[0:9:2]) * 7 - sum(digits[1:8:2])) % 10
    if digits[9] != tenth or digits[10] != sum(digits[:10]) % 10:
        return _result(3, False, f"{match[1]} geçerli bir kimlik numarası değil; kontrol haneleri tutmuyor.", value)
    nationality = fields.nationality if not is_blank(fields.nationality) else suffix.lstrip("/").strip()
    if match[1].startswith("99") and is_blank(nationality):
        return _result(3, False, f"{match[1]} yabancı kimlik numarası (99 ile başlıyor); uyruk da yazılmalı.", value)
    return _result(3, True, f"{match[1]} geçerli.", value)


def check_student_contact(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    email, phone = fields.student_email, fields.student_phone
    read = f"{_shown(email)} | {_shown(phone)}"
    problems = []
    if is_blank(email):
        problems.append("e-posta yazılmamış")
    elif not is_valid_email(email):
        problems.append(f"e-posta {email.strip()} biçime uymuyor")
    if is_blank(phone):
        problems.append("telefon yazılmamış")
    elif not is_mobile_phone(phone):
        problems.append(f"telefon {phone.strip()} cep telefonu değil; 5 ile başlayan 10 haneli numara yazılmalı")
    if problems:
        return _result(4, False, "; ".join(problems) + ".", read)
    return _result(4, True, f"e-posta {email.strip()} ve telefon {phone.strip()} geçerli.", read)


def check_company_name(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _filled(5, fields.company_name)


def check_company_activity(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _filled(6, fields.company_activity)


def check_company_phone(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    written = [phone.strip() for phone in fields.company_phones if not is_blank(phone)]
    read = ", ".join(written) if written else None
    if written:
        if any(is_valid_phone(phone) for phone in written):
            return _result(7, True, f"{read} geçerli.", read)
        problems = ", ".join(f"{phone} {_phone_problem(phone)}" for phone in written)
        return _result(7, False, f"{problems}; 10 haneli numara yazılmalı.", read)
    if _stamp_phones(fields.company_stamp):
        return _result(7, True, "alan boş, ancak firma bölümüne basılan kaşede telefon numarası var.", read)
    return _result(7, False, "alan boş ve kaşede telefon numarası yok; 10 haneli numara yazılmalı.", read)


def check_company_email(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _email_with_stamp(8, fields.company_email, fields.company_stamp)


def check_abroad(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _yes_no(11, fields.abroad)


def check_internship_dates(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    start_raw, end_raw = fields.start_date, fields.end_date
    read = f"{_shown(start_raw)} – {_shown(end_raw)}"
    if is_blank(start_raw) or is_blank(end_raw):
        return _result(12, False, "başlama ve bitiş tarihlerinin ikisi de yazılmalı.", read)
    start, end = parse_date(start_raw), parse_date(end_raw)
    invalid = [raw.strip() for raw, parsed in ((start_raw, start), (end_raw, end)) if parsed is None]
    if invalid:
        return _result(12, False, f"{', '.join(invalid)} geçerli bir tarih değil; gün.ay.yıl biçiminde yazılmalı.", read)
    if start >= end:
        return _result(12, False, f"başlama tarihi ({start_raw.strip()}) bitiş tarihinden ({end_raw.strip()}) önce olmalı.", read)
    return _result(12, True, f"{start_raw.strip()} – {end_raw.strip()} geçerli.", read)


def check_saturday_work(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _yes_no(13, fields.saturday_work)


def check_paid(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _yes_no(14, fields.paid)


def check_authority_name(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    value = fields.authority_name
    if is_blank(value):
        return _result(15, False, "alan boş; yetkilinin adı ve soyadı yazılmalı.", value)
    words = value.split()
    # Noktayla biten sözcükler unvan ya da baş harftir (Doç. Dr., H.); geri kalanı madde 2'ye uyar.
    if not all(_ABBREVIATION.match(word) or word.isalpha() for word in words):
        return _result(15, False, f"{value.strip()} rakam ya da işaret içeriyor; yalnızca harf ve boşluk olmalı.", value)
    if len(words) < 2 or _ABBREVIATION.match(words[-1]):
        return _result(15, False, f"{value.strip()} ad ve soyad içermiyor; ad ve soyad birlikte yazılmalı.", value)
    if not all(_ABBREVIATION.match(word) or _is_letter_word(word) for word in words):
        return _result(15, False, f"{value.strip()} tek harfli sözcük içeriyor; her sözcük en az iki harf olmalı.", value)
    return _result(15, True, f"{value.strip()} geçerli.", value)


def check_authority_title(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _filled(16, fields.authority_title)


def check_authority_email(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    return _email_with_stamp(17, fields.authority_email, fields.authority_stamp)


def check_authority_phone(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    value = fields.authority_phone
    if is_blank(value):
        if _stamp_phones(fields.authority_stamp):
            return _result(18, True, "alan boş, ancak yetkili bölümüne basılan kaşede telefon numarası var.", value)
        return _result(18, False, "alan boş ve kaşede telefon numarası yok; telefon numarası yazılmalı.", value)
    if is_valid_phone(value):
        return _result(18, True, f"{value.strip()} geçerli.", value)
    if is_extension(value):
        company_phone_written = any(is_valid_phone(phone) for phone in fields.company_phones) or _stamp_phones(
            fields.company_stamp, fields.authority_stamp
        )
        if company_phone_written:
            return _result(18, True, f"{value.strip()} dahili numara; firmanın telefon numarası yazılı.", value)
        return _result(
            18, False, f"{value.strip()} dahili numara, ancak firmanın telefon numarası formda ya da kaşede yazılı değil.", value
        )
    return _result(18, False, f"{value.strip()} {_phone_problem(value.strip())}; 10 haneli numara yazılmalı.", value)


def check_approval_and_submission(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    value = fields.approval_date
    if is_blank(value):
        return _result(21, False, "öğrenci onayı kısmına tarih yazılmamış.", value)
    approval = parse_date(value)
    if approval is None:
        return _result(21, False, f"{value.strip()} geçerli bir tarih değil; gün.ay.yıl biçiminde yazılmalı.", value)
    start = parse_date(fields.start_date)
    if start is None:
        return _result(21, False, "staj başlama tarihi okunamadığı için teslim süresi denetlenemedi.", value)
    upload = ctx.upload_date
    shown_upload = upload.strftime("%d.%m.%Y")
    if approval > upload:
        return _result(21, False, f"onay tarihi {value.strip()}, belgenin yükleme tarihinden ({shown_upload}) sonra.", value)
    days = (start - upload).days
    if days < MIN_SUBMISSION_DAYS:
        return _result(
            21,
            False,
            f"belge {shown_upload} tarihinde, staj başlangıcından {days} gün önce yüklenmiş; "
            f"en az {MIN_SUBMISSION_DAYS} gün önce yüklenmeliydi.",
            value,
        )
    return _result(21, True, f"onay tarihi {value.strip()}; belge staj başlangıcından {days} gün önce yüklenmiş.", value)


def _fmt(day: date) -> str:
    return day.strftime("%d.%m.%Y")


def _day_count_problem(value: str | None) -> str | None:
    target = SUMMER_INTERNSHIP_WORKDAYS
    if is_blank(value):
        return f"gün sayısı yazılmamış; yaz stajı {target} iş günüdür"
    match = _DAY_COUNT.match(tr_lower(value.strip()))
    if not match:
        return f"gün sayısı {value.strip()} okunamadı; {target} yazılmalı"
    if int(match[1]) != target:
        return f"gün sayısı {value.strip()} yazılmış; yaz stajı {target} iş günüdür"
    return None


def check_internship_period(fields: Ek1Fields, ctx: CheckContext) -> ItemResult:
    target = SUMMER_INTERNSHIP_WORKDAYS
    read = f"{_shown(fields.internship_days)} | {_shown(fields.start_date)} – {_shown(fields.end_date)}"
    problems = []
    day_problem = _day_count_problem(fields.internship_days)
    if day_problem:
        problems.append(day_problem)

    start, end = parse_date(fields.start_date), parse_date(fields.end_date)
    if start is None or end is None or start > end:
        problems.append("staj başlama ve bitiş tarihleri okunamadığı için tarihler denetlenemedi")
        return _result(26, False, "; ".join(problems) + ".", read)

    year = ctx.calendar.year_for_summer(start.year)
    if year is None:
        problems.append(
            f"{start.year} yazı için akademik takvim girilmemiş; komisyon takvimi girince belge yeniden denetlenecek"
        )
        return _result(26, False, "; ".join(problems) + ".", read)

    if start <= year.spring_makeup_end:
        problems.append(
            f"staj {_fmt(start)} tarihinde başlıyor; bahar bütünleme sınavları {_fmt(year.spring_makeup_end)} "
            "tarihinde bitiyor, staj bundan sonra başlamalı"
        )
    if year.next_fall_start is None:
        problems.append(
            f"{year.name} sonrasındaki güz yarıyılının başlangıcı akademik takvimde henüz yok; "
            "komisyon takvimi girince belge yeniden denetlenecek"
        )
    elif end >= year.next_fall_start:
        problems.append(
            f"staj {_fmt(end)} tarihinde bitiyor; güz yarıyılı {_fmt(year.next_fall_start)} "
            "tarihinde başlıyor, staj bundan önce bitmeli"
        )

    saturday_work = parse_yes_no(fields.saturday_work) is True
    workdays = count_workdays(start, end, ctx.calendar, saturday_work)
    if workdays != target:
        expected_end = add_workdays(start, target, ctx.calendar, saturday_work)
        problems.append(
            f"{_fmt(start)} – {_fmt(end)} arası {workdays} iş günü; {_fmt(start)} başlangıçla "
            f"{target} iş günü {_fmt(expected_end)} tarihinde biter"
        )

    if problems:
        return _result(26, False, "; ".join(problems) + ".", read)
    return _result(
        26, True, f"{_fmt(start)} – {_fmt(end)} arası {target} iş günü; staj dönemi akademik takvime uygun.", read
    )


RULE_CHECKS: dict[int, Check] = {
    1: check_student_number,
    2: check_student_name,
    3: check_tc_number,
    4: check_student_contact,
    5: check_company_name,
    6: check_company_activity,
    7: check_company_phone,
    8: check_company_email,
    11: check_abroad,
    12: check_internship_dates,
    13: check_saturday_work,
    14: check_paid,
    15: check_authority_name,
    16: check_authority_title,
    17: check_authority_email,
    18: check_authority_phone,
    21: check_approval_and_submission,
    26: check_internship_period,
}


def run_rule_checks(fields: Ek1Fields, ctx: CheckContext) -> list[ItemResult]:
    """Kuralla karar verilen bütün maddeleri madde sırasıyla denetler."""
    return [RULE_CHECKS[item](fields, ctx) for item in sorted(RULE_CHECKS)]
