import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

BACKEND_INTERNAL_URL = os.getenv("BACKEND_INTERNAL_URL", "http://localhost:5000/api/internal").rstrip("/")
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "")
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = Path(os.getenv("MODEL_PATH", "models/best.pt"))

if not MODEL_PATH.is_absolute():
    MODEL_PATH = BASE_DIR / MODEL_PATH

MODEL_PATH = MODEL_PATH.resolve()

CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.45"))
IOU_THRESHOLD = float(os.getenv("IOU_THRESHOLD", "0.5"))
FRAME_SAMPLE_FPS = float(os.getenv("FRAME_SAMPLE_FPS", "2"))
MAX_EVIDENCE_PER_VIDEO = int(os.getenv("MAX_EVIDENCE_PER_VIDEO", "20"))
POLL_INTERVAL_SECONDS = int(os.getenv("POLL_INTERVAL_SECONDS", "4"))
TEMP_DIR = ROOT / "tmp"
TEMP_DIR.mkdir(parents=True, exist_ok=True)

if not INTERNAL_API_KEY:
    raise RuntimeError("INTERNAL_API_KEY is required.")
