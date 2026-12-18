"""Sahte kaşe ve imza çizimi, ıslak mürekkep ve tarama görünümü.

"Islak" görünüm, denetim kurallarındaki tanımı taklit eder: mürekkep koyuluğu ve çizgi
kalınlığı yer yer değişir, kenarlar dağınıktır, mürekkep matbu yazıyla üst üste biner
(çarpma ile karıştırılır). "Yapıştırılmış" görünüm, düz renkli dikdörtgen zeminli, keskin
kenarlı ayrı bir resimdir. Bunlar gerçek mürekkebin yerini tutmaz; raporda belirtilir.
"""

import io
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from test_seti import yollar

DPI = 170
PX_PER_PT = DPI / 72
SUPERSAMPLE = 3

STAMP_INK = (52, 58, 150)
SIGNATURE_INK = (22, 40, 145)
PAPER = (246, 244, 238)


def _font(path, size_px: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), max(6, round(size_px)))


# --- Maskeler (255 = mürekkep) ---------------------------------------------------------------------


def stamp_mask(kind: str, lines: tuple[str, ...]) -> Image.Image:
    """Kaşe maskesi. "firm": çift çerçeveli dikdörtgen firma kaşesi; "name": isim kaşesi."""
    scale = PX_PER_PT * SUPERSAMPLE
    if kind == "firm":
        title_font, body_font = _font(yollar.FONT_BOLD, 7.4 * scale), _font(yollar.FONT_REGULAR, 6.3 * scale)
    else:
        title_font, body_font = _font(yollar.FONT_BOLD, 8.5 * scale), _font(yollar.FONT_REGULAR, 7.2 * scale)
    fonts = [title_font] + [body_font] * (len(lines) - 1)
    probe = ImageDraw.Draw(Image.new("L", (1, 1)))
    sizes = [probe.textbbox((0, 0), line, font=f) for line, f in zip(lines, fonts)]
    pad = 6 * scale
    gap = 1.6 * scale
    width = max(b[2] - b[0] for b in sizes) + 2 * pad
    height = sum(b[3] - b[1] for b in sizes) + gap * (len(lines) - 1) + 2 * pad
    img = Image.new("L", (math.ceil(width), math.ceil(height)), 0)
    draw = ImageDraw.Draw(img)
    if kind == "firm":
        draw.rectangle((0, 0, width - 1, height - 1), outline=255, width=round(1.4 * scale))
        inset = 2.6 * scale
        draw.rectangle((inset, inset, width - 1 - inset, height - 1 - inset), outline=255, width=round(0.6 * scale))
    y = pad
    for line, f, box in zip(lines, fonts, sizes):
        draw.text(((width - (box[2] - box[0])) / 2 - box[0], y - box[1]), line, font=f, fill=255)
        y += box[3] - box[1] + gap
    return img.resize((round(width / SUPERSAMPLE), round(height / SUPERSAMPLE)), Image.LANCZOS)


def _catmull_rom(points: np.ndarray, samples: int = 24) -> np.ndarray:
    padded = np.vstack([points[0], points, points[-1]])
    out = []
    for i in range(1, len(padded) - 2):
        p0, p1, p2, p3 = padded[i - 1], padded[i], padded[i + 1], padded[i + 2]
        for t in np.linspace(0, 1, samples, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(points[-1])
    return np.array(out)


def signature_mask(rng: np.random.Generator, width_pt: float = 92, height_pt: float = 34) -> Image.Image:
    """Uydurma bir imza: bir başlangıç halkası, dalgalı bir gövde ve çoğu zaman bir alt çizgi."""
    scale = PX_PER_PT * SUPERSAMPLE
    w, h = round(width_pt * scale), round(height_pt * scale)
    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)
    cx, cy, r = 0.16 * w, 0.48 * h, 0.22 * h
    loop = [(cx + r * math.cos(a), cy + r * 1.3 * math.sin(a)) for a in np.linspace(math.pi * 0.9, math.pi * 2.9, 7)]
    n = int(rng.integers(5, 9))
    xs = np.linspace(0.22, 0.9, n) * w + rng.normal(0, 0.02 * w, n)
    ys = np.clip(h * (0.5 + rng.normal(0, 0.2, n)), 0.15 * h, 0.85 * h)
    path = _catmull_rom(np.array(loop + list(zip(xs, ys))))
    base = 1.55 * scale
    phase = rng.uniform(0, math.pi)
    for i in range(len(path) - 1):
        width = base * (0.55 + 0.6 * abs(math.sin(i / 9 + phase)))
        draw.line([tuple(path[i]), tuple(path[i + 1])], fill=255, width=max(1, round(width)), joint="curve")
    if rng.random() < 0.7:
        y0 = 0.82 * h
        tail = _catmull_rom(np.array([(0.12 * w, y0), (0.45 * w, y0 + rng.normal(0, 0.03 * h)), (0.85 * w, y0 - 0.06 * h)]))
        for i in range(len(tail) - 1):
            draw.line([tuple(tail[i]), tuple(tail[i + 1])], fill=255, width=round(base * 0.8))
    return img.resize((round(w / SUPERSAMPLE), round(h / SUPERSAMPLE)), Image.LANCZOS)


# --- Islak mürekkep ---------------------------------------------------------------------------------


def _smooth_noise(rng: np.random.Generator, shape: tuple[int, int], cell: int) -> np.ndarray:
    h, w = shape
    small = rng.random((max(2, h // cell), max(2, w // cell)))
    return np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), dtype=float) / 255


def wet_alpha(mask: Image.Image, rng: np.random.Generator, *, rotate: float, strength: float = 0.92) -> np.ndarray:
    """Maskeyi ıslak mürekkep görünümüne çevirir; 0–1 arası örtücülük döndürür."""
    rotated = mask.rotate(rotate, resample=Image.BICUBIC, expand=True)
    m = np.asarray(rotated, dtype=float) / 255
    h, w = m.shape
    density = 0.6 + 0.4 * _smooth_noise(rng, (h, w), 18)  # mürekkep koyuluğu yer yer değişir
    angle = rng.uniform(0, 2 * math.pi)
    yy, xx = np.mgrid[0:h, 0:w]
    ramp = (xx * math.cos(angle) + yy * math.sin(angle)) / max(h, w)
    pressure = 0.72 + 0.28 * (ramp - ramp.min()) / (np.ptp(ramp) or 1)  # bastırma bir yanda daha güçlü
    grain = rng.normal(0, 0.16, (h, w))
    alpha = m * density * pressure + grain * (m > 0.08)
    alpha[rng.random((h, w)) < 0.035] *= 0.25  # tutmayan noktalar
    alpha = np.clip(alpha, 0, 1)
    blurred = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))  # kenar dağılması
    return np.asarray(blurred, dtype=float) / 255 * strength


def multiply(page: np.ndarray, alpha: np.ndarray, ink: tuple[int, int, int], center_px: tuple[float, float]) -> None:
    """Mürekkebi sayfaya çarpma ile basar: alttaki matbu yazı görünür kalır."""
    h, w = alpha.shape
    x0, y0 = round(center_px[0] - w / 2), round(center_px[1] - h / 2)
    ph, pw = page.shape[:2]
    sx0, sy0, sx1, sy1 = max(0, x0), max(0, y0), min(pw, x0 + w), min(ph, y0 + h)
    if sx0 >= sx1 or sy0 >= sy1:
        return
    a = alpha[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0][..., None]
    tint = 1 - a * (1 - np.array(ink, dtype=float) / 255)
    page[sy0:sy1, sx0:sx1] *= tint


# --- Yapıştırılmış resimler -----------------------------------------------------------------------------


def pasted_image(mask: Image.Image, ink: tuple[int, int, int], background: tuple[int, int, int], *,
                 photo: bool = False, rng: np.random.Generator | None = None, pad_px: int = 6) -> bytes:
    """Düz renkli dikdörtgen zemin üzerinde keskin kenarlı kaşe/imza resmi (PNG; fotoğrafsa JPEG)."""
    m = np.asarray(mask, dtype=float) / 255
    m = np.pad(m, pad_px)
    bg = np.empty(m.shape + (3,))
    bg[:] = background
    out = bg * (1 - m[..., None]) + np.array(ink, dtype=float) * m[..., None]
    buf = io.BytesIO()
    if photo:
        out += rng.normal(0, 6, out.shape)
        img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
        img.save(buf, format="JPEG", quality=70)
    else:
        Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(buf, format="PNG")
    return buf.getvalue()


# --- Tarama görünümü ----------------------------------------------------------------------------------------


def scan(page: np.ndarray, rng: np.random.Generator) -> bytes:
    """Sayfayı telefonla taranmış gibi tek bir JPEG görüntüye çevirir."""
    arr = page * np.array([0.985, 0.978, 0.962])  # kâğıt tonu
    h, w = arr.shape[:2]
    light = np.linspace(rng.uniform(0.95, 1.0), rng.uniform(0.95, 1.0), h)[:, None, None]
    arr = arr * light + rng.normal(0, 2.4, arr.shape)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.45))
    img = img.rotate(rng.uniform(-0.7, 0.7), resample=Image.BICUBIC, fillcolor=PAPER)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=80)
    return buf.getvalue()
