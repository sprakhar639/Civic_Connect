from pathlib import Path
from ultralytics import YOLO
from config.settings import ROOT

DATA = ROOT / "training" / "data.yaml"
BASE_MODEL = "yolo11n.pt"  # Start with a small pretrained model; adjust after baseline evaluation.

def main():
    if not DATA.exists():
        raise FileNotFoundError(DATA)
    model = YOLO(BASE_MODEL)
    model.train(
        data=str(DATA),
        epochs=100,
        imgsz=640,
        batch=16,
        patience=20,
        project=str(ROOT / "runs"),
        name="civicconnect-pothole-garbage",
        pretrained=True,
    )

if __name__ == "__main__":
    main()
