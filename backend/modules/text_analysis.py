"""
Text Analysis Module
----------------------
Two-layer approach:

 1. XLM-RoBERTa (joeddav/xlm-roberta-large-xnli) used in ZERO-SHOT mode to
    score "credible news" vs "misleading / fabricated news" across 100+
    languages without needing a fine-tuned fake-news classification head.
    This is the honest, defensible way to use XLM-R without a labeled
    training run - the LIAR / MMIFND / FactDrill datasets referenced in the
    project report are the intended fine-tuning corpora for a v2 model
    (see /research page in the frontend for the roadmap).

 2. A transparent linguistic-heuristics layer (sensationalism markers,
    clickbait phrasing, excessive punctuation/caps, hedging language,
    unattributed claims) that produces human-readable SHAP-style feature
    contributions even when the transformer is unavailable.

If Config.LOAD_HEAVY_MODELS is False (or transformers/torch fail to import,
e.g. on a low-resource machine), the module transparently falls back to the
heuristics-only scorer so the whole pipeline still runs end-to-end.
"""

import re
from functools import lru_cache

from config import Config

_ZS_PIPELINE = None
_MODEL_NAME = "joeddav/xlm-roberta-large-xnli"

CLICKBAIT_PATTERNS = [
    r"\byou won'?t believe\b", r"\bshocking\b", r"\bnumber \d+ will\b",
    r"\bwhat happened next\b", r"\bthey don'?t want you to know\b",
    r"\bdoctors hate\b", r"\bgone wrong\b", r"\bviral\b", r"\bbreaking\b!+",
]
HEDGING_WORDS = ["allegedly", "reportedly", "sources say", "rumored", "claims", "unconfirmed"]
AUTHORITY_WORDS = ["according to", "study shows", "official statement", "confirmed by", "data from"]


def _get_pipeline():
    global _ZS_PIPELINE
    if _ZS_PIPELINE is not None:
        return _ZS_PIPELINE
    if not Config.LOAD_HEAVY_MODELS:
        return None
    try:
        from transformers import pipeline
        _ZS_PIPELINE = pipeline("zero-shot-classification", model=_MODEL_NAME)
    except Exception as e:  # model download failed / no internet / no torch
        print(f"[text_analysis] Falling back to heuristics only: {e}")
        _ZS_PIPELINE = False
    return _ZS_PIPELINE or None


def _linguistic_features(text: str) -> dict:
    text_l = text.lower()
    words = text.split()
    n_words = max(len(words), 1)

    clickbait_hits = sum(1 for p in CLICKBAIT_PATTERNS if re.search(p, text_l))
    hedge_hits = sum(text_l.count(w) for w in HEDGING_WORDS)
    authority_hits = sum(text_l.count(w) for w in AUTHORITY_WORDS)
    caps_ratio = sum(1 for w in words if w.isupper() and len(w) > 2) / n_words
    exclaim_ratio = text.count("!") / n_words
    punctuation_spam = len(re.findall(r"[!?]{2,}", text))

    # Composite 0-100 "linguistic credibility" sub-score (transparent, rule based)
    score = 75.0
    score -= clickbait_hits * 10
    score -= hedge_hits * 5
    score -= caps_ratio * 100 * 0.4
    score -= exclaim_ratio * 100 * 0.5
    score -= punctuation_spam * 6
    score += authority_hits * 8
    score = max(0.0, min(100.0, score))

    return {
        "linguistic_score": round(score, 1),
        "clickbait_markers": clickbait_hits,
        "hedging_markers": hedge_hits,
        "authority_markers": authority_hits,
        "caps_ratio": round(caps_ratio, 3),
        "exclamation_density": round(exclaim_ratio, 3),
    }


def analyze_text(text: str, language_code: str = "en") -> dict:
    """
    Returns:
        {
          "credibility_confidence": 0-1 float (higher = more credible),
          "method": "xlm-roberta-zero-shot" | "linguistic-heuristics",
          "linguistic_features": {...},
          "raw_model_scores": {...} | None
        }
    """
    if not text or len(text.strip()) < 3:
        return {
            "credibility_confidence": 0.5,
            "method": "insufficient-text",
            "linguistic_features": {},
            "raw_model_scores": None,
        }

    ling = _linguistic_features(text)
    clf = _get_pipeline()

    if clf:
        try:
            candidate_labels = ["credible, factual news reporting", "misleading or fabricated news"]
            result = clf(text[:1000], candidate_labels)
            scores = dict(zip(result["labels"], result["scores"]))
            model_conf = scores.get("credible, factual news reporting", 0.5)

            # Blend transformer judgement (70%) with transparent linguistic signal (30%)
            blended = 0.7 * model_conf + 0.3 * (ling["linguistic_score"] / 100)

            return {
                "credibility_confidence": round(float(blended), 4),
                "method": "xlm-roberta-zero-shot",
                "linguistic_features": ling,
                "raw_model_scores": {k: round(float(v), 4) for k, v in scores.items()},
            }
        except Exception as e:
            print(f"[text_analysis] inference failed, using heuristics: {e}")

    return {
        "credibility_confidence": round(ling["linguistic_score"] / 100, 4),
        "method": "linguistic-heuristics",
        "linguistic_features": ling,
        "raw_model_scores": None,
    }
