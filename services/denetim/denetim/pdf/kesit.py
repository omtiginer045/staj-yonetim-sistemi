"""Kaşe ve imza kesitleri (madde 19, 20, 22): modelin bildirdiği yerden yüksek çözünürlüklü görüntü.

Model tam sayfayı gördüğünde sayfayı kendi içinde küçültür; kaşe ve imza birkaç yüz piksele iner.
Kesit, aynı bölgeyi belgenin kendi çözünürlüğüyle gösterir. Taranmış bir belgede 300 dpi'lık kesit
taramadaki ayrıntıdan fazlasını eklemez; yalnızca o ayrıntının küçültülmeden görülmesini sağlar.

Kesitler kayıpsız (PNG) çizilir: JPEG sıkıştırması kenar keskinliği ve zemin gibi ipuçlarını bozabilir.
Kesitte işaretin çevresi de bir payla yer alır, böylece model işareti çevresindeki matbu yazı ve
çizgilerle ("belgenin geri kalanı") karşılaştırabilir.
"""

import pymupdf

from denetim.pdf.sayfalar import UnreadablePdfError

CROP_DPI = 300
CROP_MARGIN = 0.03  # kutu her yönde sayfa boyutunun bu kadarı daha genişletilir (çevredeki matbu yazı)
FALLBACK_DPI = 150  # model yer bildirmezse sayfanın tamamı gönderilir


def _open(pdf: bytes) -> pymupdf.Document:
    try:
        return pymupdf.open(stream=pdf, filetype="pdf")
    except Exception as exc:  # PyMuPDF bozuk dosyada farklı hata türleri fırlatır
        raise UnreadablePdfError("Dosya okunabilir bir PDF değil.") from exc


def render_crop(pdf: bytes, page: int, rect: tuple[float, float, float, float], *, dpi: int = CROP_DPI) -> bytes:
    """Sayfanın `rect` bölgesini (PDF noktası) çevresiyle birlikte PNG olarak çizer."""
    doc = _open(pdf)
    target = doc[page]
    width, height = target.rect.width, target.rect.height
    dx, dy = CROP_MARGIN * width, CROP_MARGIN * height
    clip = pymupdf.Rect(rect[0] - dx, rect[1] - dy, rect[2] + dx, rect[3] + dy) & target.rect
    return target.get_pixmap(clip=clip, dpi=dpi, alpha=False).tobytes("png")


def render_full_page(pdf: bytes, page: int = 0, *, dpi: int = FALLBACK_DPI) -> bytes:
    doc = _open(pdf)
    return doc[min(max(page, 0), doc.page_count - 1)].get_pixmap(dpi=dpi, alpha=False).tobytes("png")
