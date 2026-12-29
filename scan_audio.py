"""Local speech candidate scanning. No audio leaves the computer."""
from __future__ import annotations
import argparse, csv, hashlib, json, os, re, shutil, subprocess, sys, tempfile, urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
MODEL = "ggml-base.en-q5_1.bin"
URL = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/" + MODEL
SHA256 = "4baf70dd0d7c4247ba2b81fafd9c01005ac77c2f9ef064e00dcf195d0e2fdd2f"
LARGE_MODEL = "ggml-large-v3-q5_0.bin"
LARGE_URL = "https://huggingface.co/ggerganov/whisper.cpp/resolve/87cd18b47b941d2f65d09981dad23bb7d0481c77/" + LARGE_MODEL
LARGE_SHA256 = "d75795ecff3f83b5faa89d1900604ad8c780abd5739fae406de19f23ecd98ad1"
VAD_VERSION = "6.2.0"

def get_vad(root, install=False):
    target = root / "tools" / "SileroVAD"
    model = target / "silero_vad" / "data" / "silero_vad.onnx"
    if str(target) not in sys.path:
        sys.path.insert(0, str(target))
    if not model.is_file() or not (target / "onnxruntime").is_dir():
        if not install:
            raise RuntimeError("Brak Silero VAD. Uruchom scan_audio.bat lub dodaj --download.")
        target.mkdir(parents=True, exist_ok=True)
        print(f"Instalowanie Silero VAD i ONNX Runtime w {target} ...", flush=True)
        for extra in (["numpy", "onnxruntime"], ["--no-deps", f"silero-vad=={VAD_VERSION}"]):
            subprocess.run([sys.executable, "-m", "pip", "install", "--upgrade", "--target", str(target), *extra], check=True, timeout=900)
    if not model.is_file():
        raise RuntimeError(f"Nie znaleziono modelu Silero VAD: {model}")
    return SileroVad(model)

class SileroVad:
    """CPU-only ONNX inference, 32-ms frames at 16 kHz, fresh state per file."""
    def __init__(self, path):
        import numpy as np
        import onnxruntime as ort
        self.np = np
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        self.session = ort.InferenceSession(str(path), sess_options=options, providers=["CPUExecutionProvider"])

    def probabilities(self, samples):
        np = self.np
        state = np.zeros((2, 1, 128), dtype=np.float32)
        context = np.zeros((1, 64), dtype=np.float32)
        for offset in range(0, len(samples), 512):
            frame = np.zeros((1, 512), dtype=np.float32)
            chunk = samples[offset:offset+512]
            frame[0, :len(chunk)] = chunk
            data = np.concatenate((context, frame), axis=1)
            prediction, state = self.session.run(None, {"input":data, "state":state, "sr":np.array(16000,dtype=np.int64)})
            context = frame[:, -64:]
            yield float(prediction.item())

    def detect(self, ffmpeg, path, duration):
        proc = subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, timeout=max(120,int(duration*3+60)))
        if proc.returncode or not proc.stdout:
            raise RuntimeError("FFmpeg nie zdekodował audio: " + proc.stderr.decode("utf-8","replace")[-500:])
        samples = self.np.frombuffer(proc.stdout, dtype="<f4")
        return vad_fields(list(self.probabilities(samples)), len(samples)/16000)

def vad_fields(probabilities, duration):
    # These are heuristic triage categories, not proof of speech or absence.
    peak = max(probabilities, default=0.0)
    consecutive = longest = 0
    for score in probabilities:
        consecutive = consecutive+1 if score >= 0.5 else 0
        longest = max(longest, consecutive)
    status = "speech" if peak >= 0.75 or longest >= 2 else "uncertain" if peak >= 0.20 or duration < 0.6 else "no_speech"
    return {"vad_status":status, "vad_peak":f"{peak:.3f}", "vad_speech_seconds":f"{sum(p >= 0.5 for p in probabilities)*0.032:.3f}", "vad_model":f"Silero VAD {VAD_VERSION}"}

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def get_model(root, explicit=None, download=False, large=False):
    filename, url, expected = (LARGE_MODEL, LARGE_URL, LARGE_SHA256) if large else (MODEL, URL, SHA256)
    candidates = [Path(explicit)] if explicit else [root / "models" / filename, Path.home() / "Downloads" / filename]
    for path in candidates:
        if path.is_file():
            if digest(path) != expected:
                raise RuntimeError(f"Niepoprawna suma SHA256 modelu: {path}")
            return path.resolve()
    if not download:
        raise RuntimeError("Brak modelu. Uruchom scan_audio.bat lub umieść model w folderze models.")
    path = candidates[0]
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(".bin.part")
    print(f"Pobieranie modelu Whisper {'Large V3 Q5 (ok. 1,08 GB)' if large else 'Base English (59,7 MB)'} do {path} ...", flush=True)
    with urllib.request.urlopen(url, timeout=120) as response, partial.open("wb") as target:
        total=int(response.headers.get('Content-Length') or 0); received=0; last=0
        while chunk:=response.read(1024*1024):
            target.write(chunk);received+=len(chunk)
            if received-last>=10*1024*1024 or received==total:
                print(f"  {received/1e6:.0f} MB"+(f" / {total/1e6:.0f} MB ({received*100/total:.0f}%)" if total else ""),flush=True);last=received
    if digest(partial) != expected:
        raise RuntimeError("Niepoprawna suma SHA256 pobranego modelu.")
    partial.replace(path)
    return path.resolve()

def get_ffmpeg(explicit=None, root=BASE, require_whisper=True):
    tool = root / "tools"
    candidates = [explicit, os.getenv("NEVERHOOD_FFMPEG"), shutil.which("ffmpeg"), r"C:\Program Files\Wrota\ffmpeg.exe", tool/"ffmpeg"/"bin"/"ffmpeg.exe", *sorted((tool/"video-ffmpeg"/"imageio_ffmpeg"/"binaries").glob("ffmpeg*"))]
    for entry in candidates:
        if entry and Path(entry).is_file():
            if not require_whisper:
                return str(Path(entry).resolve())
            cmd = subprocess.run([entry, "-hide_banner", "-h", "filter=whisper"], capture_output=True, timeout=20)
            if b"Transcribe audio using whisper.cpp" in cmd.stdout + cmd.stderr:
                return str(Path(entry).resolve())
    raise RuntimeError("Nie znaleziono FFmpeg z filtrem whisper. Użyj --ffmpeg z właściwą ścieżką.")

def classify(text, category):
    # Whisper can hallucinate; empty / non-speech cues are not proof that there is no speech.
    cleaned = re.sub(r"\[[^\]]*\]|\([^)]*\)|<\|[^|]*\|>", " ", text)
    cleaned = " ".join(cleaned.split()).strip(" -♪♫")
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
        "-f", "null", "-"], cwd=work, capture_output=True, timeout=max(600, int(duration * 45 + 300)) if model_name==LARGE_MODEL else max(120, int(duration * 12 + 120)))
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

def scan_large(root, ffmpeg, model, limit=None, all_audio=False):
    """Independent second-pass proposals; retain old transcripts and manual edits."""
    root=root.resolve(); extracted=root/'extracted';audio_root=(extracted/'audio_candidates').resolve()
    cache=extracted/'whisper_results.json'
    if not cache.is_file() and not all_audio:
        raise RuntimeError('Najpierw uruchom skan Silero/Whisper Base lub wybierz --all-audio.')
    edits=json.loads(cache.read_text(encoding='utf-8')).get('edits',{}) if cache.is_file() else {}
    if cache.is_file():
        backup=extracted/'whisper_results.before-large-v3.json'
        if not backup.exists(): shutil.copy2(cache,backup)
    with (extracted/'audio_review.csv').open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f,delimiter=';'))
    jobs=[]
    for row in rows:
        previous=edits.get(row['id'],{})
        if row.get('english','').strip() or row.get('status')!='do_odsluchania': continue
        if previous.get('whisper_large_status') in ('recognized','no_text','uncertain','too_short'): continue
        if not all_audio and (previous.get('whisper_status')=='recognized' or previous.get('vad_status') not in ('speech','uncertain')): continue
        jobs.append(row)
    print(f'Whisper Large V3 Q5: {len(jobs)} plików do analizy na CPU.',flush=True)
    new=0
    with tempfile.TemporaryDirectory(prefix='large-v3-',dir=model.parent) as directory:
        work=Path(directory);local_model=work/LARGE_MODEL
        try: os.link(model,local_model)
        except OSError: shutil.copyfile(model,local_model)
        for row in jobs:
            if limit is not None and new>=limit: break
            ident=row['id'];previous=edits.get(ident,{});fields={**previous,'whisper_large_model':'Large V3 Q5'}
            path=(extracted/row['file']).resolve()
            try:
                duration=float(row['duration_seconds'])
                if not path.is_relative_to(audio_root) or path.suffix.lower()!='.wav' or not path.is_file(): raise RuntimeError('Brak prawidłowej ścieżki audio')
                if duration<0.04:
                    result={'whisper_status':'too_short'}
                else:
                    print(f'[{new+1}/{min(len(jobs),limit) if limit is not None else len(jobs)}] {ident} — transkrypcja ({duration:.1f} s)...',flush=True)
                    result=classify(transcribe(ffmpeg,path,LARGE_MODEL,work,duration),row['category'])
                fields['whisper_large_status']=result['whisper_status']
                fields['whisper_large_candidate']=result.get('english',result.get('whisper_candidate',''))
                if result['whisper_status']=='recognized' and not previous.get('english'):
                    fields.update(english=result['english'],whisper_status='recognized',status=result['status'],transcription_origin='whisper-large-v3')
            except Exception as exc:
                fields['whisper_large_status']='error';print(f'  {ident}: {exc}',flush=True)
            edits[ident]=fields;new+=1;write_results(root,edits)
            print(f'  {ident}: {fields["whisper_large_status"]}',flush=True)
    print(f'Przeskanowano Large V3 w tej sesji: {new}. Otwórz ponownie panel.',flush=True)
    return edits

def scan(root, ffmpeg, model, limit=None, vad=None, vad_only=False):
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
        if not vad_only:
            try:
                os.link(model, local_model)
            except OSError:
                shutil.copyfile(model, local_model)
        for index, row in enumerate(rows, 1):
            ident = row["id"]
            if row.get("english", "").strip() or row.get("status", "") != "do_odsluchania":
                continue
            previous = edits.get(ident, {})
            if vad:
                if previous.get("vad_model") == f"Silero VAD {VAD_VERSION}" and previous.get("vad_status") != "error" and (vad_only or previous.get("vad_scan_mode") == "vad_whisper" and previous.get("whisper_status") != "error"):
                    continue
            elif ident in edits and previous.get("whisper_status") != "error":
                continue
            if limit is not None and new >= limit:
                break
            path = (extracted / row["file"]).resolve()
            if not path.is_relative_to(audio_root) or path.suffix.lower() != ".wav" or not path.is_file():
                fields = {"status":"niejasne","whisper_status":"error"}
                if vad: fields.update(vad_status="error",vad_model=f"Silero VAD {VAD_VERSION}")
            else:
                try:
                    duration=float(row["duration_seconds"])
                    detection = vad.detect(ffmpeg,path,duration) if vad else {}
                    if detection.get("vad_status") == "no_speech" and row["category"] not in ("cutscene", "making_of"):
                        fields = {"status":"brak_rozpoznanej_mowy","whisper_status":"not_run"}
                    elif vad_only:
                        fields = {"status":"niejasne","whisper_status":"not_run"}
                    else:
                        fields = classify(transcribe(ffmpeg, path, MODEL, work, duration), row["category"])
                        if vad and fields["whisper_status"] == "no_text": fields["status"] = "niejasne"
                    if vad:
                        # Do not discard an earlier transcription during VAD-only triage.
                        if (vad_only or fields.get("whisper_status") == "not_run") and previous.get("english"):
                            fields = {**fields, **{k:previous[k] for k in ("english","status","whisper_status","whisper_candidate","transcription_origin") if k in previous}}
                        fields.update(detection, vad_scan_mode="vad_only" if vad_only else "vad_whisper")
                except Exception as exc:
                    fields = {"status":"niejasne","whisper_status":"error"}
                    if vad: fields.update(vad_status="error",vad_model=f"Silero VAD {VAD_VERSION}")
                    print(f"  {ident}: {exc}", flush=True)
            edits[ident] = fields
            new += 1
            write_results(root, edits)
            print(f"[{index}/{len(rows)}] {ident}: {fields.get('vad_status', '')} / {fields['whisper_status']}", flush=True)
    print(f"Przeskanowano w tej sesji: {new}. Otwórz ponownie panel. Wyniki: {cache}", flush=True)
    return edits

if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Wykrywanie mowy i transkrypcja angielska offline")
    p.add_argument("--root", type=Path, default=BASE)
    p.add_argument("--ffmpeg")
    p.add_argument("--model")
    p.add_argument("--download", action="store_true")
    p.add_argument("--limit", type=int)
    p.add_argument("--vad-only", action="store_true", help="Tylko wykrywanie potencjalnej mowy, bez Whisper")
    p.add_argument("--whisper-only", action="store_true", help="Starszy tryb bez Silero VAD")
    p.add_argument("--large-v3", action="store_true", help="Drugi przebieg Whisper Large V3 Q5 dla niepewnych wyników")
    p.add_argument("--all-audio", action="store_true", help="Przy --large-v3 sprawdź też pozostałe pliki")
    args = p.parse_args()
    try:
        if args.vad_only and args.whisper_only: p.error("Wybierz tylko jeden tryb skanowania.")
        if args.large_v3 and (args.vad_only or args.whisper_only): p.error("--large-v3 jest osobnym trybem.")
        if args.all_audio and not args.large_v3: p.error("--all-audio wymaga --large-v3.")
        ffmpeg = get_ffmpeg(args.ffmpeg, args.root, require_whisper=not args.vad_only)
        if args.large_v3:
            scan_large(args.root,ffmpeg,get_model(args.root,args.model,args.download,large=True),args.limit,args.all_audio)
        else:
            vad = None if args.whisper_only else get_vad(args.root, args.download)
            model = None if args.vad_only else get_model(args.root, args.model, args.download)
            scan(args.root, ffmpeg, model, args.limit, vad=vad, vad_only=args.vad_only)
    except Exception as exc:
        p.exit(1, f"Błąd: {exc}\n")
