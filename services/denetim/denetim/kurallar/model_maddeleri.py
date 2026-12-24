"""Model maddelerinin sonuçları (0, 9, 10, 25: modelle karar; 19, 20, 22: model ve PDF incelemesi).

Saf fonksiyonlar: modelin kararını (Ek1Judgement) ve PDF yapı incelemesini (PdfStructure) alır,
madde sonuçlarını (ItemResult) döndürür. Modele istek göndermez.

Madde 19, 20 ve 22'de kural belgesinin üç koşulu ("var", "ıslak", "resim olarak yapıştırılmamış")
iki kaynaktan denetlenir:
- Model: işaretin varlığı ve yeri (judge), kesit görüntüsünde ıslaklık ve "Resim olarak yapıştırılmamış"
  tanımının görsel koşulları: düz renkli dikdörtgen zemin, keskin kenar, farklı çözünürlük (judge_marks).
- PDF yapı incelemesi: işaretin yerine düşen ayrı gömülü resim, başka belgede birebir tekrar.
Koşullardan biri bile sağlanmıyorsa madde yanlıştır. PDF incelemesi yalnızca kanıt ekler; modelin
yanlış kararını doğruya çeviremez. Hangi resmin hangi işarete düştüğünü modelin bildirdiği yer belirler.
"""

from dataclasses import dataclass

from denetim.kurallar.alanlar import KnownMark
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion, matching_version
from denetim.kurallar.maddeler import LABELS
from denetim.kurallar.sonuc import ItemResult
from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement, ItemJudgement, MarkAssessment, MarkLocation
from denetim.pdf.yapi import SAME_IMAGE_MAX_DISTANCE, EmbeddedImage, PdfStructure, hamming

MODEL_ITEMS = (0, 9, 10, 25)
MARK_ITEMS = {19: "authority_stamp", 20: "authority_signature", 22: "student_signature"}
MARK_NAMES = {"authority_stamp": "kaşe", "authority_signature": "yetkilinin imzası", "student_signature": "öğrenci imzası"}

BOX_MARGIN = 0.02  # modelin kutusu her yönde sayfa boyutunun bu kadarı genişletilir
MIN_OVERLAP = 0.5  # resim ile kutunun kesişimi, küçük olanın alanının en az bu kadarı olmalı
MAX_BOX_SHARE = 0.25  # sayfanın dörtte birinden büyük kutu bir kaşe ya da imza için akla yatkın değil


@dataclass(frozen=True)
class MarkEvidence:
    kind: str
    located: bool  # model işaretin yerini geçerli bir kutuyla bildirdi mi
    images: tuple[EmbeddedImage, ...] = ()  # işarete düşen ayrı resimler
    repeats: tuple[tuple[KnownMark, int], ...] = ()  # (eşleşen görüntü, farklı bit sayısı)


def _reason(item: int, detail: str) -> str:
    return f"Madde {item}, {LABELS[item]}: {detail}"


def _upper_first(text: str) -> str:
    return text[:1].upper() + text[1:]


def _sentence(text: str) -> str:
    text = " ".join(text.split()).rstrip(".")
    return _upper_first(f"{text}.") if text else ""


def mark_rect(observation: MarkLocation, structure: PdfStructure) -> tuple[int, tuple[float, float, float, float]] | None:
    """Modelin kutusunu (0-1000, [ymin, xmin, ymax, xmax]) sayfadaki PDF noktalarına çevirir; geçersizse None."""
    box = observation.box_2d
    if not observation.present or not box or len(box) != 4:
        return None
    pages = len(structure.page_sizes)
    page = (observation.page or 1) - 1
    if not 0 <= page < pages:
        return None
    ymin, xmin, ymax, xmax = (min(max(v, 0), 1000) / 1000 for v in box)
    if ymin >= ymax or xmin >= xmax or (ymax - ymin) * (xmax - xmin) > MAX_BOX_SHARE:
        return None
    width, height = structure.page_sizes[page]
    return page, (
        max(0.0, (xmin - BOX_MARGIN) * width),
        max(0.0, (ymin - BOX_MARGIN) * height),
        min(width, (xmax + BOX_MARGIN) * width),
        min(height, (ymax + BOX_MARGIN) * height),
    )


def _area(rect) -> float:
    return max(0.0, rect[2] - rect[0]) * max(0.0, rect[3] - rect[1])


def _overlaps(image: EmbeddedImage, rect) -> bool:
    inter = (max(image.rect[0], rect[0]), max(image.rect[1], rect[1]), min(image.rect[2], rect[2]), min(image.rect[3], rect[3]))
    smaller = min(_area(image.rect), _area(rect))
    return smaller > 0 and _area(inter) >= MIN_OVERLAP * smaller


def mark_evidence(judgement: Ek1Judgement, structure: PdfStructure, known: tuple[KnownMark, ...] = ()) -> dict[str, MarkEvidence]:
    evidence = {}
    for kind in MARK_ITEMS.values():
        located = mark_rect(getattr(judgement, kind), structure)
        if located is None:
            evidence[kind] = MarkEvidence(kind, located=False)
            continue
        page, rect = located
        images = tuple(i for i in structure.separate_images if i.page == page and _overlaps(i, rect))
        repeats = tuple(
            (mark, distance)
            for image in images
            for mark in known
            if (distance := hamming(image.dhash, mark.dhash)) <= SAME_IMAGE_MAX_DISTANCE
        )
        evidence[kind] = MarkEvidence(kind, True, images, repeats)
    return evidence


def _image_detail(image: EmbeddedImage) -> str:
    background = (
        "saydam zeminli" if image.background == "saydam"
        else f"düz renkli dikdörtgen zeminli ({image.background})" if image.flat_background
        else "zemini düz değil"
    )
    return f"{image.width_px}×{image.height_px} piksel, {image.dpi:.0f} dpi, {background}"


def _assessment_problems(name: str, assessment: MarkAssessment | None) -> list[str]:
    if assessment is None:
        return [f"{name} için ıslaklık değerlendirilemedi (model kesit görüntüsü için cevap vermedi)"]
    if not assessment.visible:
        return [f"{name} kesit görüntüsünde görünmüyor"]
    problems = []
    if not assessment.wet:
        problems.append(f"{name} ıslak görünmüyor")
    signs = [text for hit, text in (
        (assessment.flat_background, "çevresinde düz renkli dikdörtgen zemin var"),
        (assessment.sharp_edges, "kenarları keskin"),
        (assessment.resolution_differs, "çözünürlüğü belgenin geri kalanından farklı"),
    ) if hit]
    if signs:
        problems.append(f"{name} resim olarak yapıştırılmış görünüyor ({', '.join(signs)})")
    return problems


def model_mark_ok(location: MarkLocation, assessment: MarkAssessment | None) -> bool:
    """Yalnızca modelin gözlemine göre işaret kurala uyuyor mu (PDF kanıtı hariç; raporda karşılaştırma için)."""
    return location.present and not _assessment_problems("", assessment)


def _mark_result(item: int, location: MarkLocation, assessment: MarkAssessment | None, evidence: MarkEvidence) -> ItemResult:
    name = MARK_NAMES[evidence.kind]
    problems = [f"{name} yok"] if not location.present else _assessment_problems(name, assessment)
    for image in evidence.images:
        problems.append(f"PDF içinde ayrı resim olarak eklenmiş ({_image_detail(image)})")
    for mark, distance in evidence.repeats:
        same = "birebir aynı" if distance == 0 else f"neredeyse aynı ({distance} bit farklı)"
        problems.append(f"aynı görüntü {mark.document} belgesinde de var ({MARK_NAMES.get(mark.kind, mark.kind)}, {same})")

    if problems:
        detail = _upper_first("; ".join(problems)) + "."
    else:
        detail = f"{_upper_first(name)} var, ıslak; PDF içinde ayrı resim yok."
    if location.present and not evidence.located:
        detail += " PDF incelemesi yapılamadı: model işaretin yerini bildirmedi; sayfanın tamamı değerlendirildi."
    notes = [n for n in (_sentence(location.reason), _sentence(assessment.reason) if assessment and location.present else "") if n]
    if notes:
        detail += " Model: " + " ".join(notes)
    return ItemResult(item=item, passed=not problems, reason=_reason(item, detail), decision_type="model_pdf")


def _model_result(item: int, judgement: ItemJudgement) -> ItemResult:
    return ItemResult(
        item=item,
        passed=judgement.passed,
        reason=_reason(item, _sentence(judgement.reason) or ("kurala uyuyor." if judgement.passed else "kurala uymuyor.")),
        read_value=judgement.read_value.strip() if judgement.read_value else None,
        decision_type="model",
    )


def form_type_result(judgement: Ek1Judgement) -> ItemResult:
    """Madde 0. EK-1 dışındaki her tür (EK-1A, çelişkili, başka belge) yanlıştır."""
    j = judgement.form_type
    passed = j.passed and j.form_type == "EK-1"
    read = "; ".join(f"{label}: {value}" for label, value in (("Sağ üst", j.top_right_label), ("Başlık", j.title)) if value)
    detail = _sentence(j.reason)
    if j.form_type == "EK-1A":
        detail = f"Belge EK-1A (dönem içi staj) formu; bu form için kural seti tanımlı değil, komisyon elle inceler. {detail}"
    return ItemResult(item=0, passed=passed, reason=_reason(0, detail.strip()), read_value=read or None, decision_type="model")


def header_result(judgement: ItemJudgement, versions: tuple[HeaderVersion, ...]) -> ItemResult:
    """Madde 25: karar modelin. Okunan değerler yürürlükten kaldırılmış bir sürümle aynıysa madde yanlıştır ve
    gerekçe sürümü söyler (GR-81)."""
    result = _model_result(25, judgement)
    version = matching_version(judgement.read_value, versions)
    if version is None or version.active:
        return result
    current = max((v for v in versions if v.active), key=lambda v: v.revision_no)
    detail = f"Formun {version.label} sürümü yürürlükten kaldırıldı; {current.label} sürümünü Bilgi Merkezi'nden indirip doldur."
    return ItemResult(item=25, passed=False, reason=_reason(25, detail), read_value=result.read_value, decision_type="model")


def judge_items(
    judgement: Ek1Judgement,
    marks: Ek1MarksJudgement,
    structure: PdfStructure,
    known: tuple[KnownMark, ...] = (),
    header_versions: tuple[HeaderVersion, ...] = DEFAULT_HEADER_VERSIONS,
) -> list[ItemResult]:
    """Model maddelerinin (0, 9, 10, 19, 20, 22, 25) sonuçları, madde sırasıyla."""
    evidence = mark_evidence(judgement, structure, known)
    results = [
        form_type_result(judgement),
        _model_result(9, judgement.employee_count),
        _model_result(10, judgement.engineer_count),
        header_result(judgement.header_box, header_versions),
    ]
    results += [
        _mark_result(item, getattr(judgement, kind), getattr(marks, kind), evidence[kind]) for item, kind in MARK_ITEMS.items()
    ]
    return sorted(results, key=lambda r: r.item)
