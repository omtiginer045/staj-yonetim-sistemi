"""Görsel dil modeli sağlayıcılarının ortak arayüzü.

Kodun başka hiçbir yerinde model SDK'sı doğrudan çağrılmaz (CLAUDE.md, "Model").
"""

from typing import Protocol

from denetim.defter.sema import LogbookMarks, LogbookReading
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS, HeaderVersion
from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement
from denetim.model.okuma import Ek1Reading
from denetim.sohbet.sema import ChatReading


# judge_marks'a giden kesitlerin anahtarları ve modele söylenen adları.
MARK_CAPTIONS = {
    "authority_stamp": "İmza / Kaşe kutusundaki kaşe",
    "authority_signature": "yetkilinin imzası",
    "student_signature": "Öğrencinin Onayı kutusundaki öğrenci imzası",
}


class ProviderError(RuntimeError):
    """Sağlayıcı isteği reddetti ya da anlaşılmayan bir cevap verdi."""


class ProviderBusyError(ProviderError):
    """Sağlayıcı şu an cevap vermiyor (istek sınırı ya da yoğunluk); denetim sıraya alınmalı."""


class VisionProvider(Protocol):
    name: str
    model: str

    def extract_fields(self, pages: list[bytes]) -> Ek1Reading:
        """Sayfa görüntülerinden (JPEG) EK-1 alanlarının ham değerlerini okur (kural maddeleri için)."""
        ...

    def judge(self, pages: list[bytes], header_versions: tuple[HeaderVersion, ...] = DEFAULT_HEADER_VERSIONS) -> Ek1Judgement:
        """Talimat build_judge_prompt(header_versions) ile kurulur: madde 25 yalnızca yürürlükteki sürümleri kabul eder.
        Model maddelerinde (0, 9, 10, 25) karar verir; kaşe ve imzaların (19, 20, 22) var olup olmadığını ve yerini yazar."""
        ...

    def judge_marks(self, crops: dict[str, bytes]) -> Ek1MarksJudgement:
        """Kaşe ve imza kesitlerine (PNG; anahtarlar MARK_CAPTIONS'takiler) bakarak ıslaklık ve yapıştırma gözlemi yazar."""
        ...

    def review_logbook(self, pages: list[bytes]) -> LogbookReading:
        """Staj defterinin sayfalarını (JPEG) okur: sayfa türü, tarih, günlük özet, imza ve kaşe gözlemi,
        son sayfadaki video linki ve karekod, genel özet ve teknolojiler (GR-41, GR-42). Karar vermez."""
        ...

    def judge_logbook_marks(self, crops: dict[int, bytes]) -> LogbookMarks:
        """Günlük sayfaların alt kısmından kesitler (JPEG; anahtar sayfa numarası): imza ve kaşe var mı (GR-42)."""
        ...

    def answer_question(self, prompt: str) -> ChatReading:
        """Chatbot: kaynak parçalarını ve soruyu içeren metin istemine yapılandırılmış cevap (GR-61…GR-63).
        Öğrenci beklediği için kısa sürmeli: yoğunlukta uzun bekleme yerine ProviderBusyError."""
        ...
