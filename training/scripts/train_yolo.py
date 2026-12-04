import torch
from pathlib import Path
from ultralytics import YOLO


def main():

    DATASET = "datasets/civicconnect_detection/data.yaml"

    # Lightweight YOLO11 model.
    MODEL = "yolo11n.pt"

    DEVICE = 0 if torch.cuda.is_available() else "cpu"

    print("=" * 50)
    print("CIVICCONNECT - YOLO11 TRAINING")
    print("=" * 50)

    print(f"Device: {DEVICE}")
    print(f"CUDA available: {torch.cuda.is_available()}")
    print(f"Dataset: {DATASET}")

    if torch.cuda.is_available():
        print(f"GPU: {torch.cuda.get_device_name(0)}")

    if not Path(DATASET).exists():
        raise FileNotFoundError(f"Dataset not found: {DATASET}")

    model = YOLO(MODEL)

    results = model.train(
        data=DATASET,
epochs=10,
imgsz=416,
batch=8,
device="cpu",
workers=2,
patience=5,
        optimizer="auto",
        project="runs/civicconnect",
        name="yolo11n_fast",
        exist_ok=True,
        plots=True,
        save=True,
        cache=False,
        seed=42,
    )

    best_model = Path("runs/civicconnect/yolo11n/weights/best.pt")

    print("\n" + "=" * 50)
    print("TRAINING COMPLETED")
    print("=" * 50)

    print(f"Best model: {best_model}")

    if best_model.exists():
        print("Best model file successfully created.")
    else:
        print("WARNING: Best model file was not found.")

    print("\nTraining results:")
    print(results)


if __name__ == "__main__":
    main()