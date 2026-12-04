from pathlib import Path
import math

ROOT = Path("datasets/civicconnect")

for split in ["train", "valid", "test"]:
    label_dir = ROOT / split / "labels"

    print(f"\n{'=' * 60}")
    print(f"SPLIT: {split}")
    print(f"{'=' * 60}")

    zero_dimensions = 0
    out_of_range = 0
    other_invalid = 0

    for file in label_dir.glob("*.txt"):
        for line_no, line in enumerate(
            file.read_text(encoding="utf-8").splitlines(), 1
        ):
            if not line.strip():
                continue

            try:
                values = [float(x) for x in line.split()]
            except ValueError:
                other_invalid += 1
                continue

            if not all(math.isfinite(x) for x in values):
                other_invalid += 1
                continue

            if len(values) == 5:
                _, x, y, w, h = values

                if w <= 0 or h <= 0:
                    zero_dimensions += 1
                    print(
                        f"ZERO DIMENSION: {file.name}:{line_no} "
                        f"| width={w}, height={h}"
                    )

            elif len(values) >= 7 and len(values[1:]) % 2 == 0:
                coords = values[1:]

                invalid = [v for v in coords if v < 0 or v > 1]

                if invalid:
                    out_of_range += 1
                    print(
                        f"OUT OF RANGE: {file.name}:{line_no} "
                        f"| min={min(coords):.6f}, "
                        f"max={max(coords):.6f}"
                    )
            else:
                other_invalid += 1
                print(f"MALFORMED: {file.name}:{line_no}")

    print("\nSUMMARY")
    print("Zero-dimension boxes:", zero_dimensions)
    print("Out-of-range polygons:", out_of_range)
    print("Other invalid annotations:", other_invalid)