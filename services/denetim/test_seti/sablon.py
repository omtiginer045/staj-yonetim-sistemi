"""EK-1 formunun alan kutuları ve forma metin yazma.

Koordinatlar PDF noktasıdır (1/72 inç, A4: 595 × 842) ve ek1_rev00.pdf'teki tablo
çizgilerinden ölçülmüştür. Revizyon 01 aynı düzendedir.
"""

import pymupdf

from test_seti import yollar

Rect = tuple[float, float, float, float]

CELLS: dict[str, Rect] = {
    # Öğrencinin
    "tc": (158, 219, 278, 234),
    "student_name": (158, 234, 278, 248),
    "birth_date": (158, 248, 278, 272),
    "student_number": (158, 272, 278, 287),
    "previous": (399, 219, 560, 272),
    "student_contact": (399, 272, 560, 287),
    # Staj yapılan yerin
    "company_name": (142, 299, 261, 318),
    "company_activity": (142, 318, 261, 332),
    "company_phone": (142, 332, 261, 347),
    "company_fax": (142, 347, 261, 362),
    "company_email": (142, 362, 261, 376),
    "employee_count": (142, 376, 261, 391),
    "engineer_count": (142, 391, 261, 415),
    "abroad": (432, 299, 560, 318),
    "start_date": (432, 318, 560, 332),
    "end_date": (432, 332, 560, 347),
    "internship_type_days": (432, 347, 560, 376),
    "saturday_work": (432, 376, 560, 391),
    "paid": (432, 391, 560, 415),
    # İşveren veya yetkilinin
    "authority_name": (120, 427, 560, 441),
    "authority_title": (120, 441, 383, 456),
    "authority_email": (120, 456, 383, 471),
    "authority_phone": (120, 471, 383, 485),
    # Öğrencinin onayı
    "approval_date": (64, 622, 140, 635),
}

SIGN_STAMP_BOX: Rect = (383, 441, 560, 485)  # "İmza / Kaşe"
STUDENT_SIGNATURE_AREA: Rect = (168, 596, 288, 640)  # "İmza:" yanından başlar
COMPANY_SECTION: Rect = (142, 299, 261, 415)  # firma bilgilerinin değer sütunu

HEADER_CELLS: dict[str, Rect] = {
    "document_no": (470, 19, 559, 36),
    "first_published": (470, 36, 559, 51),
    "revision_date": (470, 51, 559, 65),
    "revision_no": (470, 65, 559, 80),
    "page_no": (470, 80, 559, 97),
}
TITLE_RECT: Rect = (110, 72, 396, 87)  # "ZORUNLU STAJ KABUL FORMU (Yaz stajı)"
HEADER_TEXT_X = 471.2

REV01_HEADER = {"revision_date": "08.07.2026", "revision_no": "01"}  # ek1_rev01.docx

_FONTS = {
    "regular": ("SFreg", yollar.FONT_REGULAR),
    "bold": ("SFbold", yollar.FONT_BOLD),
    "times_bold": ("SFtimesb", yollar.FONT_TIMES_BOLD),
    "hand": ("SFhand", yollar.FONT_HANDWRITING),
}


def _font(page: pymupdf.Page, key: str) -> tuple[str, pymupdf.Font]:
    name, path = _FONTS[key]
    page.insert_font(fontname=name, fontfile=str(path))
    return name, pymupdf.Font(fontfile=str(path))


def _baseline(rect: Rect, size: float) -> float:
    return (rect[1] + rect[3]) / 2 + size * 0.35


def write(
    page: pymupdf.Page,
    rect: Rect,
    text: str,
    *,
    font: str = "regular",
    size: float = 8.0,
    color: tuple[float, float, float] = (0, 0, 0),
    padding: float = 3.0,
) -> None:
    """Metni kutunun sol ortasına yazar; sığmazsa küçültür, yine sığmazsa iki satıra böler."""
    if not text:
        return
    name, fnt = _font(page, font)
    width = rect[2] - rect[0] - 2 * padding
    height = rect[3] - rect[1]
    for candidate in (size, size - 0.5, size - 1, size - 1.5, size - 2):
        if fnt.text_length(text, fontsize=candidate) <= width:
            page.insert_text((rect[0] + padding, _baseline(rect, candidate)), text, fontname=name, fontsize=candidate, color=color)
            return
    if height >= 2 * size + 2:
        box = pymupdf.Rect(rect[0] + padding, rect[1] + 1, rect[2] - padding, rect[3])
        for candidate in (size, size - 1, size - 2):
            if page.insert_textbox(box, text, fontname=name, fontsize=candidate, color=color) >= 0:
                return
    smallest = size - 2.5
    page.insert_text((rect[0] + padding, _baseline(rect, smallest)), text, fontname=name, fontsize=smallest, color=color)


def _blank(page: pymupdf.Page, rect: Rect) -> None:
    """Kutudaki matbu metni siler; çizgilere ve resimlere dokunmaz."""
    inner = pymupdf.Rect(rect[0] + 0.8, rect[1] + 0.8, rect[2] - 0.8, rect[3] - 0.8)
    page.add_redact_annot(inner, fill=(1, 1, 1))
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)


def set_header(page: pymupdf.Page, key: str, text: str, *, handwriting: bool = False) -> None:
    """Başlık kutusundaki bir değeri değiştirir (boş bırakmak için text="")."""
    rect = HEADER_CELLS[key]
    _blank(page, rect)
    if handwriting:
        write(page, rect, text, font="hand", size=8.5, color=(0.1, 0.15, 0.55), padding=2)
    elif text:
        name, _ = _font(page, "times_bold")
        page.insert_text((HEADER_TEXT_X, _baseline(rect, 8)), text, fontname=name, fontsize=8)


def set_title(page: pymupdf.Page, title: str) -> None:
    """Başlıktaki form adını değiştirir (ör. "(Yaz stajı)" yerine "(Dönem İçi)")."""
    _blank(page, TITLE_RECT)
    name, fnt = _font(page, "times_bold")
    x = (TITLE_RECT[0] + TITLE_RECT[2]) / 2 - fnt.text_length(title, fontsize=11) / 2
    page.insert_text((x, 82.9), title, fontname=name, fontsize=11)


def make_rev01() -> None:
    """Revizyon 01 şablonunu üretir.

    Resmî Revizyon 01 yalnızca Word (.docx) olarak yayımlanmıştır ve metni Revizyon 00 ile
    aynıdır; farkı başlık kutusundadır. Bu yüzden Revizyon 00 PDF'ine .docx'teki başlık
    değerleri yazılır.
    """
    doc = pymupdf.open(yollar.EK1_REV00)
    page = doc[0]
    for key, value in REV01_HEADER.items():
        set_header(page, key, value)
    doc.save(yollar.EK1_REV01, garbage=3, deflate=True, no_new_id=True)
