"""Safe self-updater for Neverhood PL.

Only application code and panel assets are replaced. Extracted game resources,
audio, translations, models, and browser-local progress are deliberately kept.
"""
from __future__ import annotations

import hashlib
import base64
import json
import shutil
import sys
import tempfile
import urllib.request
import uuid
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
REQUIRED_PANEL = {"VERSION", "review_server.py", "extracted/review.html", "extracted/review_fix.js"}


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
    separator = "&" if "?" in url else "?"
    fresh_url = f"{url}{separator}_={uuid.uuid4().hex}"
    request = urllib.request.Request(fresh_url, headers={
        "User-Agent": "NeverhoodPL-Updater/1.0",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
    })
    with urllib.request.urlopen(request, timeout=15) as response:
        data = json.loads(response.read(1024 * 1024).decode("utf-8"))
    if not isinstance(data, dict):
        raise ValueError("manifest is not an object")
    return data


def validate_manifest(data: dict) -> dict:
    remote = str(data.get("version", "")).strip()
    checksum = str(data.get("sha256", "")).strip().lower()
    if not remote or not str(data.get("package_url", "")).strip():
        raise ValueError("manifest wymaga version i package_url")
    if len(checksum) != 64 or any(c not in "0123456789abcdef" for c in checksum):
        raise ValueError("manifest nie zawiera poprawnej sumy SHA256")
    return data


def fetch_manifest(url: str) -> dict:
    candidates = []
    errors = []
    # The official repository has two independent delivery paths. Prefer the
    # newest valid manifest, even when the raw CDN serves an older response.
    if url == "https://raw.githubusercontent.com/Dargomir/NeverhoodPL/main/updates/manifest.json":
        api = "https://api.github.com/repos/Dargomir/NeverhoodPL/contents/updates/manifest.json?ref=main"
        try:
            envelope = fetch_json(api)
            if envelope.get("encoding") != "base64":
                raise ValueError("GitHub API nie zwrocilo manifestu base64")
            decoded = json.loads(base64.b64decode("".join(envelope["content"].split()), validate=True))
            candidates.append((validate_manifest(decoded), "API GitHub"))
        except Exception as exc:
            errors.append(f"API: {exc}")
    try:
        candidates.append((validate_manifest(fetch_json(url)), "RAW"))
    except Exception as exc:
        errors.append(f"RAW: {exc}")
    if not candidates:
        raise RuntimeError("; ".join(errors))
    manifest, source = max(candidates, key=lambda item: version(item[0]["version"]))
    print(f"Aktualizator: manifest {manifest['version']} ({source}).")
    return manifest


def download(url: str, destination: Path) -> None:
    request = urllib.request.Request(url, headers={
        "User-Agent": "NeverhoodPL-Updater/1.1",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
        "Accept-Encoding": "identity",
    })
    with urllib.request.urlopen(request, timeout=60) as response, destination.open("wb") as output:
        shutil.copyfileobj(response, output)

def download_verified(manifest: dict, destination: Path) -> None:
    expected = str(manifest.get("sha256", "")).lower().strip()
    if len(expected) != 64 or any(c not in "0123456789abcdef" for c in expected):
        raise ValueError("manifest nie zawiera poprawnej sumy SHA256")
    failures = []
    try:
        download(str(manifest["package_url"]), destination)
        actual = sha256(destination)
        if actual == expected:
            return
        failures.append(f"RAW SHA256={actual}, bajty={destination.stat().st_size}")
    except Exception as exc:
        failures.append(f"RAW: {exc}")
    api_url = str(manifest.get("package_api_url", "")).strip()
    if api_url:
        try:
            data = fetch_json(api_url)
            if data.get("encoding") != "base64":
                raise ValueError("API nie zwrocilo paczki base64")
            destination.write_bytes(base64.b64decode("".join(data["content"].split()), validate=True))
            actual = sha256(destination)
            if actual == expected:
                print("Aktualizator: zweryfikowano paczke z zapasowego API GitHub.")
                return
            failures.append(f"API SHA256={actual}, bajty={destination.stat().st_size}")
        except Exception as exc:
            failures.append(f"API: {exc}")
    raise RuntimeError(f"niezgodna suma SHA256 paczki (oczekiwano {expected}; {'; '.join(failures)})")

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
        installed_names = {clean for _, clean in selected}
        missing = REQUIRED_PANEL - installed_names
        if missing:
            raise RuntimeError("Niekompletna paczka aktualizacji: " + ", ".join(sorted(missing)))
        if len(installed_names) != len(selected):
            raise RuntimeError("Powtarzające się ścieżki w paczce aktualizacji.")
        declared_version=archive.read(next(name for name, clean in selected if clean=="VERSION")).decode("utf-8").strip()
        if declared_version != target_version:
            raise RuntimeError("Wersja paczki nie odpowiada manifestowi.")
        if not selected:
            raise RuntimeError("paczka nie zawiera plików Neverhood PL")
        with tempfile.TemporaryDirectory(prefix="neverhood-update-") as temp:
            staging = Path(temp)
            for name, clean in selected:
                destination = staging / clean
                destination.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(name) as source, destination.open("wb") as output:
                    shutil.copyfileobj(source, output)
            for source in staging.rglob("*"):
                if source.is_file() and source != staging/"VERSION":
                    destination = APP / source.relative_to(staging)
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(source, destination)
                    if sha256(source) != sha256(destination):
                        raise RuntimeError("Niezgodny plik po instalacji: " + str(source.relative_to(staging)))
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
        print(f"Aktualizator: brak skonfigurowanego źródła aktualizacji; pozostaje {local}.")
        return 0
    try:
        manifest = fetch_manifest(manifest_url)
        remote = str(manifest.get("version", "")).strip()
        package_url = str(manifest.get("package_url", "")).strip()
        if not remote or not package_url:
            raise ValueError("manifest wymaga pól version i package_url")
        if version(remote) <= version(local):
            print(f"Aktualizator: {local} jest aktualne.")
            return 0
        with tempfile.TemporaryDirectory(prefix="neverhood-download-") as temp:
            package = Path(temp) / "update.zip"
            print(f"Aktualizator: pobieram Neverhood PL {remote}...")
            download_verified(manifest, package)
            install_package(package, remote)
        print(f"Aktualizator: zainstalowano wersję {remote}.")
        return 0
    except Exception as exc:
        print(f"Aktualizator: nie udało się sprawdzić aktualizacji ({exc}). Uruchamiam obecną wersję.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
