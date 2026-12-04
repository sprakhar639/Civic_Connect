
from pathlib import Path
from collections import Counter
import argparse

IMAGE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".bmp", ".webp"
}

EXPECTED_CLASSES = {
    0: "pothole",
    1: "garbage"
}

SPLITS = ["train", "valid", "test"]


def verify_split(dataset_path, split):
    print(f"\n{'=' * 55}")
    print(f"VERIFYING: {split.upper()}")
    print("=" * 55)

    image_dir = dataset_path / split / "images"
    label_dir = dataset_path / split / "labels"

    if not image_dir.exists() or not label_dir.exists():
        print("ERROR: Images or labels directory missing.")
        return False

    images = [
        file for file in image_dir.iterdir()
        if file.is_file()
        and file.suffix.lower() in IMAGE_EXTENSIONS
    ]

    labels = list(label_dir.glob("*.txt"))

    image_stems = {image.stem for image in images}
    label_stems = {label.stem for label in labels}

    missing_labels = image_stems - label_stems
    orphan_labels = label_stems - image_stems

    print(f"Images: {len(images)}")
    print(f"Labels: {len(labels)}")

    print(f"Images without labels: {len(missing_labels)}")
    print(f"Labels without images: {len(orphan_labels)}")

    if missing_labels:
        print("\nMissing label examples:")
        for name in list(missing_labels)[:10]:
            print(f"  {name}")

    if orphan_labels:
        print("\nOrphan label examples:")
        for name in list(orphan_labels)[:10]:
            print(f"  {name}")

    class_counts = Counter()
    invalid_files = []
    empty_files = []
    invalid_boxes = []

    for label_file in labels:
        try:
            lines = label_file.read_text(
                encoding="utf-8"
            ).splitlines()
        except Exception as error:
            invalid_files.append(
                (label_file.name, str(error))
            )
            continue

        if not lines or not any(line.strip() for line in lines):
            empty_files.append(label_file.name)
            continue

        for line_number, line in enumerate(lines, start=1):
            if not line.strip():
                continue

            parts = line.split()

            if len(parts) != 5:
                invalid_files.append(
                    (label_file.name, f"Line {line_number}: expected 5 values")
                )
                continue

            try:
                class_id = int(parts[0])
                x, y, width, height = map(float, parts[1:])
            except ValueError:
                invalid_files.append(
                    (label_file.name, f"Line {line_number}: non-numeric values")
                )
                continue

            if class_id not in EXPECTED_CLASSES:
                invalid_files.append(
                    (label_file.name, f"Unexpected class ID: {class_id}")
                )
                continue

            if not all(
                0 <= value <= 1
                for value in (x, y, width, height)
            ):
                invalid_boxes.append(
                    (label_file.name, line_number, "Coordinates outside [0, 1]")
                )
                continue

            if width <= 0 or height <= 0:
                invalid_boxes.append(
                    (label_file.name, line_number, "Non-positive box dimensions")
                )
                continue

            if x - width / 2 < 0 or x + width / 2 > 1:
                invalid_boxes.append(
                    (label_file.name, line_number, "Bounding box exceeds image width")
                )
                continue

            if y - height / 2 < 0 or y + height / 2 > 1:
                invalid_boxes.append(
                    (label_file.name, line_number, "Bounding box exceeds image height")
                )
                continue

            class_counts[class_id] += 1

    print("\nObject annotation counts:")

    for class_id, class_name in EXPECTED_CLASSES.items():
        print(
            f"  {class_name}: {class_counts[class_id]}"
        )

    print(f"\nEmpty annotation files: {len(empty_files)}")
    print(f"Malformed annotations: {len(invalid_files)}")
    print(f"Invalid bounding boxes: {len(invalid_boxes)}")

    if invalid_files:
        print("\nMalformed annotation examples:")
        for name, reason in invalid_files[:10]:
            print(f"  {name}: {reason}")

    if invalid_boxes:
        print("\nInvalid bounding-box examples:")
        for name, line, reason in invalid_boxes[:10]:
            print(f"  {name}, line {line}: {reason}")

    success = (
        not missing_labels
        and not orphan_labels
        and not invalid_files
        and not invalid_boxes
    )

    print(
        "\nRESULT:",
        "PASSED" if success else "FAILED"
    )

    return success


def verify_dataset(dataset_path):
    dataset_path = Path(dataset_path).resolve()

    if not dataset_path.exists():
        raise FileNotFoundError(
            f"Dataset not found: {dataset_path}"
        )

    print("CIVICCONNECT DATASET VERIFICATION")
    print(f"Dataset: {dataset_path}")

    results = {}

    for split in SPLITS:
        results[split] = verify_split(
            dataset_path,
            split
        )

    print("\n" + "=" * 55)
    print("FINAL VERIFICATION SUMMARY")
    print("=" * 55)

    for split, success in results.items():
        print(
            f"{split.upper()}: "
            f"{'PASSED' if success else 'FAILED'}"
        )

    if all(results.values()):
        print("\nALL SPLITS PASSED.")
    else:
        print("\nDATASET HAS ISSUES. DO NOT START TRAINING.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--dataset",
        default="datasets/civicconnect",
        help="Path to combined YOLO dataset"
    )

    args = parser.parse_args()

    verify_dataset(args.dataset)
