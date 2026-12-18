"""Değerlendirme raporu: Markdown (okumak için) ve JSON (karşılaştırmak için)."""

import json
from datetime import date
from pathlib import Path

from denetim.degerlendirme.calistir import DocumentRun
from denetim.degerlendirme.olcum import acceptance, field_accuracy, field_differences, score_items
from denetim.kurallar.maddeler import LABELS
from denetim.model.istem import PROMPT_VERSION
from denetim.model.saglayici import VisionProvider

MAX_SECONDS = 60  # FO-07
MODEL_ITEMS = "0, 9, 10, 19, 20, 22, 25"


def _pct(part: int, whole: int) -> str:
    """Yüzde; tam değilse bir ondalıkla (412/414 → %99,5; %100'e yuvarlanmaz)."""
    if not whole:
        return "—"
    value = 100 * part / whole
    return f"%{value:.0f}" if value == int(value) else f"%{value:.1f}".replace(".", ",")


def _value(value: object) -> str:
    return "boş" if value in (None, (), "") else f"`{value}`"


def _markdown(runs: list[DocumentRun], truth: dict, provider: VisionProvider, today: date) -> str:
    read = [r for r in runs if r.reading]
    failed = [r for r in runs if r.error]
    scores = score_items(runs)
    acc = acceptance(runs)
    lines = [
        f"# Değerlendirme: {provider.name} / {provider.model}",
        "",
        f"Tarih: {today:%d.%m.%Y} · Talimat sürümü: {PROMPT_VERSION} · Denetlenen belge: {len(read)}"
        f" · Okunamayan: {len(failed)} · Önbellekten: {sum(r.from_cache for r in read)}",
        "",
        f"> Kapsam: kural türündeki maddeler. Model maddeleri ({MODEL_ITEMS}) 6. adımda eklenecek."
        " Etiketi olmayan madde değerlendirme dışındadır (EK-1A belgesi yalnızca madde 0 için etiketli).",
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
        "| Madde | Konu | Değerlendirilen | Doğru karar | Yakalanan hata | Yanlış red | Kaçan hata |",
        "|---|---|---|---|---|---|---|",
    ]
    for item, s in scores.items():
        lines.append(f"| {item} | {LABELS[item]} | {s.total} | {s.correct} ({_pct(s.correct, s.total)}) | {s.tp} | {s.fp} | {s.fn} |")
    total = [sum(getattr(s, k) for s in scores.values()) for k in ("tp", "fp", "fn", "tn")]
    correct, count = total[0] + total[3], sum(total)
    lines.append(f"| **Toplam** | | {count} | {correct} ({_pct(correct, count)}) | {total[0]} | {total[1]} | {total[2]} |")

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
                  f" {len(slow)} belge {MAX_SECONDS} saniyeyi aştı. Süreye 429/503 sonrası bekleyip yeniden denemeler dahildir.", "",
                  "| Belge | Süre (sn) | Deneme |", "|---|---|---|"]
        lines += [f"| {r.document.name} | {r.seconds} | {r.attempts} |" for r in timed]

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
        "date": today.isoformat(),
        "acceptance": {"errors": acc.errors, "caught": acc.caught, "clean_documents": acc.clean_documents,
                       "rejected_clean": acc.rejected_clean},
        "items": {str(i): vars(s) for i, s in score_items(runs).items()},
        "runs": [
            {
                "document": r.document.name,
                "error": r.error,
                "from_cache": r.from_cache,
                "seconds": r.seconds,
                "attempts": r.attempts,
                "reading": r.reading.model_dump() if r.reading else None,
                "results": [res.to_dict() for _, res in sorted(r.results.items())],
            }
            for r in runs
        ],
    }


def write_report(runs: list[DocumentRun], truth: dict, provider: VisionProvider, directory: Path,
                 *, today: date | None = None) -> tuple[Path, Path]:
    today = today or date.today()
    directory.mkdir(parents=True, exist_ok=True)
    stem = f"{today.isoformat()}-{provider.name}-{provider.model}"
    md, js = directory / f"{stem}.md", directory / f"{stem}.json"
    md.write_text(_markdown(runs, truth, provider, today), encoding="utf-8", newline="\n")
    js.write_text(json.dumps(_json(runs, provider, today), ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    return md, js
