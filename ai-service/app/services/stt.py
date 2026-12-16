import os
import tempfile
from typing import Optional
import av
import numpy as np
from app.config import settings

_whisper_model = None

PICKLE_WHISPER_PROMPT = (
    "Manga, kanni manga, mulaku podi, kashmiri mulaku podi, uluva, kaduku, manjal podi, "
    "nallenna, velichenna, kayam, kariveppila, veluthulli, inji, naranga, nellikka, "
    "pachamulaku, kanthari, kurumulaku, jeerakam, kalluppu, sharkkara, puli, vinagiri, "
    "chemmeen, neymeen, kozhi, ginger, garlic, turmeric powder, chilli powder, fenugreek, "
    "mustard seeds, sesame oil, asafoetida, curry leaves."
)


def get_whisper_model():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel
        _whisper_model = WhisperModel(settings.WHISPER_MODEL, device="cpu", compute_type="int8")
    return _whisper_model


def decode_audio_to_16k_mono(file_path: str) -> np.ndarray:
    """Decode webm/ogg/wav/mp3/m4a audio into 16kHz mono float32 numpy array using PyAV (compatible with PyAV 19+)."""
    resampler = av.audio.resampler.AudioResampler(format="fltp", layout="mono", rate=16000)
    chunks = []
    with av.open(file_path, mode="r") as container:
        audio_stream = next((s for s in container.streams if s.type == "audio"), None)
        if audio_stream is None:
            raise ValueError("No audio stream found in recording.")
        for frame in container.decode(audio_stream):
            for resampled in resampler.resample(frame):
                arr = resampled.to_ndarray()
                chunks.append(arr.reshape(-1))
        for resampled in resampler.resample(None):
            arr = resampled.to_ndarray()
            chunks.append(arr.reshape(-1))

    if not chunks:
        return np.zeros(0, dtype=np.float32)
    return np.concatenate(chunks).astype(np.float32)


def transcribe_audio_bytes(audio_bytes: bytes, filename: str = "recording.webm", language: Optional[str] = None) -> dict:
    suffix = os.path.splitext(filename)[1] or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        audio_16k = decode_audio_to_16k_mono(tmp_path)
        if audio_16k.size == 0:
            return {"transcript": "", "detected_language": "unknown", "engine": f"faster-whisper ({settings.WHISPER_MODEL})"}

        model = get_whisper_model()
        lang_arg = None if not language or language == "auto" else language.split("-")[0]
        segments, info = model.transcribe(
            audio_16k,
            language=lang_arg,
            beam_size=5,
            vad_filter=True,
            initial_prompt=PICKLE_WHISPER_PROMPT,
        )
        transcript = " ".join(seg.text.strip() for seg in segments).strip()
        return {
            "transcript": transcript,
            "detected_language": getattr(info, "language", lang_arg or "unknown"),
            "engine": f"faster-whisper ({settings.WHISPER_MODEL})",
        }
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
