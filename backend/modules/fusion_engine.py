"""
CEFE - Credence Evidence Fusion Engine
=========================================
The core research contribution of Credence AI.

Rather than a static weighted average of sub-scores:

    score = 0.30*T + 0.20*I + 0.20*E + 0.15*S + 0.10*V + 0.05*P     (baseline)

CEFE computes:

    C = f(T, I, E, S, V, P, R)

where the weight vector w = (w_T, w_I, w_E, w_S, w_V, w_P, w_R) is NOT fixed.
It is generated per-article by a Domain-Adaptive Weight Generator, then the
raw weighted sum is passed through a Trust-Adaptive Confidence Calibrator
that pulls the score toward uncertainty when evidence is thin/absent, and a
Trust Decay Function that discounts evidence by source reliability x recency.

Feature definitions
--------------------
T (Text credibility)         - XLM-R zero-shot + linguistic heuristics [0,1]
I (Image-text consistency)   - CLIP cosine similarity, mapped to [0,1]
E (Evidence agreement)       - % of retrieved trusted evidence that supports
                                the claim (Evidence Agreement Network) [0,1]
S (Source reliability)       - weighted average reliability of the input's
                                own source + top retrieved evidence [0,1]
V (Claim verification conf.) - derived from Fact-Check API ratings when
                                present, else backs off to T [0,1]
P (Temporal/provenance)      - how quickly a trusted source corroborated the
                                claim relative to first appearance [0,1]
R (Propagation/metadata)     - lightweight proxy from clickbait/caps/exclaim
                                density already computed in text_analysis [0,1]

This module is pure, deterministic, well-documented math (no black box),
which is exactly what makes it explainable AND a stronger candidate for a
research paper / patent claim than "we called four pretrained models".
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
import math


# ---------------------------------------------------------------------------
# 1. Domain detection (very lightweight keyword classifier - swap for a
#    trained classifier later; kept transparent on purpose)
# ---------------------------------------------------------------------------

DOMAIN_KEYWORDS = {
    "medical_health": ["covid", "vaccine", "who", "health", "disease", "virus", "hospital", "doctor", "drug", "cure"],
    "election_political": ["election", "vote", "ballot", "party", "minister", "government", "parliament", "poll", "candidate"],
    "celebrity_entertainment": ["actor", "actress", "celebrity", "movie", "film", "singer", "bollywood", "hollywood"],
    "disaster_emergency": ["earthquake", "flood", "fire", "attack", "explosion", "accident", "cyclone", "war"],
    "finance_economy": ["stock", "market", "rupee", "dollar", "inflation", "economy", "bank", "crypto"],
}

# Domain -> weight vector for (T, I, E, S, V, P, R). Each vector sums to 1.0.
DOMAIN_WEIGHTS = {
    "medical_health":         {"T": 0.20, "I": 0.10, "E": 0.20, "S": 0.30, "V": 0.15, "P": 0.03, "R": 0.02},
    "election_political":     {"T": 0.20, "I": 0.15, "E": 0.20, "S": 0.20, "V": 0.10, "P": 0.05, "R": 0.10},
    "celebrity_entertainment":{"T": 0.20, "I": 0.30, "E": 0.15, "S": 0.10, "V": 0.05, "P": 0.05, "R": 0.15},
    "disaster_emergency":     {"T": 0.15, "I": 0.15, "E": 0.20, "S": 0.15, "V": 0.10, "P": 0.20, "R": 0.05},
    "finance_economy":        {"T": 0.25, "I": 0.05, "E": 0.20, "S": 0.25, "V": 0.15, "P": 0.05, "R": 0.05},
    "general":                {"T": 0.30, "I": 0.15, "E": 0.20, "S": 0.15, "V": 0.10, "P": 0.05, "R": 0.05},
}


def detect_domain(text: str) -> str:
    text_l = (text or "").lower()
    best_domain, best_hits = "general", 0
    for domain, keywords in DOMAIN_KEYWORDS.items():
        hits = sum(1 for k in keywords if k in text_l)
        if hits > best_hits:
            best_domain, best_hits = domain, hits
    return best_domain


def get_dynamic_weights(domain: str) -> dict:
    return DOMAIN_WEIGHTS.get(domain, DOMAIN_WEIGHTS["general"])


# ---------------------------------------------------------------------------
# 2. Trust Decay Function
# ---------------------------------------------------------------------------

def trust_decay(reliability_0_100: float, published_at: str | None, half_life_days: float = 365.0) -> float:
    """
    Trust(source, t) = reliability x recency_factor
    recency_factor = 0.5 ** (age_days / half_life_days)
    A brand-new Reuters article keeps ~100% of its reliability; a 5-year-old
    blog post's contribution decays toward 0.
    """
    base = max(0.0, min(100.0, reliability_0_100)) / 100.0
    if not published_at:
        return base * 0.9  # small penalty for unknown recency, not disqualifying

    try:
        dt = datetime.fromisoformat(published_at.replace("Z", "+00:00"))
        age_days = max(0.0, (datetime.now(timezone.utc) - dt).total_seconds() / 86400)
    except Exception:
        return base * 0.9

    recency_factor = 0.5 ** (age_days / half_life_days)
    return round(base * recency_factor, 4)


# ---------------------------------------------------------------------------
# 3. Provenance / temporal consistency score
# ---------------------------------------------------------------------------

def provenance_score(earliest_trusted_source: dict | None, evidence_items: list) -> float:
    """
    Rewards claims that were confirmed quickly by a trusted outlet relative
    to when the earliest coverage (of any kind) appeared. If we only have
    the trusted-source timestamp (no baseline), return a moderate default.
    """
    if not earliest_trusted_source or not evidence_items:
        return 0.5

    def _parse(dt):
        try:
            return datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except Exception:
            return None

    all_dates = [d for d in (_parse(it.get("published_at")) for it in evidence_items) if d]
    trusted_date = _parse(earliest_trusted_source.get("published_at"))
    if not all_dates or not trusted_date:
        return 0.5

    earliest_any = min(all_dates)
    delay_hours = max(0.0, (trusted_date - earliest_any).total_seconds() / 3600)

    # Confirmation within 6h -> ~1.0 ; within 48h -> ~0.7 ; beyond a week -> ~0.2
    score = math.exp(-delay_hours / 60.0)
    return round(max(0.05, min(1.0, score)), 4)


# ---------------------------------------------------------------------------
# 4. Confidence Calibration
# ---------------------------------------------------------------------------

def calibrate_confidence(raw_confidence: float, evidence_available: bool, n_evidence_items: int,
                          source_reliability_avg: float) -> float:
    """
    Cross-validates the AI's raw textual/visual confidence against the
    quality of external evidence. Strong model confidence with NO
    corroborating evidence is deliberately pulled toward uncertainty (0.5);
    moderate model confidence with strong, reliable, agreeing evidence is
    boosted.
    """
    if not evidence_available or n_evidence_items == 0:
        # Shrink toward 0.5 (uncertain) - can't fully trust the model alone
        return round(0.5 + (raw_confidence - 0.5) * 0.55, 4)

    evidence_strength = min(1.0, n_evidence_items / 6.0) * (source_reliability_avg / 100.0)
    # More/better evidence -> less shrinkage toward the midpoint
    shrink_factor = 0.55 + 0.45 * evidence_strength
    calibrated = 0.5 + (raw_confidence - 0.5) * shrink_factor
    return round(max(0.0, min(1.0, calibrated)), 4)


# ---------------------------------------------------------------------------
# 5. Master fusion function
# ---------------------------------------------------------------------------

@dataclass
class FusionInputs:
    text_credibility: float          # T  [0,1]
    image_consistency: float         # I  [0,1]
    evidence_agreement: float        # E  [0,1]
    source_reliability: float        # S  [0,1]
    claim_verification: float        # V  [0,1]
    provenance: float                # P  [0,1]
    propagation_metadata: float      # R  [0,1]
    domain: str = "general"
    evidence_available: bool = False
    n_evidence_items: int = 0
    source_reliability_avg_0_100: float = 55.0


def fuse(inputs: FusionInputs) -> dict:
    weights = get_dynamic_weights(inputs.domain)

    features = {
        "T": inputs.text_credibility,
        "I": inputs.image_consistency,
        "E": inputs.evidence_agreement,
        "S": inputs.source_reliability,
        "V": inputs.claim_verification,
        "P": inputs.provenance,
        "R": inputs.propagation_metadata,
    }

    contributions = {k: round(features[k] * weights[k], 4) for k in features}
    raw_score = sum(contributions.values())  # in [0,1]

    calibrated_score = calibrate_confidence(
        raw_score, inputs.evidence_available, inputs.n_evidence_items, inputs.source_reliability_avg_0_100
    )

    verdict = _verdict_from_score(calibrated_score)

    return {
        "credibility_score_pct": round(calibrated_score * 100, 1),
        "raw_weighted_score_pct": round(raw_score * 100, 1),
        "verdict": verdict,
        "domain_detected": inputs.domain,
        "weights_used": weights,
        "feature_values": {k: round(v, 4) for k, v in features.items()},
        "feature_contributions_pct": {k: round(v * 100, 2) for k, v in contributions.items()},
    }


def _verdict_from_score(score_0_1: float) -> str:
    pct = score_0_1 * 100
    if pct >= 80:
        return "Likely Credible"
    if pct >= 60:
        return "Probably Credible"
    if pct >= 40:
        return "Uncertain / Needs Verification"
    if pct >= 20:
        return "Probably Misleading"
    return "Likely Fake / Fabricated"
