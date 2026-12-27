"""Extract Neverhood bitmap resources to PNG previews and rebuild review data."""
from __future__ import annotations

import argparse
import csv
import json
import struct
from pathlib import Path

from PIL import Image

from extract_neverhood import iso_files, inventory, read_resource


def rgb332(value: int) -> tuple[int, int, int]:
    return ((value >> 5 & 7) * 255 // 7, (value >> 2 & 7) * 255 // 7, (value & 3) * 255 // 3)


def decode_bitmap(data: bytes) -> tuple[Image.Image, dict]:
    if len(data) < 6:
        raise ValueError("bitmap header too short")
    file_type, width, height = struct.unpack_from("<HHH", data)
    if not 1 <= width <= 4096 or not 1 <= height <= 4096:
        raise ValueError(f"invalid dimensions {width}x{height}")
    pixels = width * height
    if file_type == 0x1A and len(data) >= 1030 + pixels:
        palette = data[6:1030]
        raw = data[1030:1030 + pixels]
        rgb = bytearray(pixels * 3)
        for i, index in enumerate(raw):
            rgb[i * 3:i * 3 + 3] = palette[index * 4:index * 4 + 3]
        return Image.frombytes("RGB", (width, height), bytes(rgb)), {"format": "paletted", "file_type": file_type}
    if len(data) < 6 + pixels:
        raise ValueError("bitmap pixel data too short")
    raw = data[6:6 + pixels]
    rgb = bytearray(pixels * 3)
    for i, value in enumerate(raw):
        rgb[i * 3:i * 3 + 3] = bytes(rgb332(value))
    return Image.frombytes("RGB", (width, height), bytes(rgb)), {"format": "rgb332_or_safety_palette", "file_type": file_type}


def main() -> None:
    parser = argparse.ArgumentParser(description="Neverhood BLB grafiki -> PNG podgl�dy")
    parser.add_argument("image", type=Path, help="�cie�ka do Neverhood.nrg")
    parser.add_argument("output", type=Path, help="folder NeverhoodPL/extracted")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    preview_dir = args.output / "graphics_preview"
    preview_dir.mkdir(exist_ok=True)
    rows = []
    errors = []
    with args.image.open("rb") as source:
        resources = list(inventory(source, iso_files(source)))
        for resource in resources:
            # Type 2 is the documented sprite/graphic type; 4/5 are additional
            # graphic-like resources found in this disc and are decoded when they
            # contain a valid Neverhood bitmap header.
            if resource["type"] not in (2, 4, 5):
                continue
            try:
                image, info = decode_bitmap(read_resource(source, resource))
                filename = resource["id"] + ".png"
                image.save(preview_dir / filename, optimize=True)
                rows.append({"id": resource["id"], "archive": resource["archive"], "hash": resource["hash"],
                             "source_kind": "bitmap", "width": image.width, "height": image.height,
                             "format": info["format"], "preview": "graphics_preview/" + filename})
            except Exception as exc:
                errors.append({"id": resource["id"], "archive": resource["archive"], "error": str(exc)})
    with (args.output / "graphics_extracted.csv").open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["id", "archive", "hash", "source_kind", "width", "height", "format", "preview"], delimiter=";")
        writer.writeheader(); writer.writerows(rows)
    (args.output / "graphics_errors.json").write_text(json.dumps(errors, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Podgl�dy PNG: {len(rows)}, b��dy: {len(errors)}, folder: {preview_dir}")


if __name__ == "__main__":
    main()

