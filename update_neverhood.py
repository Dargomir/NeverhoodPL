"""Safe self-updater for Neverhood PL.

Only application code and panel assets are replaced. Extracted game resources,
audio, translations, models, and browser-local progress are deliberately kept.
"""
from __future__ import annotations

import hashlib
import json
import shutil
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

APP = Path(__file__).resolve().parent
VERSION_FILE = APP / "VERSION"
CONFIG_FILE = APP / "neverhood-updater.json"
DEFAULT_VERSION = "0.3.2"

TOP_LEVEL = {"README.md", "CHANGELOG.md", "review_server.py", "scan_audio.py", "scan_audio.bat",
             "extract_graphics.py", "extract_graphics.bat", "rebuild_review_data.py", "start_review.bat",
             "update_neverhood.py", "update_neverhood.bat", "VERSION", "neverhood-updater.json"}
EXTRACTED = {"review.html", "review_fix.js", "review_data.js", "whisper_results.js"}


def version(value: str) -> tuple[int, ...]:
    parts = []
    for part in str(value).strip().lstrip("v").split("."):
        digits = "".join(c for c in part if c.isdigit())
        parts.append(int(digits or 0))
    return tuple((parts + [0, 0, 0])[:3])


def current_version() -> str:
    try:
        return VERSION_FILE.read_text(encoding="utf-8").strip() or DEFAULT_VERSION
    except OSError:
        return DEFAULT_VERSION


def load_config() -> dict:
    try:
        data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def fetch_json(url: str) -> dict:
    request = urllib.request.Request(url, headers={"User-Agent": "NeverhoodPL-Updater/1.0"})
    with urllib.request.urlopen(request, timeout=15) as response:
        data = json.loads(response.read(1024 * 1024).decode("utf-8"))
    if not isinstance(data, dict):
        raise ValueError("manifest is not an object")
    return data


def download(url: str, destination: Path) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": "NeverhoodPL-Updater/1.0"})
    with urllib.request.urlopen(request, timeout=60) as response, destination.open("wb") as output:
        shutil.copyfileobj(response, output)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def install_package(package: Path, target_version: str) -> None:
    with zipfile.ZipFile(package) as archive:
        names = set(archive.namelist())
        selected = []
        for name in names:
            clean = name.replace("\\", "/").lstrip("/")
            if clean in TOP_LEVEL or (clean.startswith("extracted/") and clean.split("/", 1)[1] in EXTRACTED):
                selected.append((name, clean))
        if not selected:
            raise RuntimeError("paczka nie zawiera plik�w Neverhood PL")
        with tempfile.TemporaryDirectory(prefix="neverhood-update-") as temp:
            staging = Path(temp)
            for name, clean in selected:
                destination = staging / clean
                destination.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(name) as source, destination.open("wb") as output:
                    shutil.copyfileobj(source, output)
            for source in staging.rglob("*"):
                if source.is_file():
                    destination = APP / source.relative_to(staging)
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(source, destination)
    VERSION_FILE.write_text(target_version + "\n", encoding="utf-8")


def main() -> int:
    local = current_version()
    config = load_config()
    manifest_url = str(config.get("manifest_url", "")).strip()
    if not manifest_url:
        local_manifest = APP / "updates" / "manifest.json"
        if local_manifest.is_file():
            manifest_url = local_manifest.as_uri()
    if not manifest_url:
        print(f"Aktualizator: brak skonfigurowanego �r�d�a aktualizacji; pozostaje {local}.")
        return 0
    try:
        manifest = fetch_json(manifest_url)
        remote = str(manifest.get("version", "")).strip()
        package_url = str(manifest.get("package_url", "")).strip()
        if not remote or not package_url:
            raise ValueError("manifest wymaga p�l version i package_url")
        if version(remote) <= version(local):
            print(f"Aktualizator: {local} jest aktualne.")
            return 0
        with tempfile.TemporaryDirectory(prefix="neverhood-download-") as temp:
            package = Path(temp) / "update.zip"
            print(f"Aktualizator: pobieram Neverhood PL {remote}...")
            download(package_url, package)
            expected = str(manifest.get("sha256", "")).lower().strip()
            if expected and sha256(package).lower() != expected:
                raise RuntimeError("niezgodna suma SHA256 paczki")
            install_package(package, remote)
        print(f"Aktualizator: zainstalowano wersj� {remote}.")
        return 0
    except Exception as exc:
        print(f"Aktualizator: nie uda�o si� sprawdzi� aktualizacji ({exc}). Uruchamiam obecn� wersj�.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())

