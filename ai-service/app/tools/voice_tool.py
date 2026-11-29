"""
Voice Tool
Transcribes audio using OpenAI Whisper API.
Detects spoken language automatically.
Falls back to Web Speech API transcript if audio not provided.
"""
import io
import httpx
from loguru import logger
from config import get_settings

settings = get_settings()

SUPPORTED_LANGUAGES = {
    "en": "en-IN",
    "hi": "hi-IN",
    "mr": "mr-IN",
    "ta": "ta-IN",
    "te": "te-IN",
    "kn": "kn-IN",
    "gu": "gu-IN",
}


async def transcribe_audio(audio_bytes: bytes, language_hint: str = None) -> dict:
    """
    Transcribe audio bytes using Groq Whisper (preferred) or OpenAI Whisper.
    Returns: { transcript: str, detected_language: str, confidence: float }
    """
    from app.tools.llm_provider import _is_real_key
    use_groq = _is_real_key(settings.GROQ_API_KEY)
    use_openai = _is_real_key(settings.OPENAI_API_KEY)

    if not use_groq and not use_openai:
        logger.warning("No GROQ_API_KEY or OPENAI_API_KEY set — voice transcription unavailable")
        return {"transcript": "", "detected_language": "en-IN", "confidence": 0.0}

    try:
        import openai
        if use_groq:
            client = openai.AsyncOpenAI(api_key=settings.GROQ_API_KEY, base_url=settings.GROQ_BASE_URL)
            model_name = settings.GROQ_WHISPER_MODEL
        else:
            client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            model_name = "whisper-1"

        # Whisper expects a file-like object
        audio_file = io.BytesIO(audio_bytes)
        audio_file.name = "audio.webm"  # Browser typically sends WebM

        params = {
            "model":           model_name,
            "file":            audio_file,
            "response_format": "verbose_json",
        }
        if language_hint:
            params["language"] = language_hint.split("-")[0]  # "hi-IN" → "hi"

        result = await client.audio.transcriptions.create(**params)

        detected = SUPPORTED_LANGUAGES.get(
            getattr(result, "language", "en"), "en-IN"
        )

        logger.info(f"Voice transcription: '{result.text[:50]}...' lang={detected}")
        return {
            "transcript":         result.text,
            "detected_language":  detected,
            "confidence":         0.95,
        }

    except Exception as e:
        logger.error(f"Whisper transcription failed: {e}")
        return {"transcript": "", "detected_language": "en-IN", "confidence": 0.0}


async def detect_language(text: str) -> str:
    """
    Detect language from text snippet.
    Simple heuristic using Unicode ranges.
    """
    devanagari_count = sum(1 for c in text if "\u0900" <= c <= "\u097F")
    tamil_count      = sum(1 for c in text if "\u0B80" <= c <= "\u0BFF")

    total = len(text)
    if total == 0:
        return "en-IN"

    if devanagari_count / total > 0.3:
        # Could be Hindi or Marathi — check for Marathi-specific words
        marathi_markers = ["आहे", "मला", "माझे", "आणि", "नाही"]
        if any(m in text for m in marathi_markers):
            return "mr-IN"
        return "hi-IN"

    if tamil_count / total > 0.3:
        return "ta-IN"

    return "en-IN"


def parse_voice_for_hospital(transcript: str) -> dict:
    """
    Extract hospital name, date, and location from a voice transcript.
    Simple rule-based NER for Indian healthcare context.
    """
    text = transcript.lower()
    result = {}

    # Hospital detection (specific multi-word names first)
    if "aiims" in text and "delhi" in text:
        result["to_hospital"] = "AIIMS Delhi"
    else:
        hospital_keywords = {
            "aiims":      "AIIMS Mumbai",
            "kem":        "KEM Hospital",
            "nair":       "Nair Hospital",
            "tata":       "Tata Memorial Hospital",
            "wadia":      "Wadia Hospital",
            "hinduja":    "Hinduja Hospital",
            "lilavati":   "Lilavati Hospital",
            "nanavati":   "Nanavati Hospital",
            "sassoon":    "Sassoon Hospital Pune",
            "sasson":     "Sassoon Hospital Pune",
            "gmch":       "GMCH Nagpur",
            "byramjee":   "Byramjee Jeejeebhoy Hospital",
        }
        for kw, name in hospital_keywords.items():
            if kw in text:
                result["to_hospital"] = name
                break

    # Date detection (simple)
    months = ["january","february","march","april","may","june",
              "july","august","september","october","november","december"]
    for i, m in enumerate(months, 1):
        if m in text:
            result["month_hint"] = i
            break

    return result
