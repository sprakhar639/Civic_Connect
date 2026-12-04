from pathlib import Path
from collections import Counter

ROOT = Path("datasets/civicconnect_detection")

CLASS_NAMES = {
    0: "Pothole",
    1: "Garbage",
}

for split in ["train", "valid", "test"]:

    label_dir = ROOT / split / "labels"

    counts = Counter()
    total_files = 0
    empty_files = 0

    for file in label_dir.glob("*.txt"):

        total_files += 1

        lines = file.read_text(
            encoding="utf-8"
        ).splitlines()

        annotations = [
            line.strip()
            for line in lines
            if line.strip()
        ]

        if not annotations:
            empty_files += 1

        for line in annotations:

            class_id = int(float(line.split()[0]))

            counts[class_id] += 1

    print(f"\n{'=' * 35}")
    print(f"{split.upper()} DISTRIBUTION")
    print(f"{'=' * 35}")

    for class_id, name in CLASS_NAMES.items():
        print(f"{name}: {counts[class_id]}")

    print(f"Total annotations: {sum(counts.values())}")
    print(f"Label files: {total_files}")
    print(f"Empty label files: {empty_files}")