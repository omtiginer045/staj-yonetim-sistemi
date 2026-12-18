"""Bir EK-1 belgesinin baştan sona denetimi (CLAUDE.md, "Belge denetimi" → Akış).

PDF → sayfa görüntüleri → (1) model kararı (judge): madde 0, 9, 10, 25 ve kaşe/imza gözlemleri
    → belge EK-1A ise burada durulur: kural seti tanımlı değil, komisyon elle inceler
    → (2) alan çıkarımı (extract_fields) → kural doğrulayıcıları
    → (3) PDF yapı incelemesi → madde 19, 20, 22
    → madde listesi

Uç nokta (9. adım) bu işlevin üstüne yazılır. Modele istekler sağlayıcı arayüzünden gider.
"""

from dataclasses import dataclass, field

from denetim.kurallar.alanlar import CheckContext
from denetim.kurallar.maddeler import run_rule_checks
from denetim.kurallar.model_maddeleri import MARK_ITEMS, form_type_result, judge_items, mark_evidence
from denetim.kurallar.sonuc import ItemResult
from denetim.model.karar import Ek1Judgement
from denetim.model.okuma import Ek1Reading, to_fields
from denetim.model.saglayici import VisionProvider
from denetim.pdf.sayfalar import render_pages
from denetim.pdf.yapi import PdfStructure, inspect_pdf


@dataclass(frozen=True)
class MarkFingerprint:
    """Bu belgede bir işarete (kaşe, imza) düşen ayrı resmin özeti; web uygulaması saklar."""

    kind: str
    page: int
    dhash: str

    def to_dict(self) -> dict:
        return {"tur": self.kind, "sayfa": self.page + 1, "dhash": self.dhash}


@dataclass
class CheckReport:
    form_type: str  # Ek1Judgement.form_type.form_type
    ruleset_defined: bool  # EK-1A için kural seti yok: başvuru reddedilmez, komisyona gider
    items: list[ItemResult]
    marks: list[MarkFingerprint] = field(default_factory=list)
    judgement: Ek1Judgement | None = None
    reading: Ek1Reading | None = None
    structure: PdfStructure | None = None

    def to_dict(self) -> dict:
        return {
            "belge_turu": self.form_type,
            "kural_seti_tanimli": self.ruleset_defined,
            "maddeler": [r.to_dict() for r in self.items],
            "isaretler": [m.to_dict() for m in self.marks],
        }


def check_document(pdf: bytes, context: CheckContext, provider: VisionProvider) -> CheckReport:
    pages = render_pages(pdf)
    structure = inspect_pdf(pdf)
    judgement = provider.judge(pages)
    form_type = judgement.form_type.form_type
    if form_type == "EK-1A":
        return CheckReport(form_type, False, [form_type_result(judgement)], judgement=judgement, structure=structure)

    reading = provider.extract_fields(pages)
    items = run_rule_checks(to_fields(reading), context) + judge_items(judgement, structure, context.known_marks)
    evidence = mark_evidence(judgement, structure)
    marks = [
        MarkFingerprint(kind, image.page, image.dhash)
        for kind in MARK_ITEMS.values()
        for image in evidence[kind].images
    ]
    return CheckReport(
        form_type, True, sorted(items, key=lambda r: r.item), marks,
        judgement=judgement, reading=reading, structure=structure,
    )
