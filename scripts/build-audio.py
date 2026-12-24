# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["kokoro-onnx", "onnxruntime", "soundfile", "numpy"]
# ///
"""Creates public/audio/<word>.mp3 for each word in data/pronunciations.json.

Usage: uv run scripts/build-audio.py <folder with the Kokoro model files> [word ...]

Get the two model files from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0:
kokoro-v1.0.onnx and voices-v1.0.bin. The script skips a word that has a file, unless you name the word.
"""

import json
import re
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE = "af_heart"
SPEED = 0.9
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"

# Kokoro uses one symbol for each of these sounds.
SYMBOLS = {"eɪ": "A", "aɪ": "I", "oʊ": "O", "aʊ": "W", "ɔɪ": "Y", "tʃ": "ʧ", "dʒ": "ʤ", "r": "ɹ"}
VOWELS = "AIOWYɑæʌəɔɛɪiʊuɜ"


def to_kokoro(ipa: str) -> str:
    for sound, symbol in SYMBOLS.items():
        ipa = ipa.replace(sound, symbol)
    # Kokoro expects the stress mark directly before the vowel, not before the syllable.
    ipa = re.sub(rf"([ˈˌ])([^{VOWELS}ˈˌ]+)", r"\2\1", ipa)
    if "ˈ" not in ipa:
        ipa = re.sub(rf"([{VOWELS}])", r"ˈ\1", ipa, count=1)
    return ipa + "."


def trim(samples: np.ndarray, rate: int) -> np.ndarray:
    """Cuts the silence at both ends, keeps a short margin, and makes the volume equal."""
    loud = np.flatnonzero(np.abs(samples) > 0.01 * np.abs(samples).max())
    margin = int(0.06 * rate)
    samples = samples[max(0, loud[0] - margin) : loud[-1] + margin]
    return samples * (0.9 / np.abs(samples).max())


def main() -> None:
    models = Path(sys.argv[1])
    named = sys.argv[2:]
    pronunciations = json.loads((ROOT / "data" / "pronunciations.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    words = named or [word for word in pronunciations if not (OUT / f"{word}.mp3").exists()]
    # Two threads for each process let you run several processes without overloading the computer.
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(models / "kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"])
    kokoro = Kokoro.from_session(session, str(models / "voices-v1.0.bin"))
    for word in words:
        samples, rate = kokoro.create(to_kokoro(pronunciations[word]), voice=VOICE, speed=SPEED, is_phonemes=True)
        # Write to a temporary name first, so that a stop does not leave a damaged file.
        temporary = OUT / f"{word}.part"
        sf.write(temporary, trim(samples, rate), rate, format="MP3")
        temporary.rename(OUT / f"{word}.mp3")
    print(f"Created {len(words)} files in {OUT}")


if __name__ == "__main__":
    main()
