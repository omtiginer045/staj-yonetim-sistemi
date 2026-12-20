"""PDF sayfalarını görsel dil modeline gönderilecek resimlere çevirir."""

import pymupdf

RENDER_DPI = 200  # formdaki 8 puntoluk yazı yaklaşık 22 piksel yüksekliğinde olur
MAX_PAGES = 4  # EK-1 tek sayfadır; taşmış formlar için birkaç sayfaya izin verilir
JPEG_QUALITY = 90  # PNG'nin yaklaşık onda biri boyutunda; küçük yazı okunaklı kalır
IMAGE_MIME_TYPE = "image/jpeg"


class UnreadablePdfError(ValueError):
    """Dosya açılamıyor ya da sayfası yok: öğrenci belgeyi yeniden yüklemeli (POST /denetim → 422)."""


def render_pages(pdf: bytes, *, dpi: int = RENDER_DPI, max_pages: int = MAX_PAGES) -> list[bytes]:
    """Her sayfayı JPEG olarak döndürür (en fazla `max_pages` sayfa)."""
    try:
        doc = pymupdf.open(stream=pdf, filetype="pdf")
    except Exception as exc:  # PyMuPDF bozuk dosyada farklı hata türleri fırlatır
        raise UnreadablePdfError("Dosya okunabilir bir PDF değil.") from exc
    if doc.page_count == 0:
        raise UnreadablePdfError("PDF'te sayfa yok.")
    return [
        page.get_pixmap(dpi=dpi, alpha=False).tobytes("jpeg", jpg_quality=JPEG_QUALITY)
        for page in list(doc)[:max_pages]
    ]
