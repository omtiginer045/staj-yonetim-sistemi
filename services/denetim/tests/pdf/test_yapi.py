"""PDF yapı incelemesi: test setindeki gerçek PDF'lerle ve bellekte üretilen küçük PDF'lerle."""

import pymupdf
import pytest

from denetim.degerlendirme.veri import DATA_DIR
from denetim.pdf.yapi import SAME_IMAGE_MAX_DISTANCE, hamming, inspect_pdf

DOCS = DATA_DIR / "belgeler"


def _structure(name: str):
    return inspect_pdf((DOCS / name).read_bytes())


def _pdf_with_image(png: bytes, rect=(100, 100, 200, 160)) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842)
    page.insert_image(pymupdf.Rect(rect), stream=png)
    return doc.tobytes()


def _stamp_png(name: str) -> bytes:
    doc = pymupdf.open(DOCS / name)
    xref = max(doc[0].get_images(), key=lambda i: i[2] * i[3])[0]  # en büyük ayrı resim: kaşe
    return pymupdf.Pixmap(doc, xref).tobytes("png")


def test_scanned_page_is_a_scan_not_a_paste():
    structure = _structure("ek1_01.pdf")
    assert len(structure.images) == 1 and structure.images[0].page_scan
    assert structure.separate_images == ()
    assert structure.page_sizes == ((pytest.approx(595.32), pytest.approx(841.92)),)


def test_two_page_scan():
    structure = _structure("ek1_18.pdf")
    assert [i.page for i in structure.images] == [0, 1] and all(i.page_scan for i in structure.images)


def test_overlay_on_scan_is_a_separate_image_with_flat_background():
    structure = _structure("ek1_11.pdf")
    [overlay] = structure.separate_images
    assert overlay.rect == (177.5, 598.5, 274.5, 637.5)
    assert overlay.flat_background and overlay.background == "#76a870"
    assert overlay.dpi == pytest.approx(170, abs=1)


def test_digital_document_images_and_logo():
    images = _structure("ek1_06.pdf").separate_images
    assert len(images) == 4
    logo = next(i for i in images if i.rect[1] < 100)
    assert logo.background == "saydam"  # logo saydam zeminli; maskesi uygulanır
    marks = [i for i in images if i is not logo]
    assert all(i.flat_background for i in marks)


def test_identical_stamp_in_two_documents():
    stamp = lambda name: max(_structure(name).separate_images, key=lambda i: i.width_px * i.height_px)
    assert hamming(stamp("ek1_07.pdf").dhash, stamp("ek1_08.pdf").dhash) == 0
    assert hamming(stamp("ek1_06.pdf").dhash, stamp("ek1_07.pdf").dhash) > 3 * SAME_IMAGE_MAX_DISTANCE


def test_logo_is_identical_in_every_digital_document():
    logos = {next(i for i in _structure(n).separate_images if i.rect[1] < 100).dhash for n in ("ek1_06.pdf", "ek1_07.pdf", "ek1_08.pdf")}
    assert len(logos) == 1


def test_recompressed_stamp_is_still_the_same_image():
    """Aynı görüntü JPEG olarak yeniden sıkıştırılıp başka boyutta yerleştirilse de aynı sayılır."""
    original = _stamp_png("ek1_07.pdf")
    jpeg = pymupdf.Pixmap(original).tobytes("jpeg", jpg_quality=60)
    a = inspect_pdf(_pdf_with_image(original)).separate_images[0]
    b = inspect_pdf(_pdf_with_image(jpeg, rect=(300, 500, 380, 540))).separate_images[0]
    assert hamming(a.dhash, b.dhash) <= SAME_IMAGE_MAX_DISTANCE


def test_resampled_stamp_is_not_recognised():
    """Bilinen sınır: piksel boyutu değiştirilmiş (yeniden örneklenmiş) yazılı kaşe aynı sayılmaz.

    16×16 özette yazı ağırlıklı kaşenin hücreleri birbirine çok yakın; yeniden örnekleme bitleri değiştirir.
    Kuralın istediği "birebir tekrar"dır; bu durum rapor 06'da sınır olarak yazıldı.
    """
    pix = pymupdf.Pixmap(_stamp_png("ek1_07.pdf"))
    smaller = pymupdf.Pixmap(pix, int(pix.width * 0.7), int(pix.height * 0.7), None)
    a = inspect_pdf(_pdf_with_image(pix.tobytes("png"))).separate_images[0]
    b = inspect_pdf(_pdf_with_image(smaller.tobytes("png"))).separate_images[0]
    assert hamming(a.dhash, b.dhash) > SAME_IMAGE_MAX_DISTANCE


def test_photo_without_flat_background():
    # Yatay renk geçişi: kenarlar tek renk değil.
    pix = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 120, 60), False)
    for x in range(120):
        for y in range(60):
            pix.set_pixel(x, y, (x * 2, 255 - x * 2, (x * y) % 256))
    image = inspect_pdf(_pdf_with_image(pix.tobytes("png"))).separate_images[0]
    assert not image.flat_background and image.background is None


def test_invalid_pdf():
    with pytest.raises(ValueError):
        inspect_pdf(b"pdf degil")
