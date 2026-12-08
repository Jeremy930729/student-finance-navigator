from flask import Blueprint, jsonify, request, current_app
from models import db
from models.schema_models import Transaction, RecurringExpense
from modules.transaction_service import create_transaction, import_transactions_from_csv, get_category_by_name

ledger_bp = Blueprint("ledger", __name__, url_prefix="/api")


@ledger_bp.route("/transactions", methods=["GET"])
def list_transactions():
    user_id = current_app.config["DEFAULT_USER_ID"]
    txs = Transaction.query.filter_by(user_id=user_id).order_by(Transaction.tx_id.desc()).all()
    return jsonify([t.to_dict() for t in txs])


@ledger_bp.route("/transactions", methods=["POST"])
def add_transaction():
    user_id = current_app.config["DEFAULT_USER_ID"]
    body = request.get_json(silent=True) or {}
    allow_dup = bool(body.get("allow_duplicate", False))
    tx, err = create_transaction(user_id, body, allow_duplicate=allow_dup)
    if err:
        return jsonify({"error": err}), 400
    return jsonify(tx.to_dict()), 201


@ledger_bp.route("/transactions/<int:tx_id>", methods=["PATCH"])
def update_transaction(tx_id: int):
    tx = Transaction.query.get_or_404(tx_id)
    body = request.get_json(silent=True) or {}
    if "category" in body:
        cat = get_category_by_name(body["category"])
        tx.category_id = cat.category_id
    if "status" in body:
        tx.status = body["status"]
    if "title" in body:
        tx.title = body["title"].strip()
    if "amount" in body:
        tx.amount = float(body["amount"])
    db.session.commit()
    return jsonify(tx.to_dict())


@ledger_bp.route("/transactions/<int:tx_id>", methods=["DELETE"])
def delete_transaction(tx_id: int):
    tx = Transaction.query.get_or_404(tx_id)
    db.session.delete(tx)
    db.session.commit()
    return jsonify({"deleted": tx_id})


@ledger_bp.route("/transactions/import-csv", methods=["POST"])
def import_csv():
    user_id = current_app.config["DEFAULT_USER_ID"]
    body = request.get_json(silent=True) or {}
    csv_text = body.get("csv_text", "")
    if not csv_text.strip():
        return jsonify({"error": "CSV 內容為空"}), 400
    res = import_transactions_from_csv(user_id, csv_text)
    return jsonify(res)


@ledger_bp.route("/recurring", methods=["GET"])
def list_recurring():
    user_id = current_app.config["DEFAULT_USER_ID"]
    items = RecurringExpense.query.filter_by(user_id=user_id, is_active=True).all()
    return jsonify([r.to_dict() for r in items])


@ledger_bp.route("/recurring", methods=["POST"])
def add_recurring():
    user_id = current_app.config["DEFAULT_USER_ID"]
    body = request.get_json(silent=True) or {}
    cat = get_category_by_name(body.get("category", "其他"))
    item = RecurringExpense(
        user_id=user_id,
        category_id=cat.category_id,
        title=body.get("title", "訂閱支出").strip(),
        amount=float(body.get("amount", 0)),
        billing_day=int(body.get("billing_day", 25)),
        is_reserved=bool(body.get("is_reserved", True)),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify(item.to_dict()), 201


@ledger_bp.route("/recurring/<int:recurring_id>/toggle", methods=["PATCH"])
def toggle_recurring(recurring_id: int):
    item = RecurringExpense.query.get_or_404(recurring_id)
    item.is_reserved = not item.is_reserved
    db.session.commit()
    return jsonify(item.to_dict())
