"""Rebuild optimized owner photographs from the original, unchanged JPEGs."""
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
MANIFEST = ROOT / "app/web/src/knowledge/photos.json"
ORIGINALS = ROOT / "assets/personal/originals"
PUBLIC = ROOT / "app/web/public"

def main():
    records = json.loads(MANIFEST.read_text(encoding="utf8"))
    for entry in records:
        if not entry["approved"]:
            continue
        original = ORIGINALS / entry["original"]
        if hashlib.sha256(original.read_bytes()).hexdigest() != entry["sha256"]:
            raise ValueError(f"Original changed: {original.name}")
        with Image.open(original) as opened:
            image = ImageOps.exif_transpose(opened).convert("RGB")
        for key, limit, quality in (("full", 1600, 86), ("thumb", 640, 79)):
            destination = PUBLIC / entry[key]
            destination.parent.mkdir(parents=True, exist_ok=True)
            result = image.copy()
            result.thumbnail((limit, limit), Image.Resampling.LANCZOS)
            result.save(destination, "WEBP", quality=quality, method=6)
    print(f"Processed {len(records)} photo records")

if __name__ == "__main__":
    main()
