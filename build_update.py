"""Build a release without flattening the panel paths in the ZIP."""
from pathlib import Path
import hashlib
import zipfile

ROOT = Path(__file__).resolve().parent
FILES = (
    "VERSION",
    "CHANGELOG.md",
    "review_server.py",
    "update_neverhood.py",
    "scan_audio.py",
    "scan_audio.bat",
    "extracted/review.html",
    "extracted/review_fix.js",
)


def build():
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    package = ROOT / f"NeverhoodPL-{version}-update.zip"
    with zipfile.ZipFile(package, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in FILES:
            archive.write(ROOT / path, arcname=path)
    with zipfile.ZipFile(package) as archive:
        assert set(archive.namelist()) == set(FILES)
        assert archive.testzip() is None
        for path in FILES:
            assert archive.read(path) == (ROOT / path).read_bytes(), path
    print(package.name)
    print(hashlib.sha256(package.read_bytes()).hexdigest())
    return package


if __name__ == "__main__":
    build()
