import hashlib
import math
import re
from typing import List
import numpy as np

# Basic Malayalam-to-Manglish phonetic map for cross-script similarity
MALAYALAM_CHAR_MAP = {
    "അ": "a", "ആ": "aa", "ഇ": "i", "ഈ": "ee", "ഉ": "u", "ഊ": "oo", "എ": "e", "ഏ": "e", "ഐ": "ai", "ഒ": "o", "ഓ": "o", "ഔ": "au",
    "ക": "ka", "ഖ": "kha", "ഗ": "ga", "ഘ": "gha", "ങ": "nga",
    "ച": "cha", "ഛ": "chha", "ജ": "ja", "ഝ": "jha", "ഞ": "nja",
    "ട": "ta", "ഠ": "tha", "ഡ": "da", "ഢ": "dha", "ണ": "na",
    "ത": "tha", "ഥ": "tha", "ദ": "da", "ധ": "dha", "ന": "na",
    "പ": "pa", "ഫ": "pha", "ബ": "ba", "ഭ": "bha", "മ": "ma",
    "യ": "ya", "ര": "ra", "ല": "la", "വ": "va", "ശ": "sha", "ഷ": "sha", "സ": "sa", "ഹ": "ha",
    "ള": "la", "ഴ": "zha", "റ": "ra",
    "ാ": "a", "ി": "i", "ീ": "ee", "ു": "u", "ൂ": "oo", "െ": "e", "േ": "e", "ൈ": "ai", "ൊ": "o", "ോ": "o", "ൗ": "au", "ം": "m",
    "്": "",
    "ൽ": "l", "ൾ": "l", "ൻ": "n", "ൺ": "n", "ർ": "r",
}

PHONETIC_NORMALIZATIONS = [
    (r"ph", "f"),
    (r"bh", "b"),
    (r"kh", "k"),
    (r"gh", "g"),
    (r"th", "t"),
    (r"dh", "d"),
    (r"aa", "a"),
    (r"ee", "i"),
    (r"oo", "u"),
    (r"([a-z])\1+", r"\1"),
]


def transliterate_malayalam_to_phonetic(text: str) -> str:
    out = []
    for ch in text:
        out.append(MALAYALAM_CHAR_MAP.get(ch, ch))
    joined = "".join(out).lower()
    joined = re.sub(r"[^\w\s]", " ", joined)
    return re.sub(r"\s+", " ", joined).strip()


def phonetic_signature(text: str) -> str:
    s = transliterate_malayalam_to_phonetic(text)
    for pattern, repl in PHONETIC_NORMALIZATIONS:
        s = re.sub(pattern, repl, s)
    return s


def compute_multilingual_embedding(text: str, dim: int = 384) -> List[float]:
    """
    Produces a normalized 384-dim multilingual semantic vector combining:
    - Raw lowercased Unicode char n-grams (English & Malayalam script)
    - Malayalam-to-Manglish phonetic transliterated n-grams
    - Normalized phonetic signature n-grams (handles spelling variations like uluva/ulava, kaduku/kadugu)
    """
    vec = np.zeros(dim, dtype=np.float32)
    raw = text.lower().strip()
    phon = transliterate_malayalam_to_phonetic(raw)
    sig = phonetic_signature(raw)

    streams = [
        (raw, 1.0),
        (phon, 1.2),
        (sig, 1.35),
    ]

    for stream_text, weight in streams:
        if not stream_text:
            continue
        padded = f"^{stream_text}$"
        for n in (2, 3, 4):
            for i in range(max(0, len(padded) - n + 1)):
                gram = padded[i : i + n]
                digest = hashlib.blake2b(gram.encode("utf-8"), digest_size=8).digest()
                idx = int.from_bytes(digest[:4], "little") % dim
                sign = 1.0 if (digest[4] & 1) == 0 else -1.0
                vec[idx] += sign * weight
        for word in stream_text.split():
            if len(word) >= 2:
                digest = hashlib.blake2b(f"w:{word}".encode("utf-8"), digest_size=8).digest()
                idx = int.from_bytes(digest[:4], "little") % dim
                sign = 1.0 if (digest[4] & 1) == 0 else -1.0
                vec[idx] += sign * weight * 1.8

    norm = float(np.linalg.norm(vec))
    if norm > 0:
        vec = vec / norm
    return [round(float(x), 6) for x in vec]


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    a = np.asarray(v1, dtype=np.float32)
    b = np.asarray(v2, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0:
        return 0.0
    return float(np.dot(a, b) / denom)
