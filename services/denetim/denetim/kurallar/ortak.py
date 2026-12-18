"""Denetim kurallarının ortak tanımları (docs/denetim_kurallari.md, "Ortak tanımlar").

Her tanım tek bir saf fonksiyondur; madde doğrulayıcıları bunları çağırır.
Kurallarda yazmayan durumlar için verilen kararlar docs/raporlar/02-kural-dogrulayicilari.md
dosyasında listelenir.
"""

import re
from datetime import date

BLANK_MARKERS = {"", "-", "—"}

MONTHS = {
    "ocak": 1,
    "şubat": 2,
    "mart": 3,
    "nisan": 4,
    "mayıs": 5,
    "haziran": 6,
    "temmuz": 7,
    "ağustos": 8,
    "eylül": 9,
    "ekim": 10,
    "kasım": 11,
    "aralık": 12,
}

_NUMERIC_DATE = re.compile(r"^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})$")
_NAMED_DATE = re.compile(r"^(\d{1,2})\s+(\S+)\s+(\d{4}|\d{2})$")
_PHONE_SEPARATORS = re.compile(r"[\s()\-–]")
_PHONE_CANDIDATE = re.compile(r"\+?[\d \t()\-–]{7,}")
_EMAIL_CANDIDATE = re.compile(r"[^\s@]+@[^\s@]+")
_EXTENSION = re.compile(r"^(?:dahili|dah\.)?\s*:?\s*(\d{2,6})$")


def tr_lower(text: str) -> str:
    """Türkçe kurallarına göre küçük harfe çevirir (I → ı, İ → i)."""
    return text.replace("I", "ı").replace("İ", "i").lower()


def is_blank(value: str | None) -> bool:
    """Boş sayılan değer: hiçbir şey yazılmamış ya da yalnızca "-", "—" veya "yok"."""
    if value is None:
        return True
    stripped = value.strip()
    return stripped in BLANK_MARKERS or tr_lower(stripped) == "yok"


def parse_yes_no(value: str | None) -> bool | None:
    """E/H alanı: E ve Evet → True, H ve Hayır → False; boş ya da başka bir değer → None.

    Büyük/küçük harf farkı gözetilmez. "Hayir" (ı yerine i) kabul edilmez.
    """
    if is_blank(value):
        return None
    normalized = tr_lower(value.strip())
    if normalized in {"e", "evet"}:
        return True
    if normalized in {"h", "hayır"}:
        return False
    return None


def _year(text: str) -> int:
    # İki haneli yıl 2000'li yıl olarak okunur: 26 → 2026.
    return 2000 + int(text) if len(text) == 2 else int(text)


def parse_date(value: str | None) -> date | None:
    """Tarih biçimi: gün, ay, yıl sırası; ayraç nokta, eğik çizgi ya da tire; ay yazıyla da olabilir.

    Tarih takvimde var olmalıdır. Geçersizse None döner.
    """
    if is_blank(value):
        return None
    text = value.strip()
    match = _NUMERIC_DATE.match(text)
    if match:
        day, month, year = int(match[1]), int(match[2]), _year(match[3])
    else:
        match = _NAMED_DATE.match(text)
        if not match or tr_lower(match[2]) not in MONTHS:
            return None
        day, month, year = int(match[1]), MONTHS[tr_lower(match[2])], _year(match[3])
    try:
        return date(year, month, day)
    except ValueError:
        return None


def is_valid_email(value: str | None) -> bool:
    """E-posta biçimi: tek "@", öncesi boş değil, alan adında en az bir nokta, boşluk yok."""
    if is_blank(value):
        return False
    text = value.strip()
    if any(ch.isspace() for ch in text) or text.count("@") != 1:
        return False
    local, domain = text.split("@")
    return bool(local) and "." in domain


def normalize_phone(value: str | None) -> str | None:
    """Telefon biçimine uyan numarayı önekleri atılmış rakamlar olarak döndürür; uymuyorsa None.

    Boşluk, tire ve parantez atılır (nokta atılmaz). Baştaki +90, 90 ya da 0'dan biri atılır.
    Kalan kısım 2, 3, 4, 5 ya da 850 ile başlayan 10 hane, ya da 444 ile başlayan 7 hanedir.
    """
    if is_blank(value):
        return None
    digits = _PHONE_SEPARATORS.sub("", value)
    if digits.startswith("+90"):
        digits = digits[3:]
    elif digits.startswith("90"):
        digits = digits[2:]
    elif digits.startswith("0"):
        digits = digits[1:]
    if not digits.isdigit():
        return None
    if len(digits) == 10 and (digits[0] in "2345" or digits.startswith("850")):
        return digits
    if len(digits) == 7 and digits.startswith("444"):
        return digits
    return None


def is_valid_phone(value: str | None) -> bool:
    return normalize_phone(value) is not None


def is_mobile_phone(value: str | None) -> bool:
    """Cep telefonu: telefon biçimine uyar, 10 hanedir ve 5 ile başlar."""
    digits = normalize_phone(value)
    return digits is not None and len(digits) == 10 and digits.startswith("5")


def is_extension(value: str | None) -> bool:
    """Dahili numara: 2–6 haneli rakam; önünde "dahili" ya da "dah." yazabilir."""
    if is_blank(value):
        return False
    return _EXTENSION.match(tr_lower(value.strip())) is not None


def find_phones(text: str | None) -> list[str]:
    """Kaşe gibi serbest bir metinde geçen, telefon biçimine uyan numaraları döndürür."""
    if not text:
        return []
    found = []
    for candidate in _PHONE_CANDIDATE.findall(text):
        digits = normalize_phone(candidate.strip())
        if digits is not None:
            found.append(digits)
    return found


def find_emails(text: str | None) -> list[str]:
    """Kaşe gibi serbest bir metinde geçen, e-posta biçimine uyan adresleri döndürür."""
    if not text:
        return []
    found = []
    for candidate in _EMAIL_CANDIDATE.findall(text):
        address = candidate.rstrip(".,;:)")
        if is_valid_email(address):
            found.append(address)
    return found
