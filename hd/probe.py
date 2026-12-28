"""Generate original geometric PNG for a native-resolution renderer test."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw


def create_probe():
    img = Image.new("RGBA", (400, 280), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((4, 4, 395, 275), radius=20, fill=(10, 28, 48, 180),
                        outline=(255, 255, 255, 255), width=3)
    # One-output-pixel stripes cannot survive composition in a 100x70 buffer.
    for x in range(24, 376):
        d.line((x, 30, x, 119), fill=(240, 240, 240, 255) if x % 2 else (0, 0, 0, 255))
    d.ellipse((35, 145, 145, 255), fill=(255, 70, 30, 128))
    d.ellipse((105, 145, 215, 255), fill=(30, 200, 255, 128))
    d.rectangle((250, 150, 360, 250), fill=(248, 200, 50, 255))
    d.text((267, 187), "HD TEST", fill=(0, 0, 0, 255))
    return img


def render_demo(scale: int):
    source = Image.new("RGB", (640, 480), (36, 54, 72))
    d = ImageDraw.Draw(source)
    for x in range(0, 640, 40):
        d.line((x, 0, x, 479), fill=(80, 95, 110))
    for y in range(0, 480, 40):
        d.line((0, y, 639, y), fill=(80, 95, 110))
    frame = source.resize((640 * scale, 480 * scale), Image.Resampling.NEAREST).convert("RGBA")
    probe = create_probe().resize((100 * scale, 70 * scale), Image.Resampling.NEAREST)
    frame.alpha_composite(probe, (32 * scale, 32 * scale))
    return frame


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", type=Path, default=Path("."))
    args = p.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    create_probe().save(args.out / "neverhood-hd-test.png")
    for scale in (2, 4):
        render_demo(scale).save(args.out / f"synthetic-output-{scale}x.png")
    print("Synthetic probe and comparison outputs generated.")


if __name__ == "__main__":
    main()
