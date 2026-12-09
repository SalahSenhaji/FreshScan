
from pathlib import Path
from PIL import Image
import pandas as pd
import hashlib

DATASET = Path("dataset")
CLASSES = ["fresh", "overripe", "spoiled"]

records = []
seen = set()

for label in CLASSES:
    folder = DATASET / label
    count = 0

    for path in sorted(folder.iterdir()):
        if path.suffix.lower() not in [
            ".jpg", ".jpeg", ".png", ".webp"
        ]:
            continue

        try:
            with Image.open(path) as img:
                img.verify()

            file_hash = hashlib.sha256(
                path.read_bytes()
            ).hexdigest()

            if file_hash in seen:
                print(f"Duplicate skipped: {path.name}")
                continue

            seen.add(file_hash)

            records.append({
                "path": path.as_posix(),
                "label": label
            })

            count += 1

        except Exception as error:
            print(f"Invalid image: {path.name}: {error}")

    print(f"{label}: {count} valid images")

df = pd.DataFrame(records)
df.to_csv("dataset_index.csv", index=False)

print("\nDataset preparation completed!")
print(f"Total valid images: {len(df)}")
print("Saved: dataset_index.csv")
