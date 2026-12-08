from flask import Blueprint, jsonify, request
from models import db
from models.schema_models import LearningContent
from modules.learning_service import get_learning_units, simulate_compound_return

learning_bp = Blueprint("learning", __name__, url_prefix="/api")


@learning_bp.route("/learning", methods=["GET"])
def list_learning():
    level = request.args.get("level")
    return jsonify(get_learning_units(level))


@learning_bp.route("/learning/<int:content_id>/complete", methods=["POST"])
def complete_unit(content_id: int):
    unit = LearningContent.query.get_or_404(content_id)
    unit.is_completed = True
    db.session.commit()
    return jsonify(get_learning_units())


@learning_bp.route("/simulate", methods=["POST"])
def post_simulate():
    body = request.get_json(silent=True) or {}
    res = simulate_compound_return(
        monthly_contribution=float(body.get("monthly_contribution", 2000)),
        years=int(body.get("years", 3)),
        annual_rate_pct=float(body.get("annual_rate_pct", 6.0)),
        initial_principal=float(body.get("initial_principal", 6000)),
    )
    return jsonify(res)
