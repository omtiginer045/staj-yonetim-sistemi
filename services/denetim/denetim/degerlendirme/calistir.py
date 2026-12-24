"""Test belgelerini denetim akışından (denetim/akis.py) geçirir.

Modelin cevapları önbelleğe yazılır (services/denetim/.cache, commit edilmez): aynı belge, sağlayıcı,
model, ayarlar ve talimat sürümü için ikinci kez istek gönderilmez. Alan çıkarımı `.cache/cikarim/`,
model kararı `.cache/karar/`, kaşe ve imza kesitlerinin değerlendirmesi `.cache/isaret/` altındadır
(kesitlerin anahtarı görüntülerin kendisidir: model kararındaki yer değişirse yeniden istenir).

Tekrar eden kaşe/imza denetimi (madde 19, 20, 22) iki geçişle yapılır: önce her belge denetlenir ve
işaretlere düşen resimlerin özetleri toplanır; sonra her belge, diğer belgelerin özetleriyle yeniden
denetlenir. İkinci geçiş yalnızca önbelleği kullanır, modele istek göndermez.
"""

import hashlib
import json
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

from denetim.akis import CheckReport, check_document
from denetim.ayarlar import SERVICE_ROOT
from denetim.degerlendirme.veri import CALENDAR_FILE, EvalDocument
from denetim.kurallar.alanlar import CheckContext, KnownMark
from denetim.kurallar.sonuc import ItemResult
from denetim.model.istem import JUDGE_PROMPT_VERSION, MARKS_PROMPT_VERSION, PROMPT_VERSION
from denetim.kurallar.form_surumleri import DEFAULT_HEADER_VERSIONS
from denetim.model.karar import Ek1Judgement, Ek1MarksJudgement
from denetim.model.okuma import Ek1Reading
from denetim.model.saglayici import ProviderError, VisionProvider
from denetim.takvim.veri import AcademicCalendar, load_calendar

DEFAULT_CACHE_DIR = SERVICE_ROOT / ".cache"
EXTRACTION, JUDGEMENT, MARKS = "cikarim", "karar", "isaret"
VERSIONS = {EXTRACTION: PROMPT_VERSION, JUDGEMENT: JUDGE_PROMPT_VERSION, MARKS: MARKS_PROMPT_VERSION}
KIND_NAMES = {EXTRACTION: "okuma", JUDGEMENT: "model kararı", MARKS: "kaşe/imza değerlendirmesi"}


@dataclass
class CallInfo:
    from_cache: bool
    seconds: float | None = None
    attempts: int | None = None


@dataclass
class DocumentRun:
    document: EvalDocument
    report: CheckReport | None = None
    results: dict[int, ItemResult] = field(default_factory=dict)
    error: str | None = None
    calls: dict[str, CallInfo] = field(default_factory=dict)  # EXTRACTION / JUDGEMENT / MARKS

    @property
    def reading(self) -> Ek1Reading | None:
        return self.report.reading if self.report else None

    @property
    def judgement(self) -> Ek1Judgement | None:
        return self.report.judgement if self.report else None

    @property
    def marks_judgement(self) -> Ek1MarksJudgement | None:
        return self.report.marks_judgement if self.report else None

    @property
    def from_cache(self) -> bool:
        return bool(self.calls) and all(c.from_cache for c in self.calls.values())

    @property
    def seconds(self) -> float | None:
        values = [c.seconds for c in self.calls.values() if c.seconds is not None]
        return round(sum(values), 1) if values else None

    @property
    def attempts(self) -> int | None:
        values = [c.attempts for c in self.calls.values() if c.attempts is not None]
        return sum(values) if values else None


class ModelCache:
    def __init__(self, directory: Path = DEFAULT_CACHE_DIR):
        self.directory = Path(directory)

    def _path(self, kind: str, data: bytes, provider: VisionProvider) -> Path:
        settings = getattr(provider, "cache_tag", "")
        if kind == EXTRACTION:  # 5. adımdaki anahtar; önceki okumalar geçerli kalır
            text = f"|{provider.name}|{provider.model}|{PROMPT_VERSION}|{settings}"
        else:
            text = f"|{kind}|{provider.name}|{provider.model}|{VERSIONS[kind]}|{settings}"
        key = hashlib.sha256(data + text.encode()).hexdigest()[:24]
        return self.directory / kind / f"{key}.json"

    def get(self, kind: str, data: bytes, provider: VisionProvider) -> dict | None:
        path = self._path(kind, data, provider)
        return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else None

    def put(self, kind: str, data: bytes, provider: VisionProvider, entry: dict) -> None:
        path = self._path(kind, data, provider)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(entry, ensure_ascii=False, indent=1), encoding="utf-8")


class Pacer:
    """Ücretsiz katmanın dakikalık istek sınırı için iki istek arasında bekler."""

    def __init__(self, wait_seconds: float, sleep: Callable[[float], None] = time.sleep):
        self.wait_seconds, self._sleep, self._requested = wait_seconds, sleep, False

    def before_request(self) -> None:
        if self._requested and self.wait_seconds:
            self._sleep(self.wait_seconds)
        self._requested = True


class CachedProvider:
    """Tek bir belge için önbellekli sağlayıcı: önce önbelleğe bakar, yoksa (izin varsa) istek gönderir."""

    def __init__(self, provider: VisionProvider, cache: ModelCache, document: EvalDocument, pdf: bytes,
                 *, use_api: bool, pacer: Pacer):
        self.name, self.model = provider.name, provider.model
        self._provider, self._cache, self._document, self._pdf = provider, cache, document, pdf
        self._use_api, self._pacer = use_api, pacer
        self.calls: dict[str, CallInfo] = {}

    def extract_fields(self, pages: list[bytes]) -> Ek1Reading:
        return self._call(EXTRACTION, self._pdf, "reading", Ek1Reading, self._provider.extract_fields, pages)

    def judge(self, pages: list[bytes], header_versions=DEFAULT_HEADER_VERSIONS) -> Ek1Judgement:
        # Değerlendirme kural belgesindeki iki sürümle yapılır; önbellek anahtarı bu yüzden sürüm taşımaz.
        if header_versions != DEFAULT_HEADER_VERSIONS:
            raise ValueError("Değerlendirme yalnızca varsayılan form sürümleriyle çalışır.")
        return self._call(JUDGEMENT, self._pdf, "judgement", Ek1Judgement, self._provider.judge, pages)

    def judge_marks(self, crops: dict[str, bytes]) -> Ek1MarksJudgement:
        key = b"".join(kind.encode() + png for kind, png in sorted(crops.items()))
        return self._call(MARKS, key, "marks", Ek1MarksJudgement, self._provider.judge_marks, crops)

    def _call(self, kind, data, key, schema, method, argument):
        cached = self._cache.get(kind, data, self._provider)
        if cached:
            self.calls[kind] = CallInfo(True, cached.get("seconds"), cached.get("attempts"))
            return schema.model_validate(cached[key])
        if not self._use_api:
            raise ProviderError(f"önbellekte {KIND_NAMES[kind]} yok (--sadece-onbellek)")
        self._pacer.before_request()
        started = time.monotonic()
        try:
            result = method(argument)
        finally:
            seconds = round(time.monotonic() - started, 1)
            self.calls[kind] = CallInfo(False, seconds, getattr(self._provider, "last_attempts", None))
        self._cache.put(kind, data, self._provider, {
            "document": self._document.name, "provider": self.name, "model": self.model,
            "prompt_version": VERSIONS[kind], "seconds": seconds, "attempts": self.calls[kind].attempts,
            key: result.model_dump(),
        })
        return result


def _check(document: EvalDocument, provider: VisionProvider, cache: ModelCache, calendar: AcademicCalendar,
           known: tuple[KnownMark, ...], *, use_api: bool, pacer: Pacer) -> DocumentRun:
    run = DocumentRun(document)
    pdf = document.path.read_bytes()
    cached = CachedProvider(provider, cache, document, pdf, use_api=use_api, pacer=pacer)
    context = CheckContext(uploaded_at=document.upload_at, calendar=calendar, known_marks=known)
    try:
        run.report = check_document(pdf, context, cached)
        run.results = {r.item: r for r in run.report.items}
    except ProviderError as exc:
        run.error = str(exc)
    run.calls = cached.calls
    return run


def run_evaluation(
    documents: list[EvalDocument],
    provider: VisionProvider,
    *,
    cache: ModelCache,
    calendar: AcademicCalendar | None = None,
    use_api: bool = True,
    wait_seconds: float = 5.0,
    log: Callable[[str], None] = print,
    sleep: Callable[[float], None] = time.sleep,
) -> list[DocumentRun]:
    calendar = calendar or load_calendar(CALENDAR_FILE)
    pacer = Pacer(wait_seconds, sleep)
    runs: list[DocumentRun] = []
    for document in documents:
        if not document.labels:
            log(f"{document.name}: etiket yok, atlandı")
            continue
        run = _check(document, provider, cache, calendar, (), use_api=use_api, pacer=pacer)
        if run.error:
            status = run.error
        elif run.from_cache:
            status = "önbellekten"
        else:
            status = f"{run.seconds} sn, {run.attempts} deneme"
        log(f"{document.name}: {status}")
        runs.append(run)

    # İkinci geçiş: diğer belgelerdeki kaşe ve imza özetleriyle tekrar denetimi (yalnızca önbellek).
    marks = {
        run.document.name: tuple(KnownMark(run.document.name, m.kind, m.dhash) for m in run.report.marks)
        for run in runs if run.report
    }
    for run in runs:
        known = tuple(mark for name, own in marks.items() if name != run.document.name for mark in own)
        if run.report is None or not known:
            continue
        second = _check(run.document, provider, cache, calendar, known, use_api=False, pacer=pacer)
        if second.report:
            run.report, run.results = second.report, second.results
    return runs
