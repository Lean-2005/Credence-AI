"""
Explainable AI Module
------------------------
Computes genuine SHAP (Shapley Additive exPlanations) values over the CEFE
fusion function itself, so the explanation reflects the actual scoring
algorithm the user is being shown - not a separate opaque model.

Because `fuse()` is a small, well-defined function of 7 bounded features,
SHAP's KernelExplainer can attribute the final credibility score fairly
among (T, I, E, S, V, P, R) using a background distribution of "neutral"
(0.5-everywhere) samples, which is both fast and mathematically sound.

Falls back to the (already transparent) linear feature_contributions_pct
from fusion_engine.fuse() if the `shap` package is unavailable.
"""

import numpy as np

from modules.fusion_engine import FusionInputs, fuse

FEATURE_ORDER = ["T", "I", "E", "S", "V", "P", "R"]
FEATURE_LABELS = {
    "T": "Text Credibility (XLM-R)",
    "I": "Image-Text Consistency (CLIP)",
    "E": "Evidence Agreement",
    "S": "Source Reliability",
    "V": "Claim Verification",
    "P": "Provenance / Temporal Consistency",
    "R": "Propagation / Metadata Signal",
}


def _fuse_from_vector(vec: np.ndarray, domain: str, evidence_available: bool,
                       n_evidence_items: int, source_reliability_avg: float) -> float:
    inputs = FusionInputs(
        text_credibility=float(vec[0]),
        image_consistency=float(vec[1]),
        evidence_agreement=float(vec[2]),
        source_reliability=float(vec[3]),
        claim_verification=float(vec[4]),
        provenance=float(vec[5]),
        propagation_metadata=float(vec[6]),
        domain=domain,
        evidence_available=evidence_available,
        n_evidence_items=n_evidence_items,
        source_reliability_avg_0_100=source_reliability_avg,
    )
    return fuse(inputs)["credibility_score_pct"] / 100.0


def explain(fusion_result: dict, domain: str, evidence_available: bool,
            n_evidence_items: int, source_reliability_avg: float) -> dict:
    feature_values = fusion_result["feature_values"]
    x = np.array([[feature_values[k] for k in FEATURE_ORDER]])

    try:
        import shap

        def predict_fn(X):
            return np.array([
                _fuse_from_vector(row, domain, evidence_available, n_evidence_items, source_reliability_avg)
                for row in X
            ])

        # Neutral background: everything at 0.5 (an "uninformative" article)
        background = np.full((1, len(FEATURE_ORDER)), 0.5)
        explainer = shap.KernelExplainer(predict_fn, background)
        shap_values = explainer.shap_values(x, nsamples=64, silent=True)
        shap_row = np.array(shap_values).flatten()

        explanation = [
            {
                "feature": k,
                "label": FEATURE_LABELS[k],
                "value": round(float(feature_values[k]), 4),
                "shap_contribution_pct": round(float(shap_row[i]) * 100, 2),
            }
            for i, k in enumerate(FEATURE_ORDER)
        ]
        explanation.sort(key=lambda e: abs(e["shap_contribution_pct"]), reverse=True)

        return {"method": "shap_kernel_explainer", "base_value_pct": round(float(explainer.expected_value) * 100, 2), "contributions": explanation}

    except Exception as e:
        print(f"[explainability] SHAP unavailable, using linear contributions: {e}")
        contributions = fusion_result["feature_contributions_pct"]
        explanation = [
            {
                "feature": k,
                "label": FEATURE_LABELS[k],
                "value": round(float(feature_values[k]), 4),
                "shap_contribution_pct": round(float(contributions[k]), 2),
            }
            for k in FEATURE_ORDER
        ]
        explanation.sort(key=lambda e: abs(e["shap_contribution_pct"]), reverse=True)
        return {"method": "linear_weighted_fallback", "base_value_pct": None, "contributions": explanation}
