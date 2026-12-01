"""
Language Detection
-------------------
Thin wrapper around langdetect (fastText-quality alternative that needs no
large model download, keeping the demo lightweight). Swap in fastText's
lid.176.bin for production if higher accuracy on short/Indic text is needed.
"""

from langdetect import detect, detect_langs, LangDetectException

LANGUAGE_NAMES = {
    "en": "English", "hi": "Hindi", "mr": "Marathi", "bn": "Bengali",
    "ta": "Tamil", "te": "Telugu", "gu": "Gujarati", "kn": "Kannada",
    "ml": "Malayalam", "pa": "Punjabi", "ur": "Urdu", "fr": "French",
    "es": "Spanish", "de": "German", "ar": "Arabic", "zh-cn": "Chinese",
    "pt": "Portuguese", "ru": "Russian",
}


def detect_language(text: str) -> dict:
    if not text or len(text.strip()) < 3:
        return {"code": "en", "name": "English", "confidence": 0.0}
    try:
        candidates = detect_langs(text)
        top = candidates[0]
        code = top.lang
        return {
            "code": code,
            "name": LANGUAGE_NAMES.get(code, code.upper()),
            "confidence": round(float(top.prob), 3),
        }
    except LangDetectException:
        return {"code": "en", "name": "English", "confidence": 0.0}
