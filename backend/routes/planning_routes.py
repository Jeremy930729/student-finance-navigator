from flask import Blueprint, jsonify, request, current_app
from models import db
from models.schema_models import Budget, SavingGoal
from modules.saving_engine import serialize_goal, deposit_to_goal
from modules.budget_engine import compute_financial_overview

planning_bp = Blueprint("planning", __name__, url_prefix="/api")


@planning_bp.route("/budget", methods=["PUT"])
def update_budget():
    user_id = current_app.config["DEFAULT_USER_ID"]
    ym = current_app.config["DEFAULT_YEAR_MONTH"]
    body = request.get_json(silent=True) or {}

    budget = Budget.query.filter_by(user_id=user_id, year_month=ym).first()
    if not budget:
        budget = Budget(user_id=user_id, year_month=ym)
        db.session.add(budget)

    if "monthly_income" in body:
        budget.monthly_income = float(body["monthly_income"])
    if "reserved_saving" in body:
        budget.reserved_saving = float(body["reserved_saving"])
    if "remaining_days" in body:
        budget.remaining_days = max(1, int(body["remaining_days"]))

    db.session.commit()
    return jsonify(compute_financial_overview(user_id, ym))


@planning_bp.route("/goals", methods=["GET"])
def list_goals():
    user_id = current_app.config["DEFAULT_USER_ID"]
    goals = SavingGoal.query.filter_by(user_id=user_id).all()
    return jsonify([serialize_goal(g) for g in goals])


@planning_bp.route("/goals", methods=["POST"])
def create_goal():
    user_id = current_app.config["DEFAULT_USER_ID"]
    body = request.get_json(silent=True) or {}
    goal = SavingGoal(
        user_id=user_id,
        title=body.get("title", "新儲蓄目標").strip(),
        target_amount=float(body.get("target_amount", 10000)),
        current_amount=float(body.get("current_amount", 0)),
        months_left=max(1, int(body.get("months_left", 3))),
    )
    db.session.add(goal)
    db.session.commit()
    return jsonify(serialize_goal(goal)), 201


@planning_bp.route("/goals/<int:goal_id>/deposit", methods=["POST"])
def post_deposit(goal_id: int):
    body = request.get_json(silent=True) or {}
    amount = float(body.get("amount", 0))
    if amount <= 0:
        return jsonify({"error": "存入金額需大於 0"}), 400
    updated = deposit_to_goal(goal_id, amount, body.get("note", "快速存入"))
    return jsonify(updated)
