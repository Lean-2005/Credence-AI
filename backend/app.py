"""
Credence AI - Backend API
============================
Flask application exposing the full pipeline described in the project
architecture doc:

  Content Extraction -> Language Detection -> Claim Extraction ->
  Text Analysis (XLM-R) + Image Analysis (CLIP) -> Evidence Retrieval
  (GNews / Google Fact Check) -> Evidence Agreement + Source Reliability +
  Trust Decay + Provenance -> CEFE Fusion Engine -> SHAP Explainability ->
  Final credibility dashboard JSON.

Run with:  python app.py   (dev)   or   gunicorn -w 2 -b 0.0.0.0:5000 app:app (prod)
"""

import os
import json
import time
import traceback

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, verify_jwt_in_request, get_jwt_identity

from config import Config
from models import db, User, AnalysisHistory
from auth import auth_bp
from history import history_bp
from modules import content_extraction, language_detection, text_analysis, image_analysis
from modules import evidence_retrieval, source_reliability, explainability
from modules.fusion_engine import FusionInputs, fuse, detect_domain

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

db.init_app(app)
jwt = JWTManager(app)

app.register_blueprint(auth_bp)
app.register_blueprint(history_bp)

with app.app_context():
    os.makedirs(os.path.join(os.path.dirname(__file__), "instance"), exist_ok=True)
    db.create_all()


def _optional_user_id():
    """Returns the logged-in user's id if a valid JWT was sent, else None.
    Lets /api/analyze work for anonymous visitors while still attaching
    history to an account when the user is signed in."""
    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        return int(identity) if identity else None
    except Exception:
        return None


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "heavy_models_enabled": Config.LOAD_HEAVY_MODELS,
        "evidence_apis_configured": {
            "gnews": bool(Config.GNEWS_API_KEY),
            "google_fact_check": bool(Config.GOOGLE_FACT_CHECK_API_KEY),
        },
    })


@app.route("/api/sources", methods=["GET"])
def sources_sample():
    """Small sample of the source-reliability DB for the frontend's 'about the
    scoring' explainer / Research page."""
    sample_domains = [
        "reuters.com", "bbc.com", "who.int", "pib.gov.in", "thehindu.com",
        "medium.com", "blogspot.com", "altnews.in", "nytimes.com",
    ]
    return jsonify([source_reliability.get_source_reliability(d) for d in sample_domains])


@app.route("/api/stats", methods=["GET"])
def platform_stats():
    """Public aggregate stats (no user data exposed) for the homepage."""
    total = AnalysisHistory.query.count()
    likely_fake = AnalysisHistory.query.filter(AnalysisHistory.verdict.like("Likely Fake%")).count()
    likely_credible = AnalysisHistory.query.filter(AnalysisHistory.verdict.like("Likely Credible%")).count()
    total_users = User.query.count()
    return jsonify({
        "total_analyses": total,
        "likely_fake_flagged": likely_fake,
        "likely_credible_flagged": likely_credible,
        "registered_users": total_users,
    })


@app.route("/api/analyze", methods=["POST"])
def analyze():
    start = time.time()
    try:
        text_input = None
        url_input = None
        image_bytes = None

        if request.content_type and "multipart/form-data" in request.content_type:
            text_input = request.form.get("text")
            url_input = request.form.get("url")
            if "image" in request.files and request.files["image"].filename:
                image_bytes = request.files["image"].read()
        else:
            payload = request.get_json(silent=True) or {}
            text_input = payload.get("text")
            url_input = payload.get("url")

        if not text_input and not url_input and not image_bytes:
            return jsonify({"error": "Provide at least one of: text, url, image."}), 400

        # 1. Content extraction
        content = content_extraction.unify_content(text=text_input, url=url_input, image_bytes=image_bytes)
        working_text = (content.get("text") or "").strip()

        if not working_text:
            reason = content.get("extraction_error") or "Could not extract any analyzable text from the input."
            return jsonify({"error": reason}), 422

        # 2. Language detection
        lang = language_detection.detect_language(working_text)

        # 3. Claim extraction (for evidence retrieval query + display)
        claims = content_extraction.split_into_claims(working_text)
        primary_claim = claims[0] if claims else working_text[:280]

        # 4. Text analysis
        text_result = text_analysis.analyze_text(working_text, lang["code"])

        # 5. Image analysis (only if an image was supplied)
        image_result = image_analysis.analyze_image_text_consistency(image_bytes, working_text) if image_bytes else {
            "consistency_score": None, "available": False, "reason": "no_image_supplied"
        }

        # 6. Evidence retrieval
        evidence = evidence_retrieval.retrieve_evidence(primary_claim)

        # 7. Source reliability of the input itself (if it came from a URL)
        input_source_reliability = None
        if content.get("domain"):
            input_source_reliability = source_reliability.get_source_reliability(content["domain"])

        evidence_reliabilities = [it["source_reliability"] for it in evidence["items"]] if evidence["evidence_available"] else []
        if input_source_reliability:
            evidence_reliabilities.append(input_source_reliability["reliability"])
        source_reliability_avg = sum(evidence_reliabilities) / len(evidence_reliabilities) if evidence_reliabilities else 55.0

        # 8. Claim verification confidence (from Fact Check ratings if present, else backs off to text model)
        agreement = evidence["agreement"]
        if agreement["agreement_pct"] is not None:
            claim_verification = agreement["agreement_pct"] / 100.0
        else:
            claim_verification = text_result["credibility_confidence"]

        # 9. Provenance / temporal score
        from modules.fusion_engine import provenance_score
        provenance = provenance_score(evidence.get("earliest_trusted_source"), evidence.get("items", []))

        # 10. Propagation/metadata proxy - derived from linguistic sensationalism signal
        ling = text_result.get("linguistic_features", {})
        propagation_metadata = ling.get("linguistic_score", 60) / 100.0

        # 11. Domain detection + CEFE fusion
        domain = detect_domain(working_text)
        fusion_inputs = FusionInputs(
            text_credibility=text_result["credibility_confidence"],
            image_consistency=(image_result.get("consistency_score") if image_result.get("available") else 0.5),
            evidence_agreement=(agreement["agreement_pct"] / 100.0 if agreement["agreement_pct"] is not None else 0.5),
            source_reliability=source_reliability_avg / 100.0,
            claim_verification=claim_verification,
            provenance=provenance,
            propagation_metadata=propagation_metadata,
            domain=domain,
            evidence_available=evidence["evidence_available"],
            n_evidence_items=len(evidence.get("items", [])),
            source_reliability_avg_0_100=source_reliability_avg,
        )
        fusion_result = fuse(fusion_inputs)

        # 12. Explainability (SHAP over the fusion function)
        shap_explanation = explainability.explain(
            fusion_result, domain, evidence["evidence_available"], len(evidence.get("items", [])), source_reliability_avg
        )

        response = {
            "input": {
                "type": content["input_type"],
                "language": lang,
                "domain_detected": domain,
                "source": input_source_reliability,
                "primary_claim": primary_claim,
                "claims_extracted": claims,
                "title": content.get("title"),
                "published_at": content.get("published_at"),
            },
            "text_analysis": text_result,
            "image_analysis": image_result,
            "evidence": evidence,
            "credibility": fusion_result,
            "explainability": shap_explanation,
            "processing_time_ms": round((time.time() - start) * 1000, 1),
        }

        # Persist to history (attached to the logged-in user if present;
        # anonymous analyses are not stored so we don't accumulate PII
        # for visitors who never made an account).
        user_id = _optional_user_id()
        if user_id:
            record = AnalysisHistory(
                user_id=user_id,
                input_type=content["input_type"],
                input_preview=working_text[:300],
                source_domain=content.get("domain"),
                language=lang.get("code"),
                domain_detected=domain,
                credibility_score=fusion_result["credibility_score_pct"],
                verdict=fusion_result["verdict"],
                full_result_json=json.dumps(response),
            )
            db.session.add(record)
            db.session.commit()
            response["history_id"] = record.id

        return jsonify(response)

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": "internal_error", "detail": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.PORT, debug=(Config.__dict__.get("FLASK_ENV") != "production"))
