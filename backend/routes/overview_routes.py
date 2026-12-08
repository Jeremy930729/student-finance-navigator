from flask import Blueprint, jsonify, request, current_app
from modules.budget_engine import compute_financial_overview, evaluate_pre_purchase

overview_bp = Blueprint("overview", __name__, url_prefix="/api")


@overview_bp.route("/overview", methods=["GET"])
def get_overview():
    user_id = current_app.config["DEFAULT_USER_ID"]
    ym = current_app.config["DEFAULT_YEAR_MONTH"]
    data = compute_financial_overview(user_id, ym)
    return jsonify(data)


@overview_bp.route("/evaluate", methods=["POST"])
def post_evaluate():
    user_id = current_app.config["DEFAULT_USER_ID"]
    ym = current_app.config["DEFAULT_YEAR_MONTH"]
    body = request.get_json(silent=True) or {}
    amount = float(body.get("amount", 0))
    item_name = body.get("item_name", "預計消費")
    result = evaluate_pre_purchase(user_id, ym, amount, item_name)
    return jsonify(result)
