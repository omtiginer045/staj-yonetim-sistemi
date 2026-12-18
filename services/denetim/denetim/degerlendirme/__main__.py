"""python -m denetim.degerlendirme [--kume sinama] [--belge ek1_01.pdf] [--bekleme 5] [--sadece-onbellek]
                                 [--karsilastir onceki.json] [--ad-eki surum2]"""

import argparse
import sys
from pathlib import Path

from denetim.ayarlar import load_env_file
from denetim.degerlendirme.calistir import ModelCache, run_evaluation
from denetim.degerlendirme.olcum import acceptance
from denetim.degerlendirme.rapor import write_report
from denetim.degerlendirme.veri import REPORT_DIR, SETS, load_ground_truth, load_test_set
from denetim.model import get_provider


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m denetim.degerlendirme", description="Test setini denetler ve rapor yazar.")
    parser.add_argument("--belge", action="append", help="Yalnızca bu belge(ler) (ör. ek1_01.pdf); tekrarlanabilir.")
    parser.add_argument("--bekleme", type=float, default=5.0, help="İki istek arası bekleme, saniye (varsayılan 5).")
    parser.add_argument("--sadece-onbellek", action="store_true", help="Modele istek gönderme; yalnızca önbellekteki okumaları kullan.")
    parser.add_argument("--kume", choices=sorted(SETS), default="gelistirme",
                        help="Geliştirme kümesi (sentetik, varsayılan) ya da sınama kümesi (taranmış formlar).")
    parser.add_argument("--veri", type=Path, help="Test seti klasörü (--kume yerine).")
    parser.add_argument("--karsilastir", type=Path, help="Önceki bir raporun JSON'u: madde sonuçları yan yana gösterilir.")
    parser.add_argument("--ad-eki", help="Rapor dosya adının sonuna eklenir (aynı gün başka bir raporun üstüne yazmamak için).")
    parser.add_argument("--rapor-klasoru", type=Path, default=REPORT_DIR, help="Raporun yazılacağı klasör.")
    args = parser.parse_args(argv)

    sys.stdout.reconfigure(encoding="utf-8")
    load_env_file()
    provider = get_provider()
    data_dir = args.veri or SETS[args.kume]
    suffix = "-".join(part for part in ((args.kume if args.kume != "gelistirme" else None), args.ad_eki) if part)
    documents = load_test_set(data_dir)
    if args.belge:
        documents = [d for d in documents if d.name in set(args.belge)]
    print(f"{provider.name} / {provider.model}: {len(documents)} belge")
    runs = run_evaluation(documents, provider, cache=ModelCache(), use_api=not args.sadece_onbellek,
                          wait_seconds=args.bekleme)
    md, js = write_report(runs, load_ground_truth(data_dir), provider, args.rapor_klasoru,
                          suffix=suffix, set_name=args.kume, previous=args.karsilastir)
    acc = acceptance(runs)
    print(f"Yakalanan hata: {acc.caught}/{acc.errors}; reddedilen temiz belge: {len(acc.rejected_clean)}/{len(acc.clean_documents)}")
    print(f"Rapor: {md}\nJSON:  {js}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
