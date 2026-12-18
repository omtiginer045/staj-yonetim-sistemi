"""Ortam değişkenleri.

Sunucu `uvicorn --env-file .env` ile, komut satırı araçları `load_env_file` ile `.env`
dosyasını okur. Ortamda zaten tanımlı bir değer dosyadakinin önüne geçer.
"""

import os
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[1]  # services/denetim
DEFAULT_ENV_FILE = SERVICE_ROOT / ".env"


def load_env_file(path: Path = DEFAULT_ENV_FILE) -> None:
    if not Path(path).is_file():
        return
    for raw in Path(path).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        os.environ.setdefault(key.strip(), value)


def setting(name: str, default: str | None = None) -> str | None:
    """Ortam değişkeni; tanımsız ya da boşsa `default`."""
    return os.environ.get(name) or default
