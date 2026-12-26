"""Records the film's voice with Kokoro into video/voice.flac, each line at the second its scene starts.
Needs `pip install kokoro soundfile`. Then `node scripts/make-video.mjs sound` puts it on the films.
Another voice: python scripts/make-voice.py af_heart"""
import sys
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro import KPipeline

RATE, LENGTH = 24000, 36
VOICE = sys.argv[1] if len(sys.argv) > 1 else "am_michael"
# (starts at, must be over by, speed, words)
LINES = [
    (0.30, 2.45, 1.00, "Most dating apps start with a photo."),
    (2.60, 4.75, 0.95, "We start with a sentence."),
    (5.60, 9.20, 0.95, "You answer, in your own words."),
    (9.80, 12.00, 0.95, "One question. Every day."),
    (12.30, 15.60, 0.92, "Like it? Say why."),
    (17.10, 19.30, 0.92, "It's a match."),
    (19.60, 21.70, 0.92, "Talk first."),
    (21.95, 23.95, 0.95, "Then hear each other."),
    (24.20, 26.35, 0.92, "Faces come last."),
    (26.60, 28.80, 0.95, "Only when you both say yes."),
    (29.00, 31.20, 0.92, "Then meet, for real."),
    (31.70, 35.40, 0.90, "Know me first. See me later."),
]

pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
track = np.zeros(RATE * LENGTH, dtype=np.float32)
late = False
for start, end, speed, words in LINES:
    for _ in range(4):
        audio = np.concatenate([np.asarray(a, dtype=np.float32) for _, _, a in pipeline(words, voice=VOICE, speed=speed)])
        loud = np.flatnonzero(np.abs(audio) > 0.01)
        audio = audio[max(0, loud[0] - 480): loud[-1] + 2400]  # Kokoro leaves silence around each line
        if len(audio) / RATE <= end - start:
            break
        speed *= 1.07
    fits = len(audio) / RATE <= end - start
    late = late or not fits
    fade = min(480, len(audio))
    audio[-fade:] *= np.linspace(1, 0, fade)
    audio *= 0.1 / np.sqrt(np.mean(audio ** 2))  # every line equally loud
    at = round(start * RATE)
    track[at: at + len(audio)] += audio
    print(f"{start:5.2f} to {start + len(audio) / RATE:5.2f}  speed {speed:.2f}  {'' if fits else 'TOO LONG  '}{words}")
if late:
    sys.exit("Some lines are too long for their scene. Nothing was saved.")
top = np.abs(track).max()
sf.write(Path(__file__).resolve().parent.parent / "video" / "voice.flac", track * min(1, 0.95 / top), RATE)
