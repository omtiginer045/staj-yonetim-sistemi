"""Bir maddenin denetim sonucu ve CLAUDE.md'deki JSON biçimi."""

from dataclasses import dataclass
from typing import Literal

DecisionType = Literal["kural", "model", "model_pdf"]


@dataclass(frozen=True)
class ItemResult:
    item: int
    passed: bool
    reason: str
    read_value: str | None = None
    decision_type: DecisionType = "kural"

    def to_dict(self) -> dict:
        return {
            "madde": self.item,
            "sonuc": "dogru" if self.passed else "yanlis",
            "gerekce": self.reason,
            "okunan_deger": self.read_value,
            "karar_turu": self.decision_type,
        }
