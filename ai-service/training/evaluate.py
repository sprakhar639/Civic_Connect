from ultralytics import YOLO
from config.settings import MODEL_PATH, ROOT

def main():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Trained weights not found: {MODEL_PATH}")
    model = YOLO(str(MODEL_PATH))
    metrics = model.val(data=str(ROOT / "training" / "data.yaml"), imgsz=640)
    print(metrics)

if __name__ == "__main__":
    main()
