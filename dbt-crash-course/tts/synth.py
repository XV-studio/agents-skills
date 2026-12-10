"""Synthesize narration for one episode with Kokoro (local, free).
Usage: python3 synth.py ep1
Writes public/audio/<ep>.wav and src/timing/<ep>.json (per-segment, per-sentence timings).
"""
import json, re, sys, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VOICE = "af_heart"
SPEED = 0.95
SENT_GAP = 0.32   # pause between sentences
SEG_GAP = 0.9     # pause between segments
LEAD = 0.6        # silence at the start of each segment (scene settles)

ep = sys.argv[1]
data = json.load(open(f"{ROOT}/episodes/{ep}.json"))
kokoro = Kokoro(f"{HERE}/kokoro-v1.0.onnx", f"{HERE}/voices-v1.0.bin")

def split_sentences(text):
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p for p in parts if p]

def keys(seg):
    out = []
    p = seg.get("props", {})
    for it in p.get("items", []) + p.get("lines", []):
        if "at" in it:
            out.append(it["at"])
    return out

sr = 24000
chunks, timing, t = [], [], 0.0
errors = []
for si, seg in enumerate(data["segments"]):
    low = seg["text"].lower()
    for k in keys(seg):
        if k.lower() not in low:
            errors.append(f"segment {si} ({seg.get('heading', seg['scene'])}): keyword not in text: {k!r}")
if errors:
    print("\n".join(errors)); sys.exit(1)

for si, seg in enumerate(data["segments"]):
    seg_start = t
    chunks.append(np.zeros(int(LEAD * sr), dtype=np.float32)); t += LEAD
    sents = []
    pos = 0
    for s in split_sentences(seg["text"]):
        audio, sr_ = kokoro.create(s, voice=VOICE, speed=SPEED, lang="en-us")
        assert sr_ == sr
        audio = audio.astype(np.float32)
        dur = len(audio) / sr
        c0 = seg["text"].find(s, pos); pos = c0 + len(s)
        sents.append({"text": s, "start": round(t, 3), "end": round(t + dur, 3), "c0": c0, "c1": pos})
        chunks.append(audio); t += dur
        chunks.append(np.zeros(int(SENT_GAP * sr), dtype=np.float32)); t += SENT_GAP
    chunks.append(np.zeros(int(SEG_GAP * sr), dtype=np.float32)); t += SEG_GAP
    timing.append({"start": round(seg_start, 3), "end": round(t, 3), "sentences": sents})
    print(f"{ep} seg {si+1}/{len(data['segments'])}  t={t:.1f}s", flush=True)

os.makedirs(f"{ROOT}/public/audio", exist_ok=True)
os.makedirs(f"{ROOT}/src/timing", exist_ok=True)
sf.write(f"{ROOT}/public/audio/{ep}.wav", np.concatenate(chunks), sr)
json.dump({"duration": round(t, 3), "segments": timing}, open(f"{ROOT}/src/timing/{ep}.json", "w"))
print(f"done {ep}: {t/60:.1f} min")
