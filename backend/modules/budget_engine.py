"""
預算演算模組 (對應企劃書 p.7, p.14 & p.17 任務二消費前預算評估)
核心公式：
  剩餘可用額度 = 本月收入 - 本月已支出 - 待扣款預留 - 保留儲蓄
  今日可用預算 = max(0, 剩餘可用額度 / 本月剩餘天數)
"""
from models.schema_models import Budget, Transaction, RecurringExpense, Category


def compute_financial_overview(user_id: int, year_month: str) -> dict:
    budget = Budget.query.filter_by(user_id=user_id, year_month=year_month).first()
    monthly_income = budget.monthly_income if budget else 12000.0
    reserved_saving = budget.reserved_saving if budget else 2000.0
    remaining_days = max(1, budget.remaining_days if budget else 10)

    # 計算本月支出與分類加總
    expenses = Transaction.query.filter_by(user_id=user_id, tx_type="expense").all()
    total_expense = sum(t.amount for t in expenses)

    # 額外單筆收入（若有）
    extra_incomes = Transaction.query.filter_by(user_id=user_id, tx_type="income").all()
    total_income = monthly_income + sum(t.amount for t in extra_incomes)

    # 待扣款預留金額
    recurring_list = RecurringExpense.query.filter_by(user_id=user_id, is_active=True).all()
    pending_deduction = sum(r.amount for r in recurring_list if r.is_reserved)

    # 核心公式演算
    remaining_budget = total_income - total_expense - pending_deduction - reserved_saving
    daily_budget = round(max(0.0, remaining_budget) / remaining_days)

    # 分類統計
    cat_totals = {}
    for t in expenses:
        c_name = t.category.name if t.category else "其他"
        c_color = t.category.color_hex if t.category else "#64748B"
        if c_name not in cat_totals:
            cat_totals[c_name] = {"category": c_name, "color": c_color, "amount": 0.0}
        cat_totals[c_name]["amount"] += t.amount

    category_breakdown = []
    for item in sorted(cat_totals.values(), key=lambda x: x["amount"], reverse=True):
        pct = round((item["amount"] / total_expense) * 100) if total_expense > 0 else 0
        category_breakdown.append({
            "category": item["category"],
            "color": item["color"],
            "amount": item["amount"],
            "percentage": pct,
        })

    # 預算不足提醒 (F10)
    alerts = []
    if remaining_budget < 0:
        alerts.append({
            "level": "danger",
            "message": f"本月可用額度已透支 NT$ {abs(int(remaining_budget)):,}，建議調整儲蓄保留或減少非必要支出。"
        })
    elif daily_budget < 200:
        alerts.append({
            "level": "warning",
            "message": f"目前每日可用預算僅剩 NT$ {daily_budget:,}，建議優先控制飲食與娛樂花費。"
        })

    pending_review_count = sum(1 for t in expenses if t.status == "pending_review")
    if pending_review_count > 0:
        alerts.append({
            "level": "info",
            "message": f"尚有 {pending_review_count} 筆自動分類消費待確認，確認後可讓分類統計更精準。"
        })

    return {
        "year_month": year_month,
        "monthly_income": total_income,
        "base_income": monthly_income,
        "total_expense": total_expense,
        "pending_deduction": pending_deduction,
        "reserved_saving": reserved_saving,
        "remaining_budget": remaining_budget,
        "remaining_days": remaining_days,
        "daily_budget": daily_budget,
        "formula_explanation": (
            f"NT$ {int(total_income):,} (收入) − NT$ {int(total_expense):,} (已支出) "
            f"− NT$ {int(pending_deduction):,} (待扣款) − NT$ {int(reserved_saving):,} (保留儲蓄) "
            f"= NT$ {int(remaining_budget):,}；除以剩餘 {remaining_days} 天 = 每日 NT$ {daily_budget:,}"
        ),
        "category_breakdown": category_breakdown,
        "alerts": alerts,
    }


def evaluate_pre_purchase(user_id: int, year_month: str, planned_amount: float, item_name: str = "預計消費") -> dict:
    """
    任務二：消費前預算評估試算
    """
    overview = compute_financial_overview(user_id, year_month)
    daily_budget = overview["daily_budget"]
    remaining_budget = overview["remaining_budget"]
    remaining_days = overview["remaining_days"]

    after_remaining = remaining_budget - planned_amount
    next_days = max(1, remaining_days - 1)
    after_daily = round(max(0.0, after_remaining) / next_days, 2)

    exceeds_daily = planned_amount > daily_budget
    exceeds_monthly = planned_amount > remaining_budget

    if exceeds_monthly:
        status = "exceeds_monthly"
        gap = planned_amount - remaining_budget
        advice = (
            f"若花費 NT$ {int(planned_amount):,}，將超出本月剩餘可用額度 NT$ {int(gap):,}。"
            f"建議將消費金額調降至 NT$ {int(max(0, remaining_budget)):,} 以內，或取消本次非必要支出。"
        )
    elif exceeds_daily:
        status = "exceeds_daily"
        gap = planned_amount - daily_budget
        advice = (
            f"今日預算為 NT$ {daily_budget:,}。若花費 NT$ {int(planned_amount):,}，將超出今日額度 NT$ {int(gap):,}。"
            f"仍在本月可用預算內，但會使接下來 {next_days} 天的每日額度降至約 NT$ {round(after_daily):,}。"
        )
    else:
        status = "within_budget"
        advice = (
            f"符合今日預算（剩餘可用 NT$ {int(daily_budget - planned_amount):,}），"
            f"消費後本月剩餘 NT$ {int(after_remaining):,}，後續每日額度約 NT$ {round(after_daily):,}。"
        )

    return {
        "item_name": item_name,
        "planned_amount": planned_amount,
        "status": status,
        "current_daily_budget": daily_budget,
        "current_remaining_budget": remaining_budget,
        "after_remaining_budget": after_remaining,
        "after_daily_budget": after_daily,
        "next_days": next_days,
        "advice": advice,
    }
