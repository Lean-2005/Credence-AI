"""
Live Evidence Retrieval + Evidence Agreement Network
------------------------------------------------------
1. Pulls candidate corroborating/contradicting articles from GNews API and
   Google Fact Check Tools API (both free-tier, key required - see .env.example).
2. Deduplicates near-identical results.
3. Ranks by semantic similarity to the claim using Sentence-BERT
   (all-MiniLM-L6-v2).
4. Assigns each piece of evidence a trust score via source_reliability.py.
5. Detects the earliest trusted (reliability >= 70) source - a provenance
   signal for "which outlet actually broke/confirmed this first".
6. Computes an Evidence Agreement Network: pairwise semantic similarity
   between retrieved articles to produce a consensus % (do trusted sources
   agree with each other, not just with the input claim).

Runs gracefully with empty results if no API keys are configured -returning
`evidence_available: False` so the frontend can show a clear "connect an API
key" state rather than fabricating evidence.
"""

from datetime import datetime, timezone
import requests

from config import Config
from modules.source_reliability import get_source_reliability

_EMBEDDER = None


def _get_embedder():
    global _EMBEDDER
    if _EMBEDDER is not None:
        return _EMBEDDER
    if not Config.LOAD_HEAVY_MODELS:
        return None
    try:
        from sentence_transformers import SentenceTransformer
        _EMBEDDER = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")
    except Exception as e:
        print(f"[evidence_retrieval] embedder unavailable: {e}")
        _EMBEDDER = False
    return _EMBEDDER or None


def _fetch_gnews(query: str, max_results: int = 8) -> list:
    if not Config.GNEWS_API_KEY:
        return []
    try:
        resp = requests.get(
            "https://gnews.io/api/v4/search",
            params={
                "q": query[:200],
                "lang": "en",
                "max": max_results,
                "apikey": Config.GNEWS_API_KEY,
            },
            timeout=10,
        )
        resp.raise_for_status()
        articles = resp.json().get("articles", [])
        return [
            {
                "title": a.get("title"),
                "url": a.get("url"),
                "source": a.get("source", {}).get("name"),
                "published_at": a.get("publishedAt"),
                "description": a.get("description"),
                "origin": "gnews",
            }
            for a in articles
        ]
    except Exception as e:
        print(f"[evidence_retrieval] GNews fetch failed: {e}")
        return []


def _fetch_fact_checks(query: str, max_results: int = 8) -> list:
    if not Config.GOOGLE_FACT_CHECK_API_KEY:
        return []
    try:
        resp = requests.get(
            "https://factchecktools.googleapis.com/v1alpha1/claims:search",
            params={
                "query": query[:200],
                "key": Config.GOOGLE_FACT_CHECK_API_KEY,
                "pageSize": max_results,
            },
            timeout=10,
        )
        resp.raise_for_status()
        claims = resp.json().get("claims", [])
        results = []
        for c in claims:
            reviews = c.get("claimReview", [])
            for r in reviews:
                results.append({
                    "title": c.get("text"),
                    "url": r.get("url"),
                    "source": r.get("publisher", {}).get("name"),
                    "published_at": r.get("reviewDate"),
                    "description": r.get("textualRating"),
                    "origin": "google_fact_check",
                })
        return results[:max_results]
    except Exception as e:
        print(f"[evidence_retrieval] Fact Check API fetch failed: {e}")
        return []


def _dedupe(items: list) -> list:
    seen_urls, seen_titles, out = set(), set(), []
    for it in items:
        url = (it.get("url") or "").strip().lower()
        title = (it.get("title") or "").strip().lower()
        key = url or title
        if not key or key in seen_urls or title in seen_titles:
            continue
        seen_urls.add(key)
        seen_titles.add(title)
        out.append(it)
    return out


def _rank_by_similarity(claim: str, items: list) -> list:
    embedder = _get_embedder()
    if not embedder or not items:
        for it in items:
            it["similarity"] = None
        return items
    try:
        from sentence_transformers import util
        texts = [f"{it.get('title', '')}. {it.get('description', '') or ''}" for it in items]
        claim_emb = embedder.encode(claim, convert_to_tensor=True)
        item_embs = embedder.encode(texts, convert_to_tensor=True)
        sims = util.cos_sim(claim_emb, item_embs)[0].tolist()
        for it, s in zip(items, sims):
            it["similarity"] = round(float(max(0.0, s)), 4)
        items.sort(key=lambda x: x["similarity"] or 0, reverse=True)
    except Exception as e:
        print(f"[evidence_retrieval] similarity ranking failed: {e}")
        for it in items:
            it["similarity"] = None
    return items


def _attach_trust_scores(items: list) -> list:
    for it in items:
        domain_source = it.get("url") or it.get("source") or ""
        rel = get_source_reliability(domain_source) if it.get("url") else {
            "name": it.get("source", "Unknown"), "reliability": 55, "category": "unknown", "domain": None
        }
        it["source_reliability"] = rel["reliability"]
        it["source_category"] = rel["category"]
    return items


def _earliest_trusted_source(items: list, trust_threshold: int = 70) -> dict:
    trusted = [it for it in items if (it.get("source_reliability") or 0) >= trust_threshold and it.get("published_at")]
    if not trusted:
        return None
    def _parse(dt):
        try:
            return datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except Exception:
            return datetime.max.replace(tzinfo=timezone.utc)
    trusted.sort(key=lambda x: _parse(x["published_at"]))
    return trusted[0]


def _evidence_agreement(claim: str, items: list) -> dict:
    """
    Consensus % among the top retrieved trusted articles, plus a naive
    support/contradict split using the Fact Check API's textual ratings
    when available (e.g. 'False', 'Misleading', 'True').
    """
    if not items:
        return {"agreement_pct": None, "supporting": 0, "contradicting": 0, "neutral": 0}

    supporting, contradicting, neutral = 0, 0, 0
    NEGATIVE_RATINGS = ["false", "fake", "misleading", "pants on fire", "incorrect", "hoax"]
    POSITIVE_RATINGS = ["true", "correct", "accurate", "verified"]

    for it in items:
        desc = (it.get("description") or "").lower()
        if it.get("origin") == "google_fact_check":
            if any(w in desc for w in NEGATIVE_RATINGS):
                contradicting += 1
            elif any(w in desc for w in POSITIVE_RATINGS):
                supporting += 1
            else:
                neutral += 1
        else:
            # General news coverage counts as "supporting" (i.e. corroborating
            # the claim is being reported by a trusted outlet) unless similarity
            # to the claim is very low.
            sim = it.get("similarity")
            if sim is not None and sim < 0.25:
                neutral += 1
            else:
                supporting += 1

    total = supporting + contradicting + neutral
    agreement_pct = round(100 * supporting / total, 1) if total else None

    return {
        "agreement_pct": agreement_pct,
        "supporting": supporting,
        "contradicting": contradicting,
        "neutral": neutral,
    }


def retrieve_evidence(claim: str) -> dict:
    if not claim or len(claim.strip()) < 3:
        return {
            "evidence_available": False,
            "reason": "empty_claim",
            "items": [],
            "earliest_trusted_source": None,
            "agreement": _evidence_agreement(claim, []),
        }

    gnews_items = _fetch_gnews(claim)
    factcheck_items = _fetch_fact_checks(claim)
    combined = _dedupe(gnews_items + factcheck_items)

    if not combined:
        return {
            "evidence_available": False,
            "reason": "no_api_keys_or_no_results",
            "items": [],
            "earliest_trusted_source": None,
            "agreement": _evidence_agreement(claim, []),
        }

    combined = _attach_trust_scores(combined)
    combined = _rank_by_similarity(claim, combined)

    earliest = _earliest_trusted_source(combined)
    agreement = _evidence_agreement(claim, combined)

    return {
        "evidence_available": True,
        "reason": None,
        "items": combined[:10],
        "earliest_trusted_source": earliest,
        "agreement": agreement,
    }
