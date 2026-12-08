import json
from flask import Blueprint, jsonify, request, current_app
from models import db
from models.schema_models import User, ChatHistory
from modules.ai_advisor_service import generate_ai_response

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/history", methods=["GET"])
def get_history():
    user_id = current_app.config["DEFAULT_USER_ID"]
    user = User.query.get(user_id)
    records = ChatHistory.query.filter_by(user_id=user_id).order_by(ChatHistory.chat_id.asc()).all()
    items = []
    for r in records:
        items.append({
            "chat_id": r.chat_id,
            "role": r.role,
            "message": r.message,
            "basis": json.loads(r.basis_json) if r.basis_json else None,
        })
    return jsonify({
        "consent": bool(user.ai_data_consent) if user else True,
        "messages": items,
    })


@ai_bp.route("/consent", methods=["POST"])
def toggle_consent():
    user_id = current_app.config["DEFAULT_USER_ID"]
    user = User.query.get(user_id)
    body = request.get_json(silent=True) or {}
    user.ai_data_consent = bool(body.get("consent", True))
    db.session.commit()
    return jsonify({"consent": user.ai_data_consent})


@ai_bp.route("/chat", methods=["POST"])
def post_chat():
    user_id = current_app.config["DEFAULT_USER_ID"]
    ym = current_app.config["DEFAULT_YEAR_MONTH"]
    body = request.get_json(silent=True) or {}
    question = (body.get("question") or "").strip()
    if not question:
        return jsonify({"error": "請輸入財務問題"}), 400
    result = generate_ai_response(user_id, ym, question)
    return jsonify(result)
