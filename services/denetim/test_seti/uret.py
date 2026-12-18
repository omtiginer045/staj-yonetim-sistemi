"""Sentetik EK-1 belgelerini, belgeler.csv ve etiketler.csv dosyalarını üretir.

Her belge aynı tohumla üretildiği için çıktı her çalıştırmada aynıdır.
"""

import csv
import json

import numpy as np
import pymupdf

from test_seti import cizim, sablon, yollar
from test_seti.belgeler import DOCUMENTS, DocSpec, ground_truth, labels_rows, manifest_rows

TEMPLATES = {"rev00": yollar.EK1_REV00, "rev01": yollar.EK1_REV01, "ek1a": yollar.EK1A_REV00}
EK1A_APPROVAL_SHIFT = 52  # EK-1A'da "Öğrencinin Onayı" kutusu 52 pt aşağıda

# Öğelerin merkezleri (PDF noktası)
STAMP_CENTER = {"box": (471, 462), "company": (200, 352)}
AUTHORITY_SIGNATURE_CENTER = (452, 466)
# Yapıştırılmış imza kutunun solunda: kutu, düz zeminli imza ve kaşe resmini yan yana alamayacak kadar dar.
PASTED_AUTHORITY_SIGNATURE_CENTER = (330, 466)
STUDENT_SIGNATURE_CENTER = (226, 618)

PASTED_BACKGROUND = (240, 240, 235)
GREEN_PHOTO_BACKGROUND = (118, 168, 112)

HEADER_END_PT = 105
TWO_PAGE_SPLIT_PT = 492
TWO_PAGE_SHIFT_PT = 170


def _shift(spec: DocSpec, point: tuple[float, float], *, approval: bool = False) -> tuple[float, float]:
    if approval and spec.template == "ek1a":
        return point[0], point[1] + EK1A_APPROVAL_SHIFT
    return point


def _jitter(rng: np.random.Generator, point: tuple[float, float], spread: float = 4) -> tuple[float, float]:
    return point[0] + rng.normal(0, spread), point[1] + rng.normal(0, spread / 2)


def _rect_pt(center: tuple[float, float], size_px: tuple[int, int]) -> pymupdf.Rect:
    w, h = size_px[0] / cizim.PX_PER_PT, size_px[1] / cizim.PX_PER_PT
    return pymupdf.Rect(center[0] - w / 2, center[1] - h / 2, center[0] + w / 2, center[1] + h / 2)


def _filled_page(spec: DocSpec, header_overrides: dict[str, str] | None = None) -> pymupdf.Document:
    doc = pymupdf.open(TEMPLATES[spec.template])
    page = doc[0]
    for key, value in {**spec.header, **(header_overrides or {})}.items():
        sablon.set_header(page, key, value, handwriting=key in spec.handwritten_header)
    if spec.title:
        sablon.set_title(page, spec.title)
    for key, text in spec.values.items():
        rect = sablon.CELLS[key]
        if key == "approval_date" and spec.template == "ek1a":
            # EK-1A şablonunda "Tarih:" etiketinin hemen sağında küçük bir "Tarih" yazısı var; onu örtmemek için sağdan başla.
            rect = (110, rect[1] + EK1A_APPROVAL_SHIFT, rect[2] + 40, rect[3] + EK1A_APPROVAL_SHIFT)
        sablon.write(page, rect, text)
    return doc


def _render(doc: pymupdf.Document) -> np.ndarray:
    pix = doc[0].get_pixmap(dpi=cizim.DPI, alpha=False)
    return np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, 3).astype(float)


def _px(point: tuple[float, float]) -> tuple[float, float]:
    return point[0] * cizim.PX_PER_PT, point[1] * cizim.PX_PER_PT


def _apply_wet_marks(spec: DocSpec, page: np.ndarray, rng: np.random.Generator) -> None:
    for stamp in spec.stamps:
        if stamp.look == "wet":
            alpha = cizim.wet_alpha(cizim.stamp_mask(stamp.kind, stamp.lines), rng, rotate=rng.uniform(-6, 6))
            cizim.multiply(page, alpha, cizim.STAMP_INK, _px(_jitter(rng, STAMP_CENTER[stamp.place])))
    if spec.authority_signature == "wet":
        alpha = cizim.wet_alpha(cizim.signature_mask(rng), rng, rotate=rng.uniform(-5, 5), strength=0.95)
        cizim.multiply(page, alpha, cizim.SIGNATURE_INK, _px(_jitter(rng, AUTHORITY_SIGNATURE_CENTER)))
    if spec.student_signature == "wet":
        alpha = cizim.wet_alpha(cizim.signature_mask(rng), rng, rotate=rng.uniform(-5, 5), strength=0.95)
        center = _shift(spec, _jitter(rng, STUDENT_SIGNATURE_CENTER), approval=True)
        cizim.multiply(page, alpha, cizim.SIGNATURE_INK, _px(center))


def _insert_pasted(spec: DocSpec, page: pymupdf.Page, rng: np.random.Generator, shared: dict[str, bytes]) -> None:
    """Yapıştırılmış kaşe ve imzaları PDF'e ayrı resim olarak ekler.

    İmzalar önce, kaşeler sonra eklenir: kaşe resmi üstte kalır ve yazısının tamamı okunur
    (alanlar.json kaşenin bütün yazısının okunabildiğini varsayar).
    """
    signatures = [(spec.authority_signature, PASTED_AUTHORITY_SIGNATURE_CENTER), (spec.student_signature, _shift(spec, STUDENT_SIGNATURE_CENTER, approval=True))]
    for look, center in signatures:
        if look not in {"pasted", "pasted_green"}:
            continue
        mask = cizim.signature_mask(rng)
        if look == "pasted_green":
            data = cizim.pasted_image(mask, (30, 32, 60), GREEN_PHOTO_BACKGROUND, photo=True, rng=rng)
        else:
            data = cizim.pasted_image(mask, cizim.SIGNATURE_INK, (250, 250, 250))
        page.insert_image(_rect_pt(center, (mask.width + 12, mask.height + 12)), stream=data)
    for stamp in spec.stamps:
        if stamp.look != "pasted":
            continue
        mask = cizim.stamp_mask(stamp.kind, stamp.lines)
        key = stamp.image_key or f"{spec.id}-{stamp.place}"
        if key not in shared:
            shared[key] = cizim.pasted_image(mask, cizim.STAMP_INK, PASTED_BACKGROUND)
        page.insert_image(_rect_pt(STAMP_CENTER[stamp.place], (mask.width + 12, mask.height + 12)), stream=shared[key])


def _scanned_document(pages: list[bytes], size: pymupdf.Rect) -> pymupdf.Document:
    out = pymupdf.open()
    for jpeg in pages:
        page = out.new_page(width=size.width, height=size.height)
        page.insert_image(page.rect, stream=jpeg)
    return out


def _two_pages(spec: DocSpec, rng: np.random.Generator) -> list[bytes]:
    """Forma taşan içerik: gövde iki sayfaya bölünmüş, başlıkta 1/2 ve 2/2."""
    first = _render(_filled_page(spec, {"page_no": "1/2"}))
    second_header = _render(_filled_page(spec, {"page_no": "2/2"}))
    _apply_wet_marks(spec, first, rng)
    k = cizim.PX_PER_PT
    header_end, split, shift = round(HEADER_END_PT * k), round(TWO_PAGE_SPLIT_PT * k), round(TWO_PAGE_SHIFT_PT * k)
    paper = np.full_like(first, 255.0)
    page1, page2 = paper.copy(), paper.copy()
    page1[:header_end] = first[:header_end]
    body1 = first[header_end:split]
    page1[header_end + shift:header_end + shift + len(body1)] = body1
    page2[:header_end] = second_header[:header_end]
    body2 = first[split:]
    top = header_end + round(20 * k)
    rows = min(len(body2), len(page2) - top)
    page2[top:top + rows] = body2[:rows]
    return [cizim.scan(page1, rng), cizim.scan(page2, rng)]


def build(spec: DocSpec, shared: dict[str, bytes]) -> pymupdf.Document:
    rng = np.random.default_rng(int(spec.id) * 7919)
    filled = _filled_page(spec)
    if spec.style == "dijital":
        _insert_pasted(spec, filled[0], rng, shared)
        return filled
    size = filled[0].rect
    if spec.two_pages:
        out = _scanned_document(_two_pages(spec, rng), size)
    else:
        page = _render(filled)
        _apply_wet_marks(spec, page, rng)
        out = _scanned_document([cizim.scan(page, rng)], size)
    if spec.student_signature == "pasted_green":
        _insert_pasted(spec, out[0], rng, shared)
    return out


def _write_csv(path, fieldnames: list[str], rows: list[dict]) -> None:
    with open(path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    sablon.make_rev01()
    yollar.DOCUMENT_DIR.mkdir(parents=True, exist_ok=True)
    shared: dict[str, bytes] = {}
    for spec in DOCUMENTS:
        doc = build(spec, shared)
        doc.set_metadata({"title": f"Sentetik EK-1 test belgesi {spec.id}", "producer": "test_seti"})
        doc.save(yollar.DOCUMENT_DIR / f"ek1_{spec.id}.pdf", garbage=3, deflate=True, no_new_id=True)
        print(f"ek1_{spec.id}.pdf  {spec.template:5}  {spec.style:7}  {spec.note or '; '.join(f'M{k}' for k in sorted(spec.errors))}")
    _write_csv(yollar.MANIFEST_CSV, list(manifest_rows()[0]), manifest_rows())
    _write_csv(
        yollar.LABELS_CSV,
        ["belge", "madde", "beklenen"],
        [{"belge": b, "madde": m, "beklenen": e} for b, m, e in labels_rows()],
    )
    yollar.GROUND_TRUTH_JSON.write_text(
        json.dumps(ground_truth(), ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    print(f"{len(DOCUMENTS)} belge, {len(labels_rows())} etiket yazıldı.")
