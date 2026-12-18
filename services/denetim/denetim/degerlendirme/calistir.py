"""Test belgelerini sağlayıcıyla okuyup kural doğrulayıcılarından geçirir.

Modelin okumaları önbelleğe yazılır (services/denetim/.cache, commit edilmez): aynı belge,
sağlayıcı, model ve talimat sürümü için ikinci kez istek gönderilmez.
"""

import hashlib
import json
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

from denetim.ayarlar import SERVICE_ROOT
from denetim.degerlendirme.veri import CALENDAR_FILE, EvalDocument
from denetim.kurallar.alanlar import CheckContext
from denetim.kurallar.maddeler import RULE_CHECKS, run_rule_checks
from denetim.kurallar.sonuc import ItemResult
from denetim.model.istem import PROMPT_VERSION
from denetim.model.okuma import Ek1Reading, to_fields
from denetim.model.saglayici import ProviderError, VisionProvider
from denetim.pdf.sayfalar import render_pages
from denetim.takvim.veri import AcademicCalendar, load_calendar

DEFAULT_CACHE_DIR = SERVICE_ROOT / ".cache" / "cikarim"


@dataclass
class DocumentRun:
    document: EvalDocument
    reading: Ek1Reading | None = None
    results: dict[int, ItemResult] = field(default_factory=dict)
    error: str | None = None
    from_cache: bool = False
    seconds: float | None = None
    attempts: int | None = None


class ExtractionCache:
    def __init__(self, directory: Path = DEFAULT_CACHE_DIR):
        self.directory = Path(directory)

    def _path(self, pdf: bytes, provider: VisionProvider) -> Path:
        settings = getattr(provider, "cache_tag", "")
        key = hashlib.sha256(pdf + f"|{provider.name}|{provider.model}|{PROMPT_VERSION}|{settings}".encode()).hexdigest()[:24]
        return self.directory / f"{key}.json"

    def get(self, pdf: bytes, provider: VisionProvider) -> dict | None:
        path = self._path(pdf, provider)
        return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else None

    def put(self, pdf: bytes, provider: VisionProvider, entry: dict) -> None:
        path = self._path(pdf, provider)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(entry, ensure_ascii=False, indent=1), encoding="utf-8")


def rule_items(document: EvalDocument) -> set[int]:
    """Belgede etiketi olan kural maddeleri (model maddeleri 6. adımda)."""
    return set(document.labels) & set(RULE_CHECKS)


def run_evaluation(
    documents: list[EvalDocument],
    provider: VisionProvider,
    *,
    cache: ExtractionCache,
    calendar: AcademicCalendar | None = None,
    use_api: bool = True,
    wait_seconds: float = 5.0,
    log: Callable[[str], None] = print,
    sleep: Callable[[float], None] = time.sleep,
) -> list[DocumentRun]:
    calendar = calendar or load_calendar(CALENDAR_FILE)
    runs: list[DocumentRun] = []
    requested = False
    for document in documents:
        if not rule_items(document):
            log(f"{document.name}: kural maddesi etiketi yok, atlandı")
            continue
        run = DocumentRun(document)
        pdf = document.path.read_bytes()
        cached = cache.get(pdf, provider)
        if cached:
            run.reading = Ek1Reading.model_validate(cached["reading"])
            run.from_cache, run.seconds, run.attempts = True, cached.get("seconds"), cached.get("attempts")
        elif not use_api:
            run.error = "önbellekte okuma yok (--sadece-onbellek)"
        else:
            if requested and wait_seconds:
                sleep(wait_seconds)  # ücretsiz katmanın dakikalık istek sınırı için
            requested = True
            started = time.monotonic()
            try:
                run.reading = provider.extract_fields(render_pages(pdf))
            except ProviderError as exc:
                run.error = str(exc)
            run.seconds = round(time.monotonic() - started, 1)
            run.attempts = getattr(provider, "last_attempts", None)
            if run.reading:
                cache.put(pdf, provider, {
                    "document": document.name, "provider": provider.name, "model": provider.model,
                    "prompt_version": PROMPT_VERSION, "seconds": run.seconds, "attempts": run.attempts,
                    "reading": run.reading.model_dump(),
                })
        if run.reading:
            context = CheckContext(uploaded_at=document.upload_at, calendar=calendar)
            run.results = {r.item: r for r in run_rule_checks(to_fields(run.reading), context)}
        status = run.error or ("önbellekten" if run.from_cache else f"{run.seconds} sn, {run.attempts} deneme")
        log(f"{document.name}: {status}")
        runs.append(run)
    return runs
