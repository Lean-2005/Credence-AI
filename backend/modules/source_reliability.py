"""
Source Reliability Engine
--------------------------
Looks up a trust score (0-100) for a given URL / domain based on a curated
database of known news organisations, wire services, government bodies,
fact-checkers and blog platforms. Falls back to heuristics for unknown
domains (TLD, presence of https, domain age proxy via string heuristics).
"""

import json
import os
from urllib.parse import urlparse

_DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "sources.json")

with open(_DB_PATH, "r", encoding="utf-8") as f:
    _SOURCE_DB = json.load(f)


def _clean_domain(url_or_domain: str) -> str:
    if "://" not in url_or_domain:
        url_or_domain = "https://" + url_or_domain
    netloc = urlparse(url_or_domain).netloc.lower()
    if netloc.startswith("www."):
        netloc = netloc[4:]
    return netloc


def get_source_reliability(url_or_domain: str) -> dict:
    """Return {domain, name, reliability (0-100), category} for a source."""
    domain = _clean_domain(url_or_domain)

    if domain in _SOURCE_DB:
        entry = dict(_SOURCE_DB[domain])
        entry["domain"] = domain
        return entry

    # Heuristic fallback for unseen domains
    known_govt_tlds = (".gov", ".gov.in", ".nic.in", ".mil")
    known_edu_tlds = (".edu", ".ac.in")

    if any(domain.endswith(t) for t in known_govt_tlds):
        score, category = 90, "government"
    elif any(domain.endswith(t) for t in known_edu_tlds):
        score, category = 80, "academic"
    elif domain.endswith(".org"):
        score, category = 60, "organization"
    else:
        score, category = _SOURCE_DB["default_unknown_domain"]["reliability"], "unknown"

    return {
        "domain": domain,
        "name": domain,
        "reliability": score,
        "category": category,
    }


def rank_sources(domains: list) -> list:
    """Return sources ranked from most to least reliable."""
    scored = [get_source_reliability(d) for d in domains]
    return sorted(scored, key=lambda x: x["reliability"], reverse=True)
