"""PDF yapı incelemesi (madde 19, 20, 22): gömülü resimler, düz renkli zemin, algısal özet.

Kural belgesindeki "Resim olarak yapıştırılmamış" tanımının PDF'ten nesnel olarak sınanabilen kısmı:
- PDF içinde ayrı bir resim olarak eklenmemiştir,
- çevresinde düz renkli dikdörtgen bir zemin yoktur,
- aynı görüntü başka belgelerde birebir tekrar etmez.

Sayfanın neredeyse tamamını kaplayan resim taramadır, yapıştırma sayılmaz. Hangi resmin hangi işarete
(kaşe, imza) düştüğü modelin bildirdiği konuma göre belirlenir (denetim/kurallar/model_maddeleri.py);
bu yüzden üniversite logosu gibi form üst bilgisindeki resimler hiçbir işarete düşmez.

Algısal özet fark özetidir (dHash, 256 bit): resim gri tona çevrilip 17×16'ya küçültülür, yan yana
piksellerin parlaklık farkının işareti bit olur. Aynı görüntünün yeniden sıkıştırılması (JPEG) ve PDF'te
başka boyutta yerleştirilmesi özeti değiştirmez; farklı kaşe ve imzalarda özet çok değişir. Sınır: piksel
boyutu değiştirilerek yeniden örneklenmiş yazılı kaşe aynı sayılmayabilir (kuralın istediği "birebir tekrar").
Yeni bağımlılık gerektirmez (yalnızca PyMuPDF).
"""

from dataclasses import dataclass

import pymupdf

from denetim.pdf.sayfalar import UnreadablePdfError

PAGE_SCAN_COVERAGE = 0.9  # sayfa alanının bu kadarını kaplayan resim tarama sayılır
HASH_WIDTH, HASH_HEIGHT = 16, 16  # 256 bitlik dHash
HASH_BITS = HASH_WIDTH * HASH_HEIGHT
SAME_IMAGE_MAX_DISTANCE = 12  # %5: bu kadar ya da daha az farklı bit "aynı görüntü" sayılır.
# İmzalar seyrek çizgi olduğu için farklı imzaların özetleri bile 23 bite kadar yaklaşabiliyor (test seti).
FLAT_TOLERANCE = 24  # zemin rengine yakınlık (kanal başına, 0-255)
FLAT_MIN_SHARE = 0.9  # kenar piksellerinin bu kadarı aynı renkse zemin düz sayılır
SAMPLE_MAX_SIDE = 256  # piksel işlemleri için resim en çok bu boyuta küçültülür


@dataclass(frozen=True)
class EmbeddedImage:
    page: int  # 0'dan başlar
    rect: tuple[float, float, float, float]  # sayfadaki yeri, PDF noktası (x0, y0, x1, y1)
    width_px: int
    height_px: int
    dpi: float  # etkin çözünürlük (yatay)
    page_scan: bool  # sayfanın tamamını kaplayan tarama
    flat_background: bool | None  # kenarları tek renk mi (tarama için None)
    background: str | None  # "saydam" ya da "#rrggbb" (düz zeminse), değilse None
    dhash: str | None  # algısal özet, onaltılık (tarama için None)


def hamming(a: str, b: str) -> int:
    return (int(a, 16) ^ int(b, 16)).bit_count()


def _rgb(pix: pymupdf.Pixmap) -> pymupdf.Pixmap:
    if pix.colorspace is None or pix.colorspace.n != 3:
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    return pymupdf.Pixmap(pix, 0) if pix.alpha else pix


def _shrunk(pix: pymupdf.Pixmap, max_side: int = SAMPLE_MAX_SIDE) -> pymupdf.Pixmap:
    """Büyük resimleri ortalama alarak ikinin kuvvetleriyle küçültür (piksel işlemleri saf Python)."""
    pix = pymupdf.Pixmap(pix)  # kopya: shrink yerinde çalışır
    steps = 0
    while max(pix.width, pix.height) >> (steps + 1) >= max_side:
        steps += 1
    if steps:
        pix.shrink(steps)
    return pix


def _pixels(pix: pymupdf.Pixmap) -> list[tuple[int, ...]]:
    n, data = pix.n, pix.samples
    return [tuple(data[i : i + n]) for i in range(0, len(data), n)]


def dhash(pix: pymupdf.Pixmap) -> str:
    """256 bitlik fark özeti (onaltılık)."""
    gray = _shrunk(_rgb(pix))
    gray = pymupdf.Pixmap(pymupdf.csGRAY, gray)
    w, h, data = gray.width, gray.height, gray.samples
    cols, rows = HASH_WIDTH + 1, HASH_HEIGHT
    # Alan ortalamasıyla (cols × rows) ızgaraya küçült.
    cells = []
    for r in range(rows):
        y0, y1 = r * h // rows, max((r + 1) * h // rows, r * h // rows + 1)
        for c in range(cols):
            x0, x1 = c * w // cols, max((c + 1) * w // cols, c * w // cols + 1)
            total = sum(data[y * w + x] for y in range(y0, min(y1, h)) for x in range(x0, min(x1, w)))
            count = (min(y1, h) - y0) * (min(x1, w) - x0)
            cells.append(total / max(count, 1))
    bits = 0
    for r in range(rows):
        for c in range(HASH_WIDTH):
            bits = (bits << 1) | (cells[r * cols + c] > cells[r * cols + c + 1])
    return f"{bits:0{HASH_BITS // 4}x}"


def background(pix: pymupdf.Pixmap) -> str | None:
    """Kenar şeridi tek renk (ya da saydam) ise zemini döndürür; değilse None."""
    if pix.alpha:
        small = _shrunk(pix)
        w, h, n = small.width, small.height, small.n
        alpha = small.samples[n - 1 :: n]
        border = [alpha[y * w + x] for y in range(h) for x in range(w) if x in (0, w - 1) or y in (0, h - 1)]
        if border and sum(v < 32 for v in border) / len(border) >= FLAT_MIN_SHARE:
            return "saydam"
    rgb = _shrunk(_rgb(pix))
    w, h = rgb.width, rgb.height
    pixels = _pixels(rgb)
    band = max(1, min(w, h) // 30)
    border = [pixels[y * w + x] for y in range(h) for x in range(w)
              if x < band or x >= w - band or y < band or y >= h - band]
    if not border:
        return None
    median = tuple(sorted(p[i] for p in border)[len(border) // 2] for i in range(3))
    close = sum(all(abs(p[i] - median[i]) <= FLAT_TOLERANCE for i in range(3)) for p in border)
    if close / len(border) >= FLAT_MIN_SHARE:
        return "#{:02x}{:02x}{:02x}".format(*median)
    return None


def _image_pixmap(doc: pymupdf.Document, page: pymupdf.Page, info: dict) -> pymupdf.Pixmap:
    xref = info.get("xref") or 0
    if xref:
        pix = pymupdf.Pixmap(doc, xref)
        kind, value = doc.xref_get_key(xref, "SMask")
        if kind == "xref":  # saydamlık maskesi ayrı bir resimdir; alfa kanalı olarak eklenir
            mask = pymupdf.Pixmap(doc, int(value.split()[0]))
            pix = pymupdf.Pixmap(_rgb(pix), mask)
        return pix
    # Satır içi resim: xref'i yok; sayfanın o bölgesi çizilir.
    return page.get_pixmap(clip=pymupdf.Rect(info["bbox"]), dpi=150, alpha=False)


@dataclass(frozen=True)
class PdfStructure:
    page_sizes: tuple[tuple[float, float], ...]  # her sayfanın genişliği ve yüksekliği, PDF noktası
    images: tuple[EmbeddedImage, ...]

    @property
    def separate_images(self) -> tuple[EmbeddedImage, ...]:
        """Tarama olmayan, sayfaya ayrıca eklenmiş resimler."""
        return tuple(image for image in self.images if not image.page_scan)


def inspect_pdf(pdf: bytes) -> PdfStructure:
    """PDF'teki bütün gömülü resimler, sayfa sırasıyla."""
    try:
        doc = pymupdf.open(stream=pdf, filetype="pdf")
    except Exception as exc:  # PyMuPDF bozuk dosyada farklı hata türleri fırlatır
        raise UnreadablePdfError("Dosya okunabilir bir PDF değil.") from exc
    sizes, images = [], []
    for number, page in enumerate(doc):
        sizes.append((page.rect.width, page.rect.height))
        page_area = page.rect.width * page.rect.height
        for info in page.get_image_info(xrefs=True):
            rect = pymupdf.Rect(info["bbox"]) & page.rect
            if rect.is_empty:
                continue
            width_px, height_px = info["width"], info["height"]
            dpi = round(width_px / (rect.width / 72), 1) if rect.width else 0.0
            box = tuple(round(v, 1) for v in rect)
            if rect.width * rect.height >= PAGE_SCAN_COVERAGE * page_area:
                images.append(EmbeddedImage(number, box, width_px, height_px, dpi, True, None, None, None))
                continue
            pix = _image_pixmap(doc, page, info)
            bg = background(pix)
            images.append(EmbeddedImage(number, box, width_px, height_px, dpi, False, bg is not None, bg, dhash(pix)))
    return PdfStructure(tuple(sizes), tuple(images))
