import argparse
import math
import shutil
import sys
from pathlib import Path


SPLITS = ["train", "valid", "test"]

CLASS_NAMES = {
    0: "pothole",
    1: "garbage",
}

# Maximum polygon coordinate overshoot allowed for clipping.
# Example: -0.004 or 1.014 is allowed.
# Anything beyond -0.02 or 1.02 is rejected.
CLIP_TOLERANCE = 0.02

IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".bmp",
    ".webp",
}

INVALID_ZERO_BOX = "INVALID_ZERO_BOX"


def parse_annotation(line, file_path, line_number, issues):
    """
    Supports:

    YOLO detection:
        class_id x_center y_center width height

    YOLO segmentation:
        class_id x1 y1 x2 y2 ... xn yn

    Returns:
        tuple: Converted YOLO detection annotation
        INVALID_ZERO_BOX: Invalid zero-dimension bounding box
        None: Other invalid annotation
    """

    parts = line.strip().split()

    if not parts:
        return None

    # Parse values.
    try:
        values = [float(value) for value in parts]
    except ValueError:
        issues.append(
            f"{file_path}:{line_number} - Non-numeric annotation"
        )
        return None

    # Check NaN and infinity.
    if not all(math.isfinite(value) for value in values):
        issues.append(
            f"{file_path}:{line_number} - Non-finite value"
        )
        return None

    # Validate class ID.
    class_value = values[0]

    if not class_value.is_integer():
        issues.append(
            f"{file_path}:{line_number} - Invalid class ID"
        )
        return None

    class_id = int(class_value)

    if class_id not in CLASS_NAMES:
        issues.append(
            f"{file_path}:{line_number} - Unknown class ID: {class_id}"
        )
        return None

    # -------------------------------------------------
    # CASE 1: Existing YOLO detection bounding box
    # -------------------------------------------------

    if len(values) == 5:

        _, x_center, y_center, width, height = values

        # Cannot reconstruct zero-dimension boxes.
        if width <= 0 or height <= 0:
            return INVALID_ZERO_BOX

        x_min = x_center - width / 2
        y_min = y_center - height / 2
        x_max = x_center + width / 2
        y_max = y_center + height / 2

    # -------------------------------------------------
    # CASE 2: YOLO segmentation polygon
    # -------------------------------------------------

    else:

        coordinates = values[1:]

        # Polygon needs at least three points.
        if len(coordinates) < 6 or len(coordinates) % 2 != 0:
            issues.append(
                f"{file_path}:{line_number} - Invalid polygon coordinate count"
            )
            return None

        # Reject coordinates that are significantly outside the image.
        if any(
            coordinate < -CLIP_TOLERANCE
            or coordinate > 1 + CLIP_TOLERANCE
            for coordinate in coordinates
        ):
            issues.append(
                f"{file_path}:{line_number} - Polygon exceeds clipping tolerance"
            )
            return None

        # Clip small boundary overshoots.
        coordinates = [
            max(0.0, min(1.0, coordinate))
            for coordinate in coordinates
        ]

        xs = coordinates[0::2]
        ys = coordinates[1::2]

        x_min = min(xs)
        x_max = max(xs)

        y_min = min(ys)
        y_max = max(ys)

        if x_max <= x_min or y_max <= y_min:
            issues.append(
                f"{file_path}:{line_number} - Degenerate polygon"
            )
            return None

    # -------------------------------------------------
    # Validate and normalize bounding box
    # -------------------------------------------------

    if (
        x_min < -CLIP_TOLERANCE
        or y_min < -CLIP_TOLERANCE
        or x_max > 1 + CLIP_TOLERANCE
        or y_max > 1 + CLIP_TOLERANCE
    ):
        issues.append(
            f"{file_path}:{line_number} - Bounding box outside image"
        )
        return None

    # Correct small boundary errors.
    x_min = max(0.0, min(1.0, x_min))
    y_min = max(0.0, min(1.0, y_min))
    x_max = max(0.0, min(1.0, x_max))
    y_max = max(0.0, min(1.0, y_max))

    width = x_max - x_min
    height = y_max - y_min

    if width <= 0 or height <= 0:
        return INVALID_ZERO_BOX

    x_center = (x_min + x_max) / 2
    y_center = (y_min + y_max) / 2

    # Return standard YOLO detection format.
    return (
        class_id,
        x_center,
        y_center,
        width,
        height,
    )


def convert_label_file(source, destination, issues):
    """
    Converts one label file.

    Returns:
        True: Image contains a zero-dimension annotation.
        False: No zero-dimension annotation found.
    """

    converted_lines = []
    has_zero_box = False

    try:
        lines = source.read_text(
            encoding="utf-8"
        ).splitlines()

    except Exception as error:
        issues.append(
            f"{source} - Could not read label file: {error}"
        )
        return False

    for line_number, line in enumerate(lines, start=1):

        if not line.strip():
            continue

        result = parse_annotation(
            line,
            source,
            line_number,
            issues,
        )

        # Mark the entire image for exclusion.
        if result == INVALID_ZERO_BOX:
            has_zero_box = True
            continue

        if result is None:
            continue

        class_id, x, y, width, height = result

        converted_lines.append(
            f"{class_id} "
            f"{x:.8f} "
            f"{y:.8f} "
            f"{width:.8f} "
            f"{height:.8f}"
        )

    destination.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    destination.write_text(
        "\n".join(converted_lines)
        + ("\n" if converted_lines else ""),
        encoding="utf-8",
    )

    return has_zero_box


def main():

    parser = argparse.ArgumentParser(
        description=(
            "Convert YOLO segmentation annotations "
            "to YOLO object detection format."
        )
    )

    parser.add_argument(
        "--input",
        default="datasets/civicconnect",
        help="Input merged dataset directory",
    )

    parser.add_argument(
        "--output",
        default="datasets/civicconnect_detection",
        help="Output detection dataset directory",
    )

    args = parser.parse_args()

    input_root = Path(args.input)
    output_root = Path(args.output)

    # -------------------------------------------------
    # Validate directories
    # -------------------------------------------------

    if not input_root.exists():
        print(f"ERROR: Input dataset not found: {input_root}")
        sys.exit(1)

    if output_root.exists():
        print(f"ERROR: Output directory already exists: {output_root}")
        print("Remove or rename it before running again.")
        sys.exit(1)

    temp_root = output_root.with_name(
        output_root.name + "_temp"
    )

    if temp_root.exists():
        print(f"ERROR: Temporary directory already exists: {temp_root}")
        print("Inspect or remove it before running again.")
        sys.exit(1)

    # -------------------------------------------------
    # Counters
    # -------------------------------------------------

    issues = []

    total_images = 0
    copied_images = 0
    skipped_images = 0
    total_labels = 0
    converted_annotations = 0

    print("\nStarting dataset conversion...\n")

    # -------------------------------------------------
    # Process train, valid and test
    # -------------------------------------------------

    for split in SPLITS:

        image_dir = input_root / split / "images"
        label_dir = input_root / split / "labels"

        output_image_dir = temp_root / split / "images"
        output_label_dir = temp_root / split / "labels"

        if not image_dir.exists() or not label_dir.exists():

            issues.append(
                f"{split} - Missing images or labels directory"
            )

            continue

        output_image_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

        output_label_dir.mkdir(
            parents=True,
            exist_ok=True,
        )

        images = sorted(
            file
            for file in image_dir.iterdir()
            if file.is_file()
            and file.suffix.lower() in IMAGE_EXTENSIONS
        )

        print(
            f"Processing {split}: {len(images)} images"
        )

        seen_labels = set()

        image_stems = {
            image.stem for image in images
        }

        # -------------------------------------------------
        # Process each image
        # -------------------------------------------------

        for image_path in images:

            total_images += 1

            label_path = (
                label_dir / f"{image_path.stem}.txt"
            )

            if not label_path.exists():

                issues.append(
                    f"{image_path} - Missing label file"
                )

                continue

            output_label_path = (
                output_label_dir
                / f"{image_path.stem}.txt"
            )

            if output_label_path.name in seen_labels:

                issues.append(
                    f"{image_path} - Duplicate label filename collision"
                )

                continue

            seen_labels.add(
                output_label_path.name
            )

            # Convert annotations.
            has_zero_box = convert_label_file(
                label_path,
                output_label_path,
                issues,
            )

            # Exclude the complete image if any annotation
            # has zero width or height.
            if has_zero_box:

                skipped_images += 1

                output_label_path.unlink(
                    missing_ok=True
                )

                print(
                    f"SKIPPED: {image_path.name} "
                    f"(zero-dimension annotation)"
                )

                continue

            # Copy image.
            shutil.copy2(
                image_path,
                output_image_dir / image_path.name,
            )

            copied_images += 1
            total_labels += 1

            # Count converted annotations.
            if output_label_path.exists():

                converted_annotations += sum(
                    1
                    for line in output_label_path.read_text(
                        encoding="utf-8"
                    ).splitlines()
                    if line.strip()
                )

        # -------------------------------------------------
        # Check orphan labels
        # -------------------------------------------------

        for label_path in label_dir.glob("*.txt"):

            if label_path.stem not in image_stems:

                issues.append(
                    f"{label_path} - Label has no matching image"
                )

    # -------------------------------------------------
    # Stop if any genuine annotation problems remain
    # -------------------------------------------------

    if issues:

        report_path = (
            temp_root / "conversion_issues.txt"
        )

        temp_root.mkdir(
            parents=True,
            exist_ok=True,
        )

        report_path.write_text(
            "\n".join(issues),
            encoding="utf-8",
        )

        print("\nCONVERSION FAILED")

        print(f"Images processed: {total_images}")
        print(f"Images copied: {copied_images}")
        print(f"Images skipped: {skipped_images}")
        print(f"Label files converted: {total_labels}")
        print(f"Issues found: {len(issues)}")

        print(f"\nReview report: {report_path}")

        print("\nNo final dataset was created.")

        sys.exit(1)

    # -------------------------------------------------
    # Create YOLO dataset configuration
    # -------------------------------------------------

    yaml_content = """train: train/images
val: valid/images
test: test/images

nc: 2
names:
  0: pothole
  1: garbage
"""

    (temp_root / "data.yaml").write_text(
        yaml_content,
        encoding="utf-8",
    )

    # -------------------------------------------------
    # Promote temporary dataset to final dataset
    # -------------------------------------------------

    temp_root.rename(output_root)

    # -------------------------------------------------
    # Final report
    # -------------------------------------------------

    print("\n" + "=" * 50)
    print("CONVERSION SUCCESSFUL")
    print("=" * 50)

    print(f"Original images: {total_images}")
    print(f"Images copied: {copied_images}")
    print(f"Images skipped: {skipped_images}")
    print(f"Label files converted: {total_labels}")
    print(f"Detection annotations: {converted_annotations}")

    print(f"\nOutput dataset: {output_root}")
    print(f"Configuration: {output_root / 'data.yaml'}")

    print("\nOriginal dataset was not modified.")


if __name__ == "__main__":
    main()