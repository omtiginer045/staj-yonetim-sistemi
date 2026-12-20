"""Defter kontrolleri (GR-42): modelin gözlemlerinden ve sayfa özetlerinden kodla karar.

Kural yorumları (rapor 12, kullanıcı kararı 20.12.2026):
- Sayfa sayısı: kapak ve son sayfa sayılmadan günlük sayfa sayısı iş günü sayısına eşit ya da fazla olmalı
  (Bilgi Merkezi 14. adım: "her iş günü için en az bir sayfa"; bir gün birden fazla sayfa sürebilir).
- İmza ve kaşe: her günlük sayfada (Bilgi Merkezi 14. adım).
- Son sayfada video linki ve karekod (Bilgi Merkezi 16. adım); okunan link öğrencinin girdiğiyle aynı olmalı.
- Kopya sayfa: iki günlük sayfanın görüntüsü birebir aynı (algısal özet).
Sonuçlar uyarıdır; defteri komisyon kabul eder ya da sayfa reddeder (GR-43).
"""

from dataclasses import dataclass, field
from urllib.parse import urlsplit

from denetim.defter.sema import LogbookMarks, LogbookReading
from denetim.pdf.yapi import hamming

DUPLICATE_MAX_DISTANCE = 6  # sayfa gövdesinin özetinde bu kadar ya da daha az farklı bit "aynı sayfa" sayılır


@dataclass(frozen=True)
class Check:
    kod: str
    baslik: str
    sonuc: str  # "dogru" | "yanlis" | "bilinmiyor"
    gerekce: str
    sayfalar: tuple[int, ...] = ()

    def to_dict(self) -> dict:
        return {"kod": self.kod, "baslik": self.baslik, "sonuc": self.sonuc, "gerekce": self.gerekce, "sayfalar": list(self.sayfalar)}


@dataclass(frozen=True)
class LogbookReport:
    page_count: int
    checks: tuple[Check, ...] = field(default_factory=tuple)


def normalize_link(link: str | None) -> str | None:
    """Karşılaştırma için: şema, www., sondaki / ve boşluklar atılır; alan adı küçük harfe çevrilir."""
    if not link or not link.strip():
        return None
    text = link.strip().replace(" ", "")
    if "://" not in text:
        text = "https://" + text
    parts = urlsplit(text)
    host = parts.netloc.lower().removeprefix("www.")
    path = parts.path.rstrip("/")
    query = f"?{parts.query}" if parts.query else ""
    return f"{host}{path}{query}" if host else None


def _pages(numbers: list[int]) -> str:
    return ", ".join(str(n) for n in numbers)


def duplicate_pairs(hashes: dict[int, str], max_distance: int = DUPLICATE_MAX_DISTANCE) -> list[tuple[int, int]]:
    pages = sorted(hashes)
    return [(a, b) for i, a in enumerate(pages) for b in pages[i + 1 :] if hamming(hashes[a], hashes[b]) <= max_distance]


def daily_pages(reading: LogbookReading) -> list[int]:
    return [p.page for p in reading.pages if p.page_type == "gunluk"]


def evaluate(
    reading: LogbookReading,
    marks: LogbookMarks,
    page_count: int,
    page_hashes: dict[int, str],
    *,
    workdays: int | None,
    entered_link: str | None,
) -> LogbookReport:
    daily = [p for p in reading.pages if p.page_type == "gunluk"]
    daily_numbers = [p.page for p in daily]
    observed = {m.page: m for m in marks.pages}
    checks: list[Check] = []

    if len(reading.pages) != page_count:
        checks.append(Check("okuma", "Sayfaların okunması", "bilinmiyor",
                            f"PDF'te {page_count} sayfa var, model {len(reading.pages)} sayfa için gözlem yazdı; sonuçları dikkatle inceleyin."))

    if workdays is None:
        checks.append(Check("sayfa_sayisi", "Günlük sayfa sayısı", "bilinmiyor", f"{len(daily)} günlük sayfa var; stajın iş günü sayısı bilinmiyor."))
    elif len(daily) >= workdays:
        checks.append(Check("sayfa_sayisi", "Günlük sayfa sayısı", "dogru", f"{len(daily)} günlük sayfa var; iş günü sayısı {workdays}."))
    else:
        checks.append(Check("sayfa_sayisi", "Günlük sayfa sayısı", "yanlis",
                            f"{len(daily)} günlük sayfa var, en az {workdays} olmalı (her iş günü için en az bir sayfa)."))

    unseen = [n for n in daily_numbers if n not in observed]
    if unseen:
        checks.append(Check("kesit", "İmza ve kaşe kesitleri", "bilinmiyor",
                            f"Şu sayfaların imza/kaşe gözlemi gelmedi: {_pages(unseen)}; elle inceleyin.", tuple(unseen)))
    no_signature = [n for n in daily_numbers if n in observed and not observed[n].signature_present]
    checks.append(Check("imza", "Her günlük sayfada imza", "yanlis" if no_signature else "dogru",
                        f"İmzası olmayan sayfalar: {_pages(no_signature)}." if no_signature else "Bütün günlük sayfalarda imza var.",
                        tuple(no_signature)))
    no_stamp = [n for n in daily_numbers if n in observed and not observed[n].stamp_present]
    checks.append(Check("kase", "Her günlük sayfada kaşe", "yanlis" if no_stamp else "dogru",
                        f"Kaşesi olmayan sayfalar: {_pages(no_stamp)}." if no_stamp else "Bütün günlük sayfalarda kaşe var.",
                        tuple(no_stamp)))

    last = reading.last_page
    read_link = normalize_link(last.video_link)
    checks.append(Check("video_linki", "Son sayfada video linki", "dogru" if read_link else "yanlis",
                        f"Son sayfadaki link: {last.video_link}." if read_link else "Son sayfada video linki bulunamadı."))
    checks.append(Check("karekod", "Son sayfada karekod", "dogru" if last.qr_present else "yanlis", last.qr_observation))
    mine = normalize_link(entered_link)
    if read_link and mine:
        same = read_link == mine
        checks.append(Check("link_eslesmesi", "Defterdeki link girilen linkle aynı", "dogru" if same else "yanlis",
                            "Defterdeki link girilen video linkiyle aynı." if same
                            else f"Defterdeki link ({last.video_link}) girilen linkten ({entered_link}) farklı."))

    pairs = duplicate_pairs({n: h for n, h in page_hashes.items() if n in daily_numbers})
    checks.append(Check("kopya_sayfa", "Birbirinin kopyası sayfa", "yanlis" if pairs else "dogru",
                        "Birebir aynı görünen sayfalar: " + "; ".join(f"{a} ve {b}" for a, b in pairs) + "." if pairs
                        else "Birbirinin kopyası olan günlük sayfa yok.",
                        tuple(sorted({n for pair in pairs for n in pair}))))
    return LogbookReport(page_count=page_count, checks=tuple(checks))
