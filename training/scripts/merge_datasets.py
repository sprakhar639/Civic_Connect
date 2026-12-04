import argparse
import shutil
from pathlib import Path

IMAGE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".bmp", ".webp"
}

SPLITS = ["train", "valid", "test"]

DATASETS = {
    "pothole": {
        "class_id": 0,
        "new_class_id": 0,
    },
    "garbage": {
        "class_id": 0,
        "new_class_id": 1,
    },
}


def find_dataset_root(path):
    path = Path(path).resolve()

    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")

    if not (path / "data.yaml").exists():
        raise FileNotFoundError(
            f"data.yaml not found inside: {path}"
        )

    return path


def process_dataset(name, source, output):
    config = DATASETS[name]

    old_class_id = config["class_id"]
    new_class_id = config["new_class_id"]

    print(f"\nProcessing {name.upper()} dataset...")

    summary = {}

    for split in SPLITS:
        source_images = source / split / "images"
        source_labels = source / split / "labels"

        if not source_images.exists():
            raise FileNotFoundError(
                f"Missing image directory: {source_images}"
            )

        if not source_labels.exists():
            raise FileNotFoundError(
                f"Missing label directory: {source_labels}"
            )

        destination_images = output / split / "images"
        destination_labels = output / split / "labels"

        destination_images.mkdir(
            parents=True, exist_ok=True
        )

        destination_labels.mkdir(
            parents=True, exist_ok=True
        )

        images = [
            file for file in source_images.iterdir()
            if file.is_file()
            and file.suffix.lower() in IMAGE_EXTENSIONS
        ]

        copied = 0

        for image_file in images:
            label_file = source_labels / (
                image_file.stem + ".txt"
            )

            if not label_file.exists():
                raise FileNotFoundError(
                    f"Missing annotation for image:\n"
                    f"{image_file}"
                )

            # Prefix filenames to prevent collisions.
            new_filename = (
                f"{name}_{image_file.name}"
            )

            new_image_path = (
                destination_images / new_filename
            )

            new_label_path = (
                destination_labels /
                f"{Path(new_filename).stem}.txt"
            )

            # Copy image without modifying it.
            shutil.copy2(
                image_file,
                new_image_path
            )

            # Remap YOLO class IDs.
            updated_lines = []

            with open(
                label_file, "r", encoding="utf-8"
            ) as file:
                lines = file.readlines()

            for line_number, line in enumerate(
                lines, start=1
            ):
                line = line.strip()

                if not line:
                    continue

                parts = line.split()

                if len(parts) < 5:
                    raise ValueError(
                        f"Invalid YOLO annotation: "
                        f"{label_file}, line {line_number}"
                    )

                class_id = int(parts[0])

                if class_id != old_class_id:
                    raise ValueError(
                        f"Unexpected class ID {class_id} "
                        f"in {label_file}. "
                        f"Expected {old_class_id}."
                    )

                parts[0] = str(new_class_id)

                updated_lines.append(
                    " ".join(parts)
                )

            with open(
                new_label_path,
                "w",
                encoding="utf-8"
            ) as file:
                if updated_lines:
                    file.write(
                        "\n".join(updated_lines) + "\n"
                    )

            copied += 1

        summary[split] = copied

        print(
            f"  {split}: {copied} images processed"
        )

    return summary


def create_data_yaml(output):
    yaml_content = """train: train/images
val: valid/images
test: test/images

nc: 2

names:
  0: pothole
  1: garbage
"""

    yaml_path = output / "data.yaml"

    with open(
        yaml_path, "w", encoding="utf-8"
    ) as file:
        file.write(yaml_content)

    print(f"\nCreated: {yaml_path}")


def main():
    parser = argparse.ArgumentParser(
        description="Combine pothole and garbage YOLO datasets."
    )

    parser.add_argument(
        "--pothole",
        required=True,
        help="Path to extracted pothole dataset"
    )

    parser.add_argument(
        "--garbage",
        required=True,
        help="Path to extracted garbage dataset"
    )

    parser.add_argument(
        "--output",
        default="datasets/civicconnect",
        help="Output dataset directory"
    )

    args = parser.parse_args()

    pothole_root = find_dataset_root(
        args.pothole
    )

    garbage_root = find_dataset_root(
        args.garbage
    )

    output = Path(args.output).resolve()

    if output.exists() and any(output.iterdir()):
        raise FileExistsError(
            f"Output directory is not empty: {output}\n"
            "Choose another output directory or move "
            "the existing output first."
        )

    output.mkdir(
        parents=True, exist_ok=True
    )

    pothole_summary = process_dataset(
        "pothole",
        pothole_root,
        output
    )

    garbage_summary = process_dataset(
        "garbage",
        garbage_root,
        output
    )

    create_data_yaml(output)

    print("\n========== FINAL SUMMARY ==========")

    for split in SPLITS:
        total = (
            pothole_summary[split]
            + garbage_summary[split]
        )

        print(
            f"{split.upper()}: "
            f"{total} total images "
            f"(Pothole: {pothole_summary[split]}, "
            f"Garbage: {garbage_summary[split]})"
        )

    print("\nDataset successfully combined.")
    print(f"Output: {output}")


if __name__ == "__main__":
    main()