"""python -m denetim.degerlendirme [--belge ek1_01.pdf] [--bekleme 5] [--sadece-onbellek]"""

import argparse
import sys
from pathlib import Path

from denetim.ayarlar import load_env_file
from denetim.degerlendirme.calistir import ExtractionCache, run_evaluation
from denetim.degerlendirme.olcum import acceptance
from denetim.degerlendirme.rapor import write_report
from denetim.degerlendirme.veri import DATA_DIR, REPORT_DIR, load_ground_truth, load_test_set
from denetim.model import get_provider


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m denetim.degerlendirme", description="Test setini denetler ve rapor yazar.")
    parser.add_argument("--belge", action="append", help="Yalnızca bu belge(ler) (ör. ek1_01.pdf); tekrarlanabilir.")
    parser.add_argument("--bekleme", type=float, default=5.0, help="İki istek arası bekleme, saniye (varsayılan 5).")
    parser.add_argument("--sadece-onbellek", action="store_true", help="Modele istek gönderme; yalnızca önbellekteki okumaları kullan.")
    parser.add_argument("--veri", type=Path, default=DATA_DIR, help="Test seti klasörü.")
    parser.add_argument("--rapor-klasoru", type=Path, default=REPORT_DIR, help="Raporun yazılacağı klasör.")
    args = parser.parse_args(argv)

    sys.stdout.reconfigure(encoding="utf-8")
    load_env_file()
    provider = get_provider()
    documents = load_test_set(args.veri)
    if args.belge:
        documents = [d for d in documents if d.name in set(args.belge)]
    print(f"{provider.name} / {provider.model}: {len(documents)} belge")
    runs = run_evaluation(documents, provider, cache=ExtractionCache(), use_api=not args.sadece_onbellek,
                          wait_seconds=args.bekleme)
    md, js = write_report(runs, load_ground_truth(args.veri), provider, args.rapor_klasoru)
    acc = acceptance(runs)
    print(f"Yakalanan hata: {acc.caught}/{acc.errors}; reddedilen temiz belge: {len(acc.rejected_clean)}/{len(acc.clean_documents)}")
    print(f"Rapor: {md}\nJSON:  {js}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
