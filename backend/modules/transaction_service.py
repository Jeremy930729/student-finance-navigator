"""
交易資料處理模組 (對應企劃書 p.14 & p.16 任務一智慧記帳流程)
負責消費新增、編輯、刪除、格式檢查、重複交易偵測及 CSV 批次匯入。
"""
import csv
import io
from datetime import date
from models import db
from models.schema_models import Transaction, Category
from modules.classifier_service import classify_expense


def get_category_by_name(name: str) -> Category:
    cat = Category.query.filter_by(name=name).first()
    if not cat:
        cat = Category.query.filter_by(name="其他").first()
    return cat


def check_duplicate_transaction(user_id: int, title: str, amount: float, tx_date: str) -> bool:
    existing = Transaction.query.filter_by(
        user_id=user_id,
        title=title.strip(),
        amount=float(amount),
        tx_date=tx_date,
    ).first()
    return existing is not None


def create_transaction(user_id: int, data: dict, allow_duplicate: bool = False):
    title = (data.get("title") or "").strip()
    try:
        amount = float(data.get("amount", 0))
    except (ValueError, TypeError):
        return None, "金額格式不正確，請輸入有效數字。"

    if not title or amount <= 0:
        return None, "資料不完整：請填寫消費項目且金額需大於 0。"

    tx_date = data.get("tx_date") or date.today().isoformat()
    tx_type = data.get("tx_type", "expense")
    payment_method = data.get("payment_method") or "現金"
    source = data.get("source") or "manual"

    if not allow_duplicate and check_duplicate_transaction(user_id, title, amount, tx_date):
        return None, f"偵測到可能重複的紀錄（{tx_date} {title} NT${int(amount)}），請確認是否仍要新增。"

    cat_name, auto_status = classify_expense(title, data.get("category"))
    status = data.get("status") or auto_status
    category = get_category_by_name(cat_name)

    tx = Transaction(
        user_id=user_id,
        category_id=category.category_id,
        tx_type=tx_type,
        title=title,
        amount=amount,
        payment_method=payment_method,
        tx_date=tx_date,
        status=status,
        source=source,
    )
    db.session.add(tx)
    db.session.commit()
    return tx, None


def import_transactions_from_csv(user_id: int, csv_text: str):
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    imported = []
    skipped = []

    for idx, row in enumerate(reader, start=2):
        tx_date = (row.get("日期") or row.get("date") or date.today().isoformat()).strip()
        title = (row.get("項目") or row.get("title") or "").strip()
        amount_str = (row.get("金額") or row.get("amount") or "0").strip()
        payment = (row.get("付款方式") or row.get("payment_method") or "電子票證").strip()

        tx, err = create_transaction(
            user_id,
            {
                "title": title,
                "amount": amount_str,
                "tx_date": tx_date,
                "payment_method": payment,
                "source": "csv_import",
            },
            allow_duplicate=False,
        )
        if err:
            skipped.append({"line": idx, "title": title, "reason": err})
        else:
            imported.append(tx.to_dict())

    return {"imported_count": len(imported), "skipped_count": len(skipped), "imported": imported, "skipped": skipped}
