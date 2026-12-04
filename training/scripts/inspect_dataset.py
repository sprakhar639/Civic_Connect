import argparse
import random
from pathlib import Path

import cv2


CLASS_NAMES = {
    0: "Pothole",
    1: "Garbage",
}

CLASS_COLORS = {
    0: (0, 255, 0),
    1: (0, 165, 255),
}

SPLITS = ["train", "valid", "test"]


def draw_annotations(image, label_path):
    height, width = image.shape[:2]

    if not label_path.exists():
        return image, 0

    annotations = 0

    lines = label_path.read_text(
        encoding="utf-8"
    ).splitlines()

    for line in lines:
        if not line.strip():
            continue

        values = line.split()

        if len(values) != 5:
            continue

        class_id = int(float(values[0]))

        if class_id not in CLASS_NAMES:
            continue

        x_center, y_center, box_width, box_height = map(
            float, values[1:]
        )

        x1 = int((x_center - box_width / 2) * width)
        y1 = int((y_center - box_height / 2) * height)

        x2 = int((x_center + box_width / 2) * width)
        y2 = int((y_center + box_height / 2) * height)

        color = CLASS_COLORS[class_id]

        cv2.rectangle(
            image,
            (x1, y1),
            (x2, y2),
            color,
            2,
        )

        label = CLASS_NAMES[class_id]

        cv2.putText(
            image,
            label,
            (x1, max(y1 - 8, 20)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            color,
            2,
        )

        annotations += 1

    return image, annotations


def inspect_split(dataset_root, output_root, split, samples):
    image_dir = dataset_root / split / "images"
    label_dir = dataset_root / split / "labels"

    if not image_dir.exists() or not label_dir.exists():
        print(f"Skipping {split}: directories not found")
        return

    images = sorted([
        file for file in image_dir.iterdir()
        if file.suffix.lower() in {
            ".jpg", ".jpeg", ".png", ".bmp", ".webp"
        }
    ])

    random.seed(42)

    selected = random.sample(
        images,
        min(samples, len(images)),
    )

    output_dir = output_root / split
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"\nInspecting {split}: {len(selected)} images")

    for index, image_path in enumerate(selected, start=1):

        image = cv2.imread(str(image_path))

        if image is None:
            print(f"Could not read: {image_path}")
            continue

        label_path = label_dir / f"{image_path.stem}.txt"

        image, count = draw_annotations(
            image,
            label_path,
        )

        output_path = output_dir / (
            f"{index:02d}_{image_path.name}"
        )

        cv2.imwrite(
            str(output_path),
            image,
        )

        print(
            f"{index}. {image_path.name} "
            f"| Annotations: {count}"
        )

    print(f"Saved previews: {output_dir}")


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--dataset",
        default="datasets/civicconnect_detection",
    )

    parser.add_argument(
        "--samples",
        type=int,
        default=15,
    )

    args = parser.parse_args()

    dataset_root = Path(args.dataset)

    if not dataset_root.exists():
        print("Dataset directory not found.")
        return

    output_root = Path("runs/dataset_preview")

    print("\nCIVICCONNECT DATASET VISUAL INSPECTION")

    for split in SPLITS:
        inspect_split(
            dataset_root,
            output_root,
            split,
            args.samples,
        )

    print("\nInspection generation complete.")


if __name__ == "__main__":
    main()