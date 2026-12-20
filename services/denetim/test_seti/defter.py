"""Sahte staj defterleri (12. adım, kabul kriteri 5): python -m test_seti.defter

Üç defter üretir (test-data/defter/belgeler/), belgeler.csv ve etiketler.csv yazar. Üretim belirleyicidir.
- defter_01: temiz. Kapak, 20 günlük sayfa (her birinde ıslak imza ve kaşe), son sayfada video linki ve karekod.
- defter_02: 6. ve 13. sayfalarda imza yok, 18. sayfada kaşe yok.
- defter_03: 19 günlük sayfa; 10. sayfa 9. sayfanın kopyası (aynı tarama); son sayfada karekod yok.
Kişiler, firma ve link uydurmadır (demo öğrencisi Deniz Demo, ek1_01 örneğiyle aynı staj). Karekod gerçek bir
QR kod değildir, ona benzeyen bir desendir (bağımlılık eklenmesin; model yalnızca var olup olmadığına bakar).
"""

import csv
import io
from dataclasses import dataclass, field
from datetime import date, timedelta

import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFilter

from test_seti import cizim, yollar

OUT_DIR = yollar.REPO_ROOT / "test-data" / "defter"
DOC_DIR = OUT_DIR / "belgeler"
PAGE_W_PT, PAGE_H_PT = 595.32, 841.92
OUTPUT_DPI = 110  # 22 sayfa 4 MB'ın altında kalsın (web uygulamasının yükleme sınırı)
JPEG_QUALITY = 70

STUDENT = ("Deniz Demo", "202213709001")
COMPANY = "Kurgu Yazılım A.Ş."
START = date(2026, 8, 3)
VIDEO_LINK = "https://youtu.be/sahte-staj-vlogu-01"
STAMP_LINES = ("KURGU YAZILIM A.Ş.", "Bilgi İşlem ve Yazılım Geliştirme", "Balıkesir · Tel: 0266 000 12 34")

DAYS = [
    ("Şirket tanıtımı ve geliştirme ortamı", "Ekiple tanıştım, Git, Docker ve VS Code ile geliştirme ortamımı kurdum. Şirketin kodlama kurallarını okudum."),
    ("Git iş akışı", "Dal açma, birleştirme isteği ve kod incelemesi süreçlerini öğrendim. İlk küçük düzeltmemi gönderdim."),
    ("Veritabanı tasarımı", "PostgreSQL üzerinde müşteri ve sipariş tablolarının ilişkilerini inceledim, eksik indeksleri listeledim."),
    ("REST API'ye giriş", "Django REST Framework ile yazılmış sipariş servisini inceledim, Postman ile uç noktaları denedim."),
    ("Yeni uç nokta", "Sipariş durumunu güncelleyen bir PATCH uç noktası yazdım; doğrulama kurallarını ekledim."),
    ("Birim testleri", "Yazdığım uç nokta için pytest ile birim testleri hazırladım; kapsama oranını ölçtüm."),
    ("Kod incelemesi", "Mentorumun yorumlarına göre hata mesajlarını düzelttim ve testleri genişlettim."),
    ("Ön yüz bileşenleri", "React ile sipariş listesini gösteren bir tablo bileşeni yazdım, sayfalama ekledim."),
    ("Durum yönetimi", "React Query ile sunucu verisinin önbelleğe alınmasını ve yeniden yüklenmesini öğrendim."),
    ("Form doğrulama", "Sipariş formuna istemci tarafında doğrulama ekledim; hata mesajlarını Türkçeleştirdim."),
    ("Docker ile çalıştırma", "Servisi docker compose ile veritabanıyla birlikte ayağa kaldıran yapılandırmayı düzenledim."),
    ("CI hattı", "GitHub Actions'ta testlerin her birleştirme isteğinde çalışmasını sağlayan iş akışını inceledim ve düzelttim."),
    ("Performans", "Yavaş çalışan bir sorguyu EXPLAIN ile inceledim, bileşik indeks ekleyerek süreyi kısalttım."),
    ("Günlük kayıtları", "Uygulamaya yapılandırılmış günlük kaydı ekledim; hataları izleme panelinde görünür yaptım."),
    ("Kimlik doğrulama", "JWT tabanlı oturum akışını inceledim, token yenileme hatasını buldum ve düzelttim."),
    ("Raporlama", "Aylık satış raporunu Excel olarak dışa aktaran bir uç nokta yazdım."),
    ("Erişilebilirlik", "Ön yüzde klavye ile gezinme ve ekran okuyucu etiketlerini düzelttim."),
    ("Hata ayıklama", "Müşteriden gelen bir hata kaydını yeniden ürettim, nedenini bulup düzeltmesini gönderdim."),
    ("Dokümantasyon", "Yazdığım uç noktaların OpenAPI açıklamalarını ve kurulum belgesini güncelledim."),
    ("Sunum ve değerlendirme", "Staj boyunca yaptığım işleri ekibe sundum, geri bildirim aldım ve stajımı tamamladım."),
]


def workdays(start: date, count: int) -> list[date]:
    days, d = [], start
    while len(days) < count:
        if d.weekday() < 5:
            days.append(d)
        d += timedelta(days=1)
    return days


@dataclass
class LogbookSpec:
    name: str
    days: int = 20
    no_signature: set[int] = field(default_factory=set)  # PDF sayfa numaraları
    no_stamp: set[int] = field(default_factory=set)
    duplicate: tuple[int, int] | None = None  # (kopya sayfa, asıl sayfa)
    qr: bool = True
    description: str = ""


LOGBOOKS = [
    LogbookSpec("defter_01.pdf", description="Temiz: kapak, 20 günlük sayfa, son sayfada link ve karekod."),
    LogbookSpec("defter_02.pdf", no_signature={6, 13}, no_stamp={18}, description="6. ve 13. sayfada imza yok, 18. sayfada kaşe yok."),
    LogbookSpec("defter_03.pdf", days=19, duplicate=(10, 9), qr=False, description="19 günlük sayfa; 10. sayfa 9. sayfanın kopyası; son sayfada karekod yok."),
]


# --- Çizim -------------------------------------------------------------------------------------------------

K = cizim.PX_PER_PT


def _canvas() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGB", (round(PAGE_W_PT * K), round(PAGE_H_PT * K)), (255, 255, 255))
    return img, ImageDraw.Draw(img)


def _text(draw, xy_pt, text, size_pt, *, bold=False, hand=False, fill=(20, 20, 20)):
    path = yollar.FONT_HANDWRITING if hand else (yollar.FONT_BOLD if bold else yollar.FONT_REGULAR)
    draw.text((xy_pt[0] * K, xy_pt[1] * K), text, font=cizim._font(path, size_pt * K), fill=fill)


def _wrap(text: str, width: int) -> list[str]:
    lines, line = [], ""
    for word in text.split():
        if len(line) + len(word) + 1 > width:
            lines.append(line)
            line = word
        else:
            line = f"{line} {word}".strip()
    return lines + [line] if line else lines


def _frame(draw, title: str, page_no: int):
    draw.rectangle((40 * K, 40 * K, (PAGE_W_PT - 40) * K, (PAGE_H_PT - 40) * K), outline=(0, 0, 0), width=round(1.2 * K))
    _text(draw, (56, 52), "BALIKESİR ÜNİVERSİTESİ · BİLGİSAYAR MÜHENDİSLİĞİ · STAJ DEFTERİ", 9, bold=True)
    _text(draw, (PAGE_W_PT - 120, 52), f"Sayfa No: {page_no}", 9)
    draw.line((40 * K, 70 * K, (PAGE_W_PT - 40) * K, 70 * K), fill=(0, 0, 0), width=round(0.8 * K))
    _text(draw, (56, 80), title, 11, bold=True)


def _cover(page_no: int) -> np.ndarray:
    img, draw = _canvas()
    _frame(draw, "", page_no)
    _text(draw, (150, 220), "STAJ DEFTERİ", 28, bold=True)
    rows = [("Öğrencinin adı soyadı", STUDENT[0]), ("Öğrenci numarası", STUDENT[1]), ("Staj yeri", COMPANY),
            ("Staj tarihleri", "03.08.2026 – 28.08.2026"), ("Staj türü", "Zorunlu yaz stajı (20 iş günü)")]
    for i, (label, value) in enumerate(rows):
        _text(draw, (90, 330 + i * 34), f"{label}:", 12, bold=True)
        _text(draw, (260, 326 + i * 34), value, 13, hand=True, fill=(25, 35, 120))
    return np.asarray(img, dtype=float)


def _daily(day_index: int, day: date, page_no: int, rng, *, signature: bool, stamp: bool) -> np.ndarray:
    img, draw = _canvas()
    title, body = DAYS[day_index]
    _frame(draw, f"Tarih: {day.strftime('%d.%m.%Y')}        Yapılan iş: {title}", page_no)
    y = 120
    for paragraph in [body, "Bugün öğrendiklerim: " + body.split(".")[0].lower() + " konusunda pratik yaptım ve notlarımı defterime ekledim."]:
        for line in _wrap(paragraph, 62):
            _text(draw, (60, y), line, 12, hand=True, fill=(25, 35, 120))
            y += 24
        y += 14
    draw.rectangle((320 * K, 650 * K, (PAGE_W_PT - 56) * K, 780 * K), outline=(0, 0, 0), width=round(0.8 * K))
    _text(draw, (328, 656), "İşyeri Sorumlusu İmza / Kaşe", 9, bold=True)
    page = np.asarray(img, dtype=float).copy()
    if stamp:
        alpha = cizim.wet_alpha(cizim.stamp_mask("firm", STAMP_LINES), rng, rotate=rng.uniform(-6, 6))
        cizim.multiply(page, alpha, cizim.STAMP_INK, ((470 + rng.normal(0, 6)) * K, (725 + rng.normal(0, 4)) * K))
    if signature:
        alpha = cizim.wet_alpha(cizim.signature_mask(rng), rng, rotate=rng.uniform(-5, 5), strength=0.95)
        cizim.multiply(page, alpha, cizim.SIGNATURE_INK, ((395 + rng.normal(0, 5)) * K, (735 + rng.normal(0, 4)) * K))
    return page


def _qr_like(rng, modules: int = 25) -> Image.Image:
    """QR koda benzeyen desen: köşelerde üç bulucu kare, arası rastgele modüller."""
    grid = rng.random((modules, modules)) < 0.5
    for r0, c0 in ((0, 0), (0, modules - 7), (modules - 7, 0)):
        grid[r0:r0 + 7, c0:c0 + 7] = False
        grid[r0:r0 + 7, c0] = grid[r0:r0 + 7, c0 + 6] = True
        grid[r0, c0:c0 + 7] = grid[r0 + 6, c0:c0 + 7] = True
        grid[r0 + 2:r0 + 5, c0 + 2:c0 + 5] = True
    cell = 8
    img = Image.new("L", ((modules + 8) * cell, (modules + 8) * cell), 255)
    draw = ImageDraw.Draw(img)
    for r in range(modules):
        for c in range(modules):
            if grid[r, c]:
                draw.rectangle(((c + 4) * cell, (r + 4) * cell, (c + 5) * cell - 1, (r + 5) * cell - 1), fill=0)
    return img


def _last(page_no: int, rng, *, qr: bool) -> np.ndarray:
    img, draw = _canvas()
    _frame(draw, "Staj vlogu", page_no)
    _text(draw, (60, 130), "Staj sürecimi anlatan vlogun bağlantısı:", 12)
    _text(draw, (60, 160), VIDEO_LINK, 13, bold=True, fill=(10, 40, 140))
    if qr:
        code = _qr_like(rng).resize((round(170 * K), round(170 * K)), Image.NEAREST).convert("RGB")
        img.paste(code, (round(60 * K), round(200 * K)))
    else:
        _text(draw, (60, 210), "(Karekod eklenmedi.)", 11, hand=True, fill=(25, 35, 120))
    return np.asarray(img, dtype=float)


def _scan(page: np.ndarray, rng) -> bytes:
    """Taranmış görünüm (cizim.scan ile aynı adımlar) ve daha düşük çözünürlük: defter 4 MB'ın altında kalsın."""
    arr = page * np.array([0.985, 0.978, 0.962])
    h = arr.shape[0]
    light = np.linspace(rng.uniform(0.95, 1.0), rng.uniform(0.95, 1.0), h)[:, None, None]
    arr = arr * light + rng.normal(0, 2.4, arr.shape)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.45))
    img = img.rotate(rng.uniform(-0.7, 0.7), resample=Image.BICUBIC, fillcolor=cizim.PAPER)
    scale = OUTPUT_DPI / cizim.DPI
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=JPEG_QUALITY)
    return buf.getvalue()


def build(spec: LogbookSpec, seed: int) -> pymupdf.Document:
    rng = np.random.default_rng(seed)
    scans: list[bytes] = [_scan(_cover(1), rng)]
    for i, day in enumerate(workdays(START, spec.days)):
        page_no = i + 2
        if spec.duplicate and page_no == spec.duplicate[0]:
            scans.append(scans[spec.duplicate[1] - 1])  # aynı taramanın kopyası
            continue
        page = _daily(i, day, page_no, rng, signature=page_no not in spec.no_signature, stamp=page_no not in spec.no_stamp)
        scans.append(_scan(page, rng))
    scans.append(_scan(_last(len(scans) + 1, rng, qr=spec.qr), rng))
    out = pymupdf.open()
    for jpeg in scans:
        out.new_page(width=PAGE_W_PT, height=PAGE_H_PT).insert_image(pymupdf.Rect(0, 0, PAGE_W_PT, PAGE_H_PT), stream=jpeg)
    return out


def labels(spec: LogbookSpec) -> list[dict]:
    """Beklenen kontrol sonuçları (denetim/defter/karar.py'deki kodlar). Sayfalar PDF sayfa numarasıdır."""
    pages = lambda s: " ".join(str(n) for n in sorted(s))  # noqa: E731
    rows = [
        ("sayfa_sayisi", spec.days >= 20, ""),
        ("imza", not spec.no_signature, pages(spec.no_signature)),
        ("kase", not spec.no_stamp, pages(spec.no_stamp)),
        ("video_linki", True, ""),
        ("karekod", spec.qr, ""),
        ("link_eslesmesi", True, ""),
        ("kopya_sayfa", spec.duplicate is None, pages(spec.duplicate or ())),
    ]
    return [{"belge": spec.name, "kontrol": k, "beklenen": "dogru" if ok else "yanlis", "sayfalar": p} for k, ok, p in rows]


def main() -> None:
    DOC_DIR.mkdir(parents=True, exist_ok=True)
    manifest, label_rows = [], []
    for index, spec in enumerate(LOGBOOKS, start=1):
        doc = build(spec, seed=index * 104729)
        path = DOC_DIR / spec.name
        doc.save(path, garbage=4, deflate=True)
        manifest.append({"belge": spec.name, "sayfa": doc.page_count, "is_gunu": 20, "video_linki": VIDEO_LINK, "aciklama": spec.description})
        label_rows += labels(spec)
        print(f"{spec.name}: {doc.page_count} sayfa, {path.stat().st_size // 1024} KB")
    for name, rows in (("belgeler.csv", manifest), ("etiketler.csv", label_rows)):
        with open(OUT_DIR / name, "w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)


if __name__ == "__main__":
    main()
