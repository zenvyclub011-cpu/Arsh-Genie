"""Text-to-Speech via Smallest AI Waves (Lightning v3.1).

Supports English and Hindi. Returns base64 data-URL (audio/wav) ready to stream
to an HTML5 <audio> tag.
"""
import os
import base64
from pathlib import Path
import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

# Single multilingual voice (good for EN + HI). Can be overridden via env.
DEFAULT_VOICE_ID = os.environ.get("SMALLEST_VOICE_ID", "magnus")
TTS_URL = "https://api.smallest.ai/waves/v1/lightning-v3.1/get_speech"

# Keep text chunks under ~2k chars — Smallest works well below that.
MAX_CHARS = 2200


def synthesize_speech(text: str, lang: str = "en") -> str:
    """Generate WAV audio via Smallest AI and return base64 data URL."""
    api_key = os.environ.get("SMALLEST_API_KEY", "")
    if not api_key:
        raise RuntimeError("SMALLEST_API_KEY not configured")

    snippet = (text or "").strip()
    if not snippet:
        raise RuntimeError("No text to synthesize")
    if len(snippet) > MAX_CHARS:
        snippet = snippet[:MAX_CHARS]

    try:
        resp = requests.post(
            TTS_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "text": snippet,
                "voice_id": DEFAULT_VOICE_ID,
                "sample_rate": 24000,
                "speed": 1.0,
                "language": "hi" if lang == "hi" else "en",
                "output_format": "wav",
            },
            timeout=60,
        )
    except requests.exceptions.RequestException as e:
        raise RuntimeError(f"Smallest AI request failed: {e}")

    if resp.status_code == 401:
        raise RuntimeError("Smallest AI: invalid API key (check SMALLEST_API_KEY)")
    if resp.status_code == 402 or resp.status_code == 429:
        raise RuntimeError("Smallest AI: quota/rate limit reached")
    if resp.status_code >= 400:
        detail = ""
        try:
            detail = resp.json().get("message") or resp.text[:200]
        except Exception:
            detail = resp.text[:200]
        raise RuntimeError(f"Smallest AI error {resp.status_code}: {detail}")

    audio = resp.content
    if not audio or len(audio) < 200:
        raise RuntimeError("Smallest AI returned empty audio")

    b64 = base64.b64encode(audio).decode("ascii")
    return f"data:audio/wav;base64,{b64}"
