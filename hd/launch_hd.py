"""Launch the experimental Windows build using the user's own local disc."""
import argparse
import json
import shutil
import struct
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
REQUIRED = {"a.blb", "c.blb", "hd.blb", "i.blb", "m.blb", "s.blb", "t.blb"}


def valid_header(path, size):
    if not path.is_file() or path.stat().st_size != size:
        return False
    with path.open("rb") as f:
        header = f.read(16)
    if len(header) != 16:
        return False
    magic, version, _, length, _ = struct.unpack("<IHHII", header)
    return (magic, version, length) == (0x02004940, 7, size)


def prepare(project, output):
    image = project / "org/Neverhood.nrg"
    index = project / "extracted/disc_index.json"
    entries = json.loads(index.read_text(encoding="utf-8-sig"))
    files = {Path(name).name.lower(): (start, size) for name, (start, size) in entries.items()
             if Path(name).name.lower() in REQUIRED}
    if set(files) != REQUIRED:
        raise ValueError(f"Disc index missing archives: {REQUIRED - set(files)}")
    output.mkdir(parents=True, exist_ok=True)
    with image.open("rb") as source:
        for name, (start, size) in sorted(files.items()):
            if not isinstance(start, int) or not isinstance(size, int) or start < 0 or size < 16 or start + size > image.stat().st_size:
                raise ValueError(f"Invalid index range: {name}")
            source.seek(start)
            magic, version, _, actual, _ = struct.unpack("<IHHII", source.read(16))
            if (magic, version, actual) != (0x02004940, 7, size):
                raise ValueError(f"Disc/archive mismatch: {name}")
            target = output / name
            if valid_header(target, size):
                continue
            if target.exists():
                raise ValueError(f"Existing invalid archive: {target}. Choose a new test directory.")
            temporary = target.with_suffix(".partial")
            source.seek(start)
            remaining = size
            print(f"Przygotowuj� {name} ({size:,} bajt�w)", flush=True)
            with temporary.open("wb") as out:
                while remaining:
                    block = source.read(min(remaining, 1024*1024))
                    if not block:
                        raise IOError("Unexpected end of image")
                    out.write(block)
                    remaining -= len(block)
            if not valid_header(temporary, size):
                raise ValueError(f"Invalid copied archive: {temporary}")
            temporary.rename(target)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--project", type=Path, default=Path(r"F:\NeverhoodPL"))
    p.add_argument("--scale", type=int, choices=[1, 2, 4], default=4)
    p.add_argument("--filter", choices=["nearest", "linear", "enhanced"], default="enhanced",
                   help="Display-only filter; no replacement assets")
    p.add_argument("--probe", action="store_true", help="Enable the synthetic diagnostic overlay")
    p.add_argument("--prepare-only", action="store_true")
    args = p.parse_args()
    exe = HERE / "scummvm.exe"
    if not args.prepare_only and not exe.is_file():
        raise FileNotFoundError("Brak skompilowanego scummvm.exe w katalogu testu")
    data = HERE / "game-data"
    prepare(args.project, data)
    if args.prepare_only:
        return
    if args.probe:
        shutil.copyfile(HERE / "neverhood-hd-test.png", data / "neverhood-hd-test.png")
    saves = HERE / "test-saves"
    saves.mkdir(exist_ok=True)
    config = HERE / "neverhood-hd-test.ini"
    filter_mode = {"nearest": 0, "linear": 1, "enhanced": 2}[args.filter]
    config.write_text(f"[scummvm]\nneverhood_hd_scale={args.scale}\n"
                      f"neverhood_hd_filter={filter_mode}\nneverhood_hd_probe={'true' if args.probe else 'false'}\n"
                      "gui_theme=scummmodern\nfullscreen=false\n", encoding="utf-8")
    result = subprocess.run([str(exe), f"--config={config}", f"--path={data}",
                             f"--extrapath={HERE}", f"--savepath={saves}", "neverhood:neverhood"], cwd=HERE)
    if result.returncode:
        raise SystemExit(result.returncode)


if __name__ == "__main__":
    main()

