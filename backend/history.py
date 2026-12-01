"""
History Module
-----------------
Lets logged-in users see their past credibility reports (their personal
"investigation log"). Analysis itself works fine without an account -
history is only persisted when a valid JWT is present, via
optional_jwt_user() used in app.py.
"""

import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, AnalysisHistory

history_bp = Blueprint("history", __name__, url_prefix="/api/history")


@history_bp.route("", methods=["GET"])
@jwt_required()
def list_history():
    user_id = int(get_jwt_identity())
    page = max(1, int(request.args.get("page", 1)))
    per_page = min(50, int(request.args.get("per_page", 10)))

    q = AnalysisHistory.query.filter_by(user_id=user_id).order_by(AnalysisHistory.created_at.desc())
    total = q.count()
    items = q.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        "total": total,
        "page": page,
        "per_page": per_page,
        "items": [it.to_dict() for it in items],
    })


@history_bp.route("/<int:item_id>", methods=["GET"])
@jwt_required()
def get_history_item(item_id):
    user_id = int(get_jwt_identity())
    item = AnalysisHistory.query.filter_by(id=item_id, user_id=user_id).first()
    if not item:
        return jsonify({"error": "Report not found."}), 404
    d = item.to_dict(include_full=True)
    try:
        d["full_result"] = json.loads(d["full_result"]) if d.get("full_result") else None
    except Exception:
        pass
    return jsonify(d)


@history_bp.route("/<int:item_id>", methods=["DELETE"])
@jwt_required()
def delete_history_item(item_id):
    user_id = int(get_jwt_identity())
    item = AnalysisHistory.query.filter_by(id=item_id, user_id=user_id).first()
    if not item:
        return jsonify({"error": "Report not found."}), 404
    db.session.delete(item)
    db.session.commit()
    return jsonify({"deleted": True})
