"""
Content Extraction Layer
-------------------------
Normalises any of the four supported input types (raw text, news URL,
X/Twitter post URL, image) into a single "UnifiedContent" dict:

    {
        "text": str,
        "image_text": str | None,   # OCR'd text from an image, if any
        "source_url": str | None,
        "domain": str | None,
        "title": str | None,
        "published_at": str | None,  # ISO date if extractable
        "input_type": "text" | "url" | "social_post" | "image"
    }
"""

import io
import re
from urllib.parse import urlparse

import trafilatura
from trafilatura.settings import use_config
import pytesseract
from PIL import Image

_BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)


def _trafilatura_config():
    """A trafilatura config that identifies as a normal browser instead of
    the default bare Python UA, which many news sites (Reuters, NYT, etc.)
    block outright."""
    config = use_config()
    config.set("DEFAULT", "USER_AGENTS", _BROWSER_UA)
    config.set("DEFAULT", "DOWNLOAD_TIMEOUT", "15")
    return config


def is_url(s: str) -> bool:
    try:
        result = urlparse(s.strip())
        return all([result.scheme in ("http", "https"), result.netloc])
    except Exception:
        return False


def is_social_url(url: str) -> bool:
    domain = urlparse(url).netloc.lower()
    return any(d in domain for d in ["twitter.com", "x.com"])


def extract_from_url(url: str) -> dict:
    """Uses trafilatura to pull main article text + metadata from a news URL.
    Sends a real browser User-Agent because many news sites (Reuters, NYT,
    etc.) silently block requests that look like a bot, and falls back to
    newspaper3k if trafilatura comes back empty."""
    text, title, date = "", None, None
    extraction_error = None

    try:
        downloaded = trafilatura.fetch_url(
            url,
            config=_trafilatura_config(),
        )
        if downloaded:
            text = trafilatura.extract(downloaded) or ""
            meta = trafilatura.extract_metadata(downloaded)
            if meta:
                title = meta.title
                date = meta.date
    except Exception as e:
        extraction_error = f"trafilatura_error: {e}"

    if not text.strip():
        try:
            from newspaper import Article
            article = Article(url, browser_user_agent=_BROWSER_UA)
            article.download()
            article.parse()
            text = (article.text or "").strip()
            title = title or article.title
            if article.publish_date:
                date = date or article.publish_date.isoformat()
        except Exception as e:
            extraction_error = extraction_error or f"newspaper3k_error: {e}"

    domain = urlparse(url).netloc.lower().replace("www.", "")

    return {
        "text": text.strip(),
        "image_text": None,
        "source_url": url,
        "domain": domain,
        "title": title,
        "published_at": date,
        "input_type": "social_post" if is_social_url(url) else "url",
        "extraction_error": None if text.strip() else (
            extraction_error or "This site could not be reached or blocked automated access."
        ),
    }


def extract_from_image(image_bytes: bytes) -> dict:
    """Runs OCR on an uploaded image to pull out any embedded text/claims."""
    ocr_text = ""
    extraction_error = None
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        ocr_text = pytesseract.image_to_string(img).strip()
    except pytesseract.pytesseract.TesseractNotFoundError:
        extraction_error = (
            "tesseract_not_installed: The Tesseract OCR engine isn't installed on this "
            "machine (pytesseract is just a wrapper around it). Install it separately - "
            "see README section 'Installing Tesseract OCR' - or type/paste the text instead."
        )
    except Exception as e:
        extraction_error = f"ocr_error: {e}"

    return {
        "text": ocr_text,
        "image_text": ocr_text,
        "source_url": None,
        "domain": None,
        "title": None,
        "published_at": None,
        "input_type": "image",
        "extraction_error": None if ocr_text else (extraction_error or "No readable text found in this image."),
    }


def extract_from_text(raw_text: str) -> dict:
    return {
        "text": raw_text.strip(),
        "image_text": None,
        "source_url": None,
        "domain": None,
        "title": None,
        "published_at": None,
        "input_type": "text",
        "extraction_error": None if raw_text.strip() else "No text was provided.",
    }


def unify_content(text: str = None, url: str = None, image_bytes: bytes = None) -> dict:
    """Dispatch to the right extractor and return a UnifiedContent dict."""
    if image_bytes:
        content = extract_from_image(image_bytes)
        if text:
            content["text"] = (content["text"] + "\n" + text).strip()
        return content

    if url and is_url(url):
        return extract_from_url(url)

    if text and is_url(text.strip()):
        return extract_from_url(text.strip())

    return extract_from_text(text or "")


def split_into_claims(text: str, max_claims: int = 6) -> list:
    """
    Lightweight claim-splitting: breaks article text into candidate
    standalone claims (sentences) for per-claim verification.
    """
    if not text:
        return []
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    claims = [s.strip() for s in sentences if len(s.strip().split()) >= 5]
    return claims[:max_claims] if claims else sentences[:max_claims]
