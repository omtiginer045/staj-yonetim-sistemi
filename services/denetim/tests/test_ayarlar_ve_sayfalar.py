import pymupdf
import pytest

from denetim.ayarlar import load_env_file, setting
from denetim.pdf.sayfalar import render_pages

JPEG_SIGNATURE = b"\xff\xd8\xff"


def test_load_env_file_sets_missing_values(tmp_path, monkeypatch):
    env = tmp_path / ".env"
    env.write_text("# yorum\n\nORNEK_A=bir\nORNEK_B = \"iki\"\nORNEK_C=\n", encoding="utf-8")
    for key in ("ORNEK_A", "ORNEK_B", "ORNEK_C"):
        monkeypatch.delenv(key, raising=False)
    load_env_file(env)
    assert setting("ORNEK_A") == "bir"
    assert setting("ORNEK_B") == "iki"
    assert setting("ORNEK_C") is None  # boş değer ayarlanmamış sayılır
    assert setting("ORNEK_C", "varsayılan") == "varsayılan"


def test_load_env_file_does_not_override_environment(tmp_path, monkeypatch):
    env = tmp_path / ".env"
    env.write_text("ORNEK_A=dosyadan\n", encoding="utf-8")
    monkeypatch.setenv("ORNEK_A", "ortamdan")
    load_env_file(env)
    assert setting("ORNEK_A") == "ortamdan"


def test_load_env_file_missing_file_is_ignored(tmp_path):
    load_env_file(tmp_path / "yok.env")


def _pdf(pages: int) -> bytes:
    doc = pymupdf.open()
    for n in range(pages):
        doc.new_page(width=595, height=842).insert_text((72, 72), f"Sayfa {n + 1}")
    return doc.tobytes()


def test_render_pages_returns_jpeg_per_page():
    images = render_pages(_pdf(2), dpi=72)
    assert len(images) == 2
    assert all(image.startswith(JPEG_SIGNATURE) for image in images)
    pix = pymupdf.Pixmap(images[0])
    assert (pix.width, pix.height) == (595, 842)


def test_render_pages_limits_page_count():
    assert len(render_pages(_pdf(6), dpi=30, max_pages=4)) == 4


def test_render_pages_rejects_non_pdf():
    with pytest.raises(ValueError):
        render_pages(b"bu bir pdf degil")
