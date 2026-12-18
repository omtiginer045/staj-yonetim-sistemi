"""Değerlendirme raporu: Markdown (okumak için) ve JSON (karşılaştırmak için)."""

import json
from datetime import date
from pathlib import Path

from denetim.degerlendirme.calistir import EXTRACTION, JUDGEMENT, MARKS, DocumentRun
from denetim.degerlendirme.olcum import (
    acceptance,
    field_accuracy,
    field_differences,
    mark_scores_by_source,
    score_items,
)
from denetim.kurallar.maddeler import LABELS
from denetim.kurallar.model_maddeleri import MARK_ITEMS, MARK_NAMES, mark_evidence, model_mark_ok
from denetim.model.istem import JUDGE_PROMPT_VERSION, MARKS_PROMPT_VERSION, PROMPT_VERSION
from denetim.model.saglayici import VisionProvider

MAX_SECONDS = 60  # FO-07
SET_NAMES = {"gelistirme": "geliştirme (sentetik, test_seti ile üretilir)", "sinama": "sınama (taranmış sahte formlar)"}
DECISION_NAMES = {"kural": "kural", "model": "model", "model_pdf": "model + PDF"}


def _pct(part: int, whole: int) -> str:
    """Yüzde; tam değilse bir ondalıkla (412/414 → %99,5; %100'e yuvarlanmaz)."""
    if not whole:
        return "—"
    value = 100 * part / whole
    return f"%{value:.0f}" if value == int(value) else f"%{value:.1f}".replace(".", ",")


def _value(value: object) -> str:
    return "boş" if value in (None, (), "") else f"`{value}`"


def _decision_types(runs: list[DocumentRun]) -> dict[int, str]:
    kinds: dict[int, str] = {}
    for run in runs:
        for item, result in run.results.items():
            kinds.setdefault(item, result.decision_type)
    return kinds


def _total_row(title: str, scores) -> str:
    scores = list(scores)
    tp, fp, fn, tn = (sum(getattr(s, k) for s in scores) for k in ("tp", "fp", "fn", "tn"))
    correct, count = tp + tn, tp + fp + fn + tn
    return f"| {title} | | | {count} | {correct} ({_pct(correct, count)}) | {tp} | {fp} | {fn} |"


def _rect(rect) -> str:
    return "(" + ", ".join(f"{v:.0f}" for v in rect) + ")"


def _model_ok(run: DocumentRun, kind: str) -> bool:
    assessment = getattr(run.marks_judgement, kind) if run.marks_judgement else None
    return model_mark_ok(getattr(run.judgement, kind), assessment)


def _mark_observations(runs: list[DocumentRun]) -> list[str]:
    """Kesit değerlendirmesinin koşul koşul dökümü: hangi koşul ne sıklıkla tetiklendi."""
    lines = ["", "## Kaşe ve imza kesitleri: koşul bazında", "",
             "Model her işaretin kesitinde kural belgesindeki koşulları ayrı ayrı yanıtladı. Hücreler: koşulun"
             " tetiklendiği işaret sayısı / değerlendirilen işaret; parantez içinde etiketi doğru olan (temiz) işaretlerde"
             " tetiklenme sayısı, yani yanlış reddin hangi koşuldan geldiği.", "",
             "| Madde | Değerlendirilen | Görünmüyor | Islak değil | Düz zemin | Keskin kenar | Farklı çözünürlük |",
             "|---|---|---|---|---|---|---|"]
    for item, kind in MARK_ITEMS.items():
        counts = {k: [0, 0] for k in ("visible", "wet", "flat_background", "sharp_edges", "resolution_differs")}
        total = 0
        for run in runs:
            assessment = getattr(run.marks_judgement, kind) if run.marks_judgement else None
            if assessment is None or item not in run.document.labels:
                continue
            total += 1
            clean = run.document.labels[item]
            triggered = {
                "visible": not assessment.visible, "wet": assessment.visible and not assessment.wet,
                "flat_background": assessment.flat_background, "sharp_edges": assessment.sharp_edges,
                "resolution_differs": assessment.resolution_differs,
            }
            for key, hit in triggered.items():
                if hit:
                    counts[key][0] += 1
                    counts[key][1] += clean
        cells = " | ".join(f"{a} ({b})" for a, b in counts.values())
        lines.append(f"| {item} ({LABELS[item]}) | {total} | {cells} |")
    return lines


def _comparison(runs: list[DocumentRun], previous: Path) -> list[str]:
    old = json.loads(previous.read_text(encoding="utf-8"))
    now = score_items(runs)
    acc, old_acc = acceptance(runs), old.get("acceptance", {})
    versions = lambda d: (f"çıkarım {d.get('prompt_version', '?')}, karar {d.get('judge_prompt_version', '—')},"
                          f" kesit {d.get('marks_prompt_version', '—')}")
    lines = ["", "## Önceki raporla karşılaştırma", "",
             f"Önceki: `{previous.name}` ({old.get('provider')} / {old.get('model')}; talimatlar: {versions(old)})."
             f" Şimdi: talimatlar {versions({'prompt_version': PROMPT_VERSION, 'judge_prompt_version': JUDGE_PROMPT_VERSION, 'marks_prompt_version': MARKS_PROMPT_VERSION})}.", "",
             f"Yakalanan hata: önce {old_acc.get('caught')}/{old_acc.get('errors')}, şimdi {acc.caught}/{acc.errors}."
             f" Reddedilen temiz belge: önce {len(old_acc.get('rejected_clean', []))}/{len(old_acc.get('clean_documents', []))}"
             f" ({', '.join(old_acc.get('rejected_clean', [])) or '—'}), şimdi {len(acc.rejected_clean)}/{len(acc.clean_documents)}"
             f" ({', '.join(acc.rejected_clean) or '—'}).", "",
             "| Madde | Doğru karar (önce → şimdi) | Yanlış red (önce → şimdi) | Kaçan hata (önce → şimdi) |",
             "|---|---|---|---|"]
    for item, s in now.items():
        o = old.get("items", {}).get(str(item))
        if not o:
            continue
        before = (o["tp"] + o["tn"], o["fp"], o["fn"])
        after = (s.correct, s.fp, s.fn)
        if before == after:
            continue
        lines.append(f"| {item} ({LABELS[item]}) | {before[0]} → {after[0]} | {before[1]} → {after[1]} | {before[2]} → {after[2]} |")
    if lines[-1].startswith("|---"):
        lines.append("| Değişen madde yok | | | |")
    else:
        lines.append("")
        lines.append("Yalnızca sonucu değişen maddeler gösterildi.")
    return lines


def _mark_sections(runs: list[DocumentRun]) -> list[str]:
    lines = ["", "## Kaşe ve imzalar: belge kaynağına göre (madde 19, 20, 22)", "",
             "Sentetik belgelerdeki \"ıslak\" kaşe ve imzalar gerçek mürekkebin taklididir: bu satırlar sistemin yalnızca"
             " bizim taklidimizi ayırt edebildiğini gösterir. Islaklık yargısı için gerçek taramalar gerekir.", "",
             "| Kaynak | Madde | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |",
             "|---|---|---|---|---|---|---|"]
    by_source = mark_scores_by_source(runs)
    for source, scores in by_source.items():
        for item, s in scores.items():
            lines.append(f"| {source} | {item} ({LABELS[item]}) | {s.total} | {s.correct} ({_pct(s.correct, s.total)})"
                         f" | {s.tp} | {s.fp} | {s.fn} |")
    if "gercek_tarama" not in by_source:
        lines += ["", "Test setinde gerçek tarama yok (`belgeler.csv`, `kaynak` sütunu); bütün satırlar sentetik."]

    lines += ["", "## PDF yapı incelemesi", "",
              "Sayfanın tamamını kaplayan resimler tarama sayılır ve listelenmez. Ayrı resimler, modelin bildirdiği"
              " işaret kutusuyla örtüşüyorsa o işarete atanır; hiçbir işarete düşmeyen resim (ör. form üst bilgisindeki"
              " logo) maddeleri etkilemez.", "",
              "| Belge | Sayfa | Yer (pt) | Piksel | dpi | Zemin | İşaret | Kaşe/imza kararı: model → sonuç |",
              "|---|---|---|---|---|---|---|---|"]
    disagreements, unlocated = [], []
    for run in runs:
        if not run.report or not run.judgement or not run.report.structure:
            continue
        evidence = mark_evidence(run.judgement, run.report.structure)
        for image in run.report.structure.separate_images:
            kinds = [k for k, e in evidence.items() if image in e.images]
            verdicts = []
            for kind in kinds:
                item = next(i for i, k in MARK_ITEMS.items() if k == kind)
                model_ok = _model_ok(run, kind)
                final = run.results[item].passed if item in run.results else None
                verdicts.append(f"{item}: {'doğru' if model_ok else 'yanlış'} → {'doğru' if final else 'yanlış'}")
            background = image.background or "düz değil"
            lines.append(f"| {run.document.name} | {image.page + 1} | {_rect(image.rect)} | {image.width_px}×{image.height_px}"
                         f" | {image.dpi:.0f} | {background} | {', '.join(MARK_NAMES[k] for k in kinds) or '—'}"
                         f" | {'; '.join(verdicts) or '—'} |")
        for item, kind in MARK_ITEMS.items():
            obs, ev = getattr(run.judgement, kind), evidence[kind]
            model_ok = _model_ok(run, kind)
            if obs.present and not ev.located:
                unlocated.append(f"{run.document.name}, madde {item} ({MARK_NAMES[kind]}): kutu {obs.box_2d}, sayfa {obs.page}")
            if model_ok and ev.images:
                disagreements.append(f"{run.document.name}, madde {item}: model ıslak dedi, PDF'te ayrı resim var.")
            assessment = getattr(run.marks_judgement, kind) if run.marks_judgement else None
            pasted = assessment and (assessment.flat_background or assessment.sharp_edges or assessment.resolution_differs)
            if obs.present and pasted and not ev.images:
                disagreements.append(f"{run.document.name}, madde {item}: model yapıştırılmış dedi, PDF'te ayrı resim yok.")
    lines += ["", "**Model ile PDF incelemesinin ayrıştığı yerler:**", ""]
    lines += [f"- {d}" for d in disagreements] or ["- Yok."]
    lines += ["", "**Model işareti gördü ama yerini geçerli bir kutuyla bildirmedi (PDF incelemesi yapılamadı):**", ""]
    lines += [f"- {u}" for u in unlocated] or ["- Yok."]
    return lines


def _markdown(runs: list[DocumentRun], truth: dict, provider: VisionProvider, today: date,
              set_name: str = "gelistirme", previous: Path | None = None) -> str:
    read = [r for r in runs if r.report]
    failed = [r for r in runs if r.error]
    scores = score_items(runs)
    acc = acceptance(runs)
    lines = [
        f"# Değerlendirme: {provider.name} / {provider.model}",
        "",
        f"Tarih: {today:%d.%m.%Y} · Küme: {SET_NAMES.get(set_name, set_name)}"
        f" · Talimat sürümü: çıkarım {PROMPT_VERSION}, karar {JUDGE_PROMPT_VERSION}, kesit {MARKS_PROMPT_VERSION}"
        f" · Denetlenen belge: {len(read)} · Okunamayan: {len(failed)} · Önbellekten: {sum(r.from_cache for r in read)}",
        "",
        "> Kapsam: kural maddeleri (model okur, kod karar verir), model maddeleri (0, 9, 10, 25) ve model + PDF"
        " incelemesi maddeleri (19, 20, 22). Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca"
        " madde 0 için etiketli; belge EK-1A tanınırsa diğer maddeler denetlenmez).",
        "",
        "## Kabul kriteri 2 (GEREKSINIMLER.md, Bölüm 9)",
        "",
        "| Ölçüt | Sonuç | Hedef | Durum |",
        "|---|---|---|---|",
        f"| Yakalanan bilinçli hata | {acc.caught}/{acc.errors} ({_pct(acc.caught, acc.errors)}) | en az %80 |"
        f" {'✅' if acc.caught_ratio is not None and acc.caught_ratio >= 0.8 else '❌'} |",
        f"| Reddedilen temiz belge | {len(acc.rejected_clean)}/{len(acc.clean_documents)}"
        f"{' (' + ', '.join(acc.rejected_clean) + ')' if acc.rejected_clean else ''} | 0 | {'✅' if not acc.rejected_clean else '❌'} |",
        "",
        "## Madde bazında",
        "",
        "Yakalanan hata: etiket yanlış, sistem de yanlış dedi. Yanlış red: etiket doğru, sistem yanlış dedi."
        " Kaçan hata: etiket yanlış, sistem doğru dedi.",
        "",
        "| Madde | Konu | Karar türü | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |",
        "|---|---|---|---|---|---|---|---|",
    ]
    kinds = _decision_types(runs)
    for item, s in scores.items():
        lines.append(f"| {item} | {LABELS[item]} | {DECISION_NAMES[kinds[item]]} | {s.total} |"
                     f" {s.correct} ({_pct(s.correct, s.total)}) | {s.tp} | {s.fp} | {s.fn} |")
    lines.append(_total_row("**Toplam**", scores.values()))
    for kind, name in DECISION_NAMES.items():
        group = [s for item, s in scores.items() if kinds[item] == kind]
        if group:
            lines.append(_total_row(f"Toplam: {name}", group))

    if previous:
        lines += _comparison(runs, previous)
    lines += _mark_sections(runs)
    lines += _mark_observations(runs)

    lines += ["", "## Alan okuma doğruluğu", "",
              "Modelin okuduğu değer, belgeye yazılan değerle karşılaştırıldı (boşluklar sadeleştirilerek; boş, `-`, `—` ve `yok` eşit sayıldı)."
              " Kaşelerde var/yok ve kaşedeki telefon ile e-posta karşılaştırıldı.", "",
              "| Alan | Doğru / toplam |", "|---|---|"]
    for name, (ok, n) in field_accuracy(runs, truth).items():
        lines.append(f"| `{name}` | {ok}/{n} ({_pct(ok, n)}) |")

    timed = [r for r in runs if r.seconds is not None]
    if timed:
        slow = [r for r in timed if r.seconds > MAX_SECONDS]
        lines += ["", f"## Süre (FO-07: belge başına en çok {MAX_SECONDS} sn)", "",
                  f"Ortalama {sum(r.seconds for r in timed) / len(timed):.1f} sn, en uzun {max(r.seconds for r in timed):.1f} sn;"
                  f" {len(slow)} belge {MAX_SECONDS} saniyeyi aştı. Süre model çağrılarının (alan çıkarımı, model kararı, kesit değerlendirmesi)"
                  " toplamıdır; 429/503 sonrası bekleyip yeniden denemeler dahildir. Önbellekteki süre, isteğin ilk"
                  " gönderildiği çalıştırmanınkidir.", "",
                  "| Belge | Çıkarım (sn) | Karar (sn) | Kesit (sn) | Toplam (sn) | Deneme |", "|---|---|---|---|---|---|"]
        for r in timed:
            parts = [r.calls.get(kind) for kind in (EXTRACTION, JUDGEMENT, MARKS)]
            cells = [str(c.seconds) if c and c.seconds is not None else "—" for c in parts]
            lines.append(f"| {r.document.name} | {' | '.join(cells)} | {r.seconds} | {r.attempts} |")

    lines += ["", "## Farklar", ""]
    any_difference = False
    for run in read:
        wrong = [(i, ok, p) for i, ok, p in ((i, run.document.labels[i], run.results[i].passed)
                 for i in sorted(run.results) if i in run.document.labels) if ok != p]
        diffs = field_differences(run, truth[run.document.name]) if run.document.name in truth else []
        if not wrong and not diffs:
            continue
        any_difference = True
        lines.append(f"### {run.document.name}")
        for item, ok, _ in wrong:
            kind = "yanlış red" if ok else "kaçan hata"
            lines.append(f"- **Madde {item}** ({kind}): {run.results[item].reason}")
        for name, expected, actual in diffs:
            lines.append(f"- Alan `{name}`: beklenen {_value(expected)}, okunan {_value(actual)}")
        lines.append("")
    if not any_difference:
        lines.append("Hiçbir belgede fark yok.")
    if failed:
        lines += ["", "## Okunamayan belgeler", ""]
        lines += [f"- {r.document.name}: {r.error}" for r in failed]
    return "\n".join(lines).rstrip() + "\n"


def _json(runs: list[DocumentRun], provider: VisionProvider, today: date) -> dict:
    acc = acceptance(runs)
    return {
        "provider": provider.name,
        "model": provider.model,
        "prompt_version": PROMPT_VERSION,
        "judge_prompt_version": JUDGE_PROMPT_VERSION,
        "marks_prompt_version": MARKS_PROMPT_VERSION,
        "date": today.isoformat(),
        "acceptance": {"errors": acc.errors, "caught": acc.caught, "clean_documents": acc.clean_documents,
                       "rejected_clean": acc.rejected_clean},
        "items": {str(i): vars(s) for i, s in score_items(runs).items()},
        "mark_items_by_source": {src: {str(i): vars(s) for i, s in sc.items()} for src, sc in mark_scores_by_source(runs).items()},
        "runs": [
            {
                "document": r.document.name,
                "error": r.error,
                "from_cache": r.from_cache,
                "seconds": r.seconds,
                "attempts": r.attempts,
                "calls": {kind: vars(call) for kind, call in r.calls.items()},
                "reading": r.reading.model_dump() if r.reading else None,
                "judgement": r.judgement.model_dump() if r.judgement else None,
                "marks_judgement": r.marks_judgement.model_dump() if r.marks_judgement else None,
                "report": r.report.to_dict() if r.report else None,
                "images": [vars(i) for i in r.report.structure.images] if r.report and r.report.structure else [],
                "results": [res.to_dict() for _, res in sorted(r.results.items())],
            }
            for r in runs
        ],
    }


def write_report(runs: list[DocumentRun], truth: dict, provider: VisionProvider, directory: Path,
                 *, today: date | None = None, suffix: str = "", set_name: str = "gelistirme",
                 previous: Path | None = None) -> tuple[Path, Path]:
    today = today or date.today()
    directory.mkdir(parents=True, exist_ok=True)
    stem = f"{today.isoformat()}-{provider.name}-{provider.model}" + (f"-{suffix}" if suffix else "")
    md, js = directory / f"{stem}.md", directory / f"{stem}.json"
    md.write_text(_markdown(runs, truth, provider, today, set_name, previous), encoding="utf-8", newline="\n")
    js.write_text(json.dumps(_json(runs, provider, today), ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    return md, js
