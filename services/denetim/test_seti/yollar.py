from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
TEST_DATA = REPO_ROOT / "test-data" / "ek1"
TEMPLATE_DIR = TEST_DATA / "sablon"
DOCUMENT_DIR = TEST_DATA / "belgeler"
MANIFEST_CSV = TEST_DATA / "belgeler.csv"
LABELS_CSV = TEST_DATA / "etiketler.csv"
GROUND_TRUTH_JSON = TEST_DATA / "alanlar.json"  # modelin her belgeden okuması gereken değerler
CALENDAR_JSON = REPO_ROOT / "data" / "akademik_takvim.json"

# Resmî boş formlar (bölüm staj sayfası ve üniversite form sayfası).
EK1_REV00 = TEMPLATE_DIR / "ek1_rev00.pdf"
EK1_REV01 = TEMPLATE_DIR / "ek1_rev01.pdf"  # ek1_rev00.pdf + ek1_rev01.docx başlık değerleri (sablon.py)
EK1A_REV00 = TEMPLATE_DIR / "ek1a_rev00.pdf"

FONT_DIR = Path("C:/Windows/Fonts")
FONT_REGULAR = FONT_DIR / "arial.ttf"
FONT_BOLD = FONT_DIR / "arialbd.ttf"
FONT_TIMES_BOLD = FONT_DIR / "timesbd.ttf"
FONT_HANDWRITING = FONT_DIR / "segoepr.ttf"
