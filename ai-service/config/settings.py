import os
from pathlib import Path

from dotenv import load_dotenv


# --------------------------------------------------
# Project paths
# --------------------------------------------------

ROOT = Path(__file__).resolve().parents[1]

# Load local .env for development.
# GitHub Actions environment variables take precedence.
load_dotenv(ROOT / ".env")


# --------------------------------------------------
# Backend configuration
# --------------------------------------------------

BACKEND_INTERNAL_URL = os.getenv(
    "BACKEND_INTERNAL_URL", ""
).strip().rstrip("/")

INTERNAL_API_KEY = os.getenv(
    "INTERNAL_API_KEY", ""
).strip()

if not BACKEND_INTERNAL_URL:
    raise RuntimeError(
        "BACKEND_INTERNAL_URL is required. "
        "Configure it in the environment or ai-service/.env."
    )

if not INTERNAL_API_KEY:
    raise RuntimeError(
        "INTERNAL_API_KEY is required. "
        "Configure it in the environment or ai-service/.env."
    )


# --------------------------------------------------
# AI model configuration
# --------------------------------------------------

MODEL_PATH = Path(
    os.getenv("MODEL_PATH", "weights/best.pt")
)

if not MODEL_PATH.is_absolute():
    MODEL_PATH = ROOT / MODEL_PATH


# --------------------------------------------------
# YOLO detection configuration
# --------------------------------------------------

CONFIDENCE_THRESHOLD = float(
    os.getenv("CONFIDENCE_THRESHOLD", "0.45")
)

IOU_THRESHOLD = float(
    os.getenv("IOU_THRESHOLD", "0.5")
)


# --------------------------------------------------
# Video processing configuration
# --------------------------------------------------

FRAME_SAMPLE_FPS = float(
    os.getenv("FRAME_SAMPLE_FPS", "2")
)

MAX_EVIDENCE_PER_VIDEO = int(
    os.getenv("MAX_EVIDENCE_PER_VIDEO", "20")
)

POLL_INTERVAL_SECONDS = int(
    os.getenv("POLL_INTERVAL_SECONDS", "4")
)


# --------------------------------------------------
# Temporary storage
# --------------------------------------------------

TEMP_DIR = ROOT / "tmp"
TEMP_DIR.mkdir(parents=True, exist_ok=True)