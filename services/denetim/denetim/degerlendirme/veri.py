"""Test setinin dosyaları: belgeler.csv, etiketler.csv, alanlar.json."""

import csv
import json
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[4]
DATA_DIR = REPO_ROOT / "test-data" / "ek1"  # geliştirme kümesi: test_seti ile üretilen sentetik belgeler
SINAMA_DIR = DATA_DIR / "sinama"  # sınama kümesi: elle doldurulup taranmış sahte formlar, CSV'ler elle yazılır
SETS = {"gelistirme": DATA_DIR, "sinama": SINAMA_DIR}
CALENDAR_FILE = REPO_ROOT / "data" / "akademik_takvim.json"
REPORT_DIR = REPO_ROOT / "docs" / "raporlar" / "degerlendirme"


@dataclass(frozen=True)
class EvalDocument:
    name: str
    path: Path
    template: str
    upload_at: datetime
    source: str  # "sentetik" ya da "gercek_tarama"
    labels: dict[int, bool]  # madde → beklenen sonuç doğru mu


def load_test_set(data_dir: Path = DATA_DIR) -> list[EvalDocument]:
    labels: dict[str, dict[int, bool]] = defaultdict(dict)
    with open(data_dir / "etiketler.csv", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            labels[row["belge"]][int(row["madde"])] = row["beklenen"] == "dogru"
    documents = []
    with open(data_dir / "belgeler.csv", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            documents.append(
                EvalDocument(
                    name=row["belge"],
                    path=data_dir / "belgeler" / row["belge"],
                    template=row["sablon"],
                    upload_at=datetime.fromisoformat(row["yukleme_zamani"]),
                    source=row["kaynak"],
                    labels=dict(labels[row["belge"]]),
                )
            )
    return documents


def load_ground_truth(data_dir: Path = DATA_DIR) -> dict[str, dict]:
    """Her belgede modelin okuması gereken değerler (test_seti üretir). Dosya yoksa boş: alan okuma ölçülmez."""
    path = data_dir / "alanlar.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}
