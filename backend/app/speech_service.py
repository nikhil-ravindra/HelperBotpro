"""Indian-language speech through Sarvam AI.

TTS returns a URL to a cached WAV file under /media/tts. STT takes an audio upload.
With no SARVAM_API_KEY these return None, and the frontend uses the browser's
Web Speech API instead. Check Sarvam's current docs for model and speaker names;
they are configurable in .env.
"""
from __future__ import annotations

import base64
import hashlib
from pathlib import Path
from typing import Optional

import httpx

from .config import get_settings

MEDIA = Path(__file__).resolve().parent.parent / "media" / "tts"
LANG_CODES = {"en": "en-IN", "kn": "kn-IN", "hi": "hi-IN", "ta": "ta-IN", "te": "te-IN"}


async def tts(text: str, lang: str) -> Optional[str]:
    s = get_settings()
    if not s.sarvam_api_key or not text.strip():
        return None
    key = hashlib.sha1(f"{lang}|{s.sarvam_speaker}|{text}".encode()).hexdigest()[:20]
    MEDIA.mkdir(parents=True, exist_ok=True)
    path = MEDIA / f"{key}.wav"
    if not path.exists():  # cache: medicine explanations are played many times
        async with httpx.AsyncClient(timeout=30) as c:
            r = await c.post(
                "https://api.sarvam.ai/text-to-speech",
                headers={"api-subscription-key": s.sarvam_api_key},
                json={
                    "text": text[:2500],
                    "language_code": LANG_CODES.get(lang, "en-IN"),
                    "speaker": s.sarvam_speaker,
                    "model": s.sarvam_tts_model,
                    "pace": 0.9,
                },
            )
            r.raise_for_status()
            path.write_bytes(base64.b64decode(r.json()["audios"][0]))
    return f"/media/tts/{path.name}"


async def stt(audio: bytes, filename: str, lang: str) -> Optional[str]:
    s = get_settings()
    if not s.sarvam_api_key:
        return None
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(
            "https://api.sarvam.ai/speech-to-text",
            headers={"api-subscription-key": s.sarvam_api_key},
            data={"model": s.sarvam_stt_model, "language_code": LANG_CODES.get(lang, "unknown")},
            files={"file": (filename, audio)},
        )
        r.raise_for_status()
        return r.json().get("transcript", "")
