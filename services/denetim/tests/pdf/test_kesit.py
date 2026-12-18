"""Kaşe ve imza kesitleri."""

import pymupdf
import pytest

from denetim.degerlendirme.veri import DATA_DIR
from denetim.pdf.kesit import CROP_DPI, render_crop, render_full_page

PDF = (DATA_DIR / "belgeler" / "ek1_11.pdf").read_bytes()


def test_crop_is_png_at_300_dpi_with_margin():
    png = render_crop(PDF, 0, (178, 599, 274, 637))
    pix = pymupdf.Pixmap(png)
    assert png[:4] == b"\x89PNG"
    margin_x, margin_y = 0.03 * 595.32, 0.03 * 841.92
    assert pix.width == pytest.approx((96 + 2 * margin_x) * CROP_DPI / 72, abs=2)
    assert pix.height == pytest.approx((38 + 2 * margin_y) * CROP_DPI / 72, abs=2)


def test_crop_is_clipped_to_page():
    pix = pymupdf.Pixmap(render_crop(PDF, 0, (0, 0, 50, 50)))
    assert pix.width == pytest.approx((50 + 0.03 * 595.32) * CROP_DPI / 72, abs=2)


def test_crop_shows_the_overlay_image():
    """Belge 11'deki yeşil zeminli imza resmi kesitte görünür (sayfanın kendisi gibi çizilir)."""
    pix = pymupdf.Pixmap(render_crop(PDF, 0, (178, 599, 274, 637)))
    r, g, b = pix.pixel(pix.width // 2, pix.height // 2)[:3]
    assert g > r and g > b  # yeşil zemin


def test_full_page_fallback():
    pix = pymupdf.Pixmap(render_full_page(PDF, 5))  # olmayan sayfa → son sayfa
    assert pix.width == pytest.approx(595.32 * 150 / 72, abs=2)


def test_invalid_pdf():
    with pytest.raises(ValueError):
        render_crop(b"pdf degil", 0, (0, 0, 10, 10))
