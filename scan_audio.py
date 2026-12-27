"""Local speech candidate scanning. No audio leaves the computer."""
from __future__ import annotations
import argparse, csv, hashlib, json, os, re, shutil, subprocess, tempfile, urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
MODEL = "ggml-base.en-q5_1.bin"
URL = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/" + MODEL
SHA256 = "4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f"

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def get_model(root, explicit=None, download=False):
    candidates = [Path(explicit)] if explicit else [root / "models" / MODEL, Path.home() / "Downloads" / MODEL]
    for path in candidates:
        if path.is_file():
            if digest(path) != SHA256:
                raise RuntimeError(f"Niepoprawna suma SHA256 modelu: {path}")
            return path.resolve()
    if not download:
        raise RuntimeError("Brak modelu. Uruchom scan_audio.bat lub umie�� model w folderze models.")
    path = candidates[0]
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(".bin.part")
    print("Pobieranie oficjalnego modelu Whisper (59,7 MB)...", flush=True)
    with urllib.request.urlopen(URL, timeout=60) as response, partial.open("wb") as target:
        shutil.copyfileobj(response, target)
    if digest(partial) != SHA256:
        raise RuntimeError("Niepoprawna suma SHA256 pobranego modelu.")
    partial.replace(path)
    return path.resolve()

def get_ffmpeg(explicit=None):
    candidates = [explicit, os.getenv("NEVERHOOD_FFMPEG"), shutil.which("ffmpeg"), r"C:\Program Files\Wrota\ffmpeg.exe"]
    for entry in candidates:
        if entry and Path(entry).is_file():
            cmd = subprocess.run([entry, "-hide_banner", "-h", "filter=whisper"], capture_output=True, timeout=20)
            if b"Transcribe audio using whisper.cpp" in cmd.stdout + cmd.stderr:
                return str(Path(entry).resolve())
    raise RuntimeError("Nie znaleziono FFmpeg z filtrem whisper. U�yj --ffmpeg z w�a�ciw� �cie�k�.")

def classify(text, category):
    # Whisper can hallucinate; empty / non-speech cues are not proof that there is no speech.
    cleaned = re.sub(r"\[[^\]]*\]|\([^)]*\)|<\|[^|]*\|>", " ", text)
    cleaned = " ".join(cleaned.split()).strip(" -")
    if not re.search(r"[A-Za-z]", cleaned):
        return {"status": "brak_rozpoznanej_mowy", "whisper_status": "no_text"}
    # Known common ASR hallucinations should remain in the uncertain group.
    if re.fullmatch(r"(?:thank you(?: for watching)?|thanks for watching|subscribe|you)[.!? ]*", cleaned, re.I):
        return {"status": "niejasne", "whisper_status": "uncertain", "whisper_candidate": cleaned}
    return {"english": cleaned, "status": "mowa_mieszana" if category in ("cutscene", "making_of") else "dialog",
            "whisper_status": "recognized", "transcription_origin": "whisper"}

def transcribe(ffmpeg, input_path, model_name, work, duration):
    output = work / "transcript.txt"
    output.unlink(missing_ok=True)
    proc = subprocess.run([ffmpeg, "-nostdin", "-hide_banner", "-v", "error", "-i", str(input_path),
        "-vn", "-af", f"whisper=model={model_name}:language=en:translate=false:queue=30:use_gpu=false:destination=transcript.txt:format=text",
        "-f", "null", "-"], cwd=work, capture_output=True, timeout=max(120, int(duration * 12 + 120)))
    if proc.returncode:
        raise RuntimeError(proc.stderr.decode("utf-8", "replace")[-800:])
    return output.read_text(encoding="utf-8", errors="replace") if output.is_file() else ""

def write_results(root, edits):
    extracted = root / "extracted"
    path = extracted / "whisper_results.js"
    tmp = path.with_suffix(".tmp")
    tmp.write_text("window.NEVERHOOD_WHISPER_EDITS = " + json.dumps(edits, ensure_ascii=True) + ";\n", encoding="utf-8")
    tmp.replace(path)
    path = extracted / "whisper_results.json"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps({"schema":1,"project":"NeverhoodPL","edits":edits}, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)

def scan(root, ffmpeg, model, limit=None):
    root = root.resolve()
    extracted = root / "extracted"
    audio_root = (extracted / "audio_candidates").resolve()
    with (extracted / "audio_review.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter=";"))
    cache = extracted / "whisper_results.json"
    edits = json.loads(cache.read_text(encoding="utf-8")).get("edits", {}) if cache.is_file() else {}
    new = 0
    with tempfile.TemporaryDirectory(prefix="neverhood-whisper-") as directory:
        work = Path(directory)
        local_model = work / MODEL
        # Same-volume hard link if possible; otherwise copy the small model once.
        try:
            os.link(model, local_model)
        except OSError:
            shutil.copyfile(model, local_model)
        for index, row in enumerate(rows, 1):
            ident = row["id"]
            if row.get("english", "").strip() or row.get("status", "") != "do_odsluchania":
                continue
            if ident in edits and edits[ident].get("whisper_status") != "error":
                continue
            if limit is not None and new >= limit:
                break
            path = (extracted / row["file"]).resolve()
            if not path.is_relative_to(audio_root) or path.suffix.lower() != ".wav" or not path.is_file():
                fields = {"status":"niejasne","whisper_status":"error"}
            else:
                try:
                    fields = classify(transcribe(ffmpeg, path, MODEL, work, float(row["duration_seconds"])), row["category"])
                except (RuntimeError, subprocess.TimeoutExpired, ValueError, OSError):
                    fields = {"status":"niejasne","whisper_status":"error"}
            edits[ident] = fields
            new += 1
            write_results(root, edits)
            print(f"[{index}/{len(rows)}] {ident}: {fields['whisper_status']}", flush=True)
    print(f"Przeskanowano w tej sesji: {new}. Otw�rz ponownie panel. Wyniki: {cache}", flush=True)
    return edits

if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Wykrywanie mowy i transkrypcja angielska offline")
    p.add_argument("--root", type=Path, default=BASE)
    p.add_argument("--ffmpeg")
    p.add_argument("--model")
    p.add_argument("--download", action="store_true")
    p.add_argument("--limit", type=int)
    args = p.parse_args()
    try:
        scan(args.root, get_ffmpeg(args.ffmpeg), get_model(args.root, args.model, args.download), args.limit)
    except Exception as exc:
        p.exit(1, f"B��d: {exc}\n")

