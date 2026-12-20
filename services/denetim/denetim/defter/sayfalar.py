"""Defter sayfalarının modele gidecek resimleri ve kopya sayfa için algısal özetleri (yalnızca PyMuPDF)."""

import pymupdf

from denetim.pdf.sayfalar import IMAGE_MIME_TYPE, JPEG_QUALITY, UnreadablePdfError
from denetim.pdf.yapi import dhash

LOGBOOK_DPI = 150  # 20+ sayfa tek istekte gider; el yazısı ve imza bu çözünürlükte seçilir
MAX_LOGBOOK_PAGES = 40
HASH_DPI = 72
MARKS_DPI = 200  # imza ve kaşe kesitleri (EK-1'deki kesitlerle aynı yaklaşım)
MARKS_TOP = 0.70  # kesit sayfanın alt %30'u: bölümün defter sayfasında imza/kaşe alanı altta (rapor 12, varsayım)
BODY_TOP, BODY_BOTTOM = 0.15, 0.80  # özet sayfa gövdesinden alınır: ortak başlık ve imza/kaşe alanı dışarıda

__all__ = ["IMAGE_MIME_TYPE", "MAX_LOGBOOK_PAGES", "TooManyPagesError", "open_logbook", "page_images", "page_hashes", "mark_crops"]


class TooManyPagesError(UnreadablePdfError):
    """Defter sayfa sınırını aşıyor (POST /defter → 422)."""


def open_logbook(pdf: bytes) -> pymupdf.Document:
    try:
        doc = pymupdf.open(stream=pdf, filetype="pdf")
    except Exception as exc:  # PyMuPDF bozuk dosyada farklı hata türleri fırlatır
        raise UnreadablePdfError("Dosya okunabilir bir PDF değil.") from exc
    if doc.page_count == 0:
        raise UnreadablePdfError("PDF'te sayfa yok.")
    if doc.page_count > MAX_LOGBOOK_PAGES:
        raise TooManyPagesError(f"Defter en çok {MAX_LOGBOOK_PAGES} sayfa olabilir; bu PDF {doc.page_count} sayfa.")
    return doc


def page_images(doc: pymupdf.Document, dpi: int = LOGBOOK_DPI) -> list[bytes]:
    return [page.get_pixmap(dpi=dpi, alpha=False).tobytes("jpeg", jpg_quality=JPEG_QUALITY) for page in doc]


def page_hashes(doc: pymupdf.Document) -> dict[int, str]:
    """Sayfa numarası (1'den) → gövde bölgesinin algısal özeti."""
    hashes = {}
    for number, page in enumerate(doc, start=1):
        r = page.rect
        clip = pymupdf.Rect(r.x0, r.y0 + r.height * BODY_TOP, r.x1, r.y0 + r.height * BODY_BOTTOM)
        hashes[number] = dhash(page.get_pixmap(dpi=HASH_DPI, clip=clip, alpha=False))
    return hashes


def mark_crops(doc: pymupdf.Document, pages: list[int]) -> dict[int, bytes]:
    """Sayfa numarası (1'den) → sayfanın alt kısmının JPEG kesiti (imza ve kaşe alanı)."""
    crops = {}
    for number in pages:
        page = doc[number - 1]
        r = page.rect
        clip = pymupdf.Rect(r.x0, r.y0 + r.height * MARKS_TOP, r.x1, r.y1)
        crops[number] = page.get_pixmap(dpi=MARKS_DPI, clip=clip, alpha=False).tobytes("jpeg", jpg_quality=JPEG_QUALITY)
    return crops
