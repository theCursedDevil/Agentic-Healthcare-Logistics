"""
Voice Router — handles audio upload and transcription.
Browser sends a WebM/WAV audio blob; we transcribe via Whisper.
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.tools.voice_tool import transcribe_audio, detect_language, parse_voice_for_hospital
from loguru import logger

router = APIRouter(prefix="/voice", tags=["Voice"])

MAX_AUDIO_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/transcribe")
async def transcribe(
    audio:         UploadFile = File(..., description="Audio file (WebM/WAV/MP3)"),
    language_hint: str        = Form(default="", description="BCP-47 language code e.g. hi-IN"),
):
    """
    Accept audio file from browser, transcribe with Whisper,
    detect language, and extract medical intent.
    """
    content = await audio.read()
    if len(content) > MAX_AUDIO_SIZE:
        raise HTTPException(status_code=413, detail="Audio file too large (max 10 MB)")
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Empty audio file")

    logger.info(f"Transcribing audio: {len(content)} bytes, hint={language_hint or 'auto'}")

    result = await transcribe_audio(content, language_hint or None)

    # Try to extract hospital / date from the transcript
    parsed = parse_voice_for_hospital(result.get("transcript", ""))

    return {
        "transcript":        result.get("transcript", ""),
        "detected_language": result.get("detected_language", "en-IN"),
        "confidence":        result.get("confidence", 0.0),
        "parsed_intent":     parsed,
    }


@router.post("/detect-language")
async def detect_lang(text: str = Form(...)):
    """Detect language from text snippet."""
    lang = await detect_language(text)
    return {"language": lang}
