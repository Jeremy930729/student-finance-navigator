"""
儲蓄演算模組 (對應企劃書 p.7 & p.14)
計算儲蓄完成率、資金缺口與每月應存金額。
"""
from models import db
from models.schema_models import SavingGoal, SavingRecord


def serialize_goal(goal: SavingGoal) -> dict:
    gap = max(0.0, goal.target_amount - goal.current_amount)
    progress_pct = min(100, round((goal.current_amount / goal.target_amount) * 100)) if goal.target_amount > 0 else 0
    months_left = max(1, goal.months_left)
    monthly_needed = round(gap / months_left)
    return {
        "goal_id": goal.goal_id,
        "title": goal.title,
        "target_amount": goal.target_amount,
        "current_amount": goal.current_amount,
        "gap_amount": gap,
        "progress_pct": progress_pct,
        "months_left": months_left,
        "monthly_needed": monthly_needed,
        "status": goal.status,
    }


def deposit_to_goal(goal_id: int, amount: float, note: str = "手動存入"):
    goal = SavingGoal.query.get(goal_id)
    if not goal:
        return None
    goal.current_amount += float(amount)
    if goal.current_amount >= goal.target_amount:
        goal.status = "completed"
    rec = SavingRecord(goal_id=goal.goal_id, amount=float(amount), note=note)
    db.session.add(rec)
    db.session.commit()
    return serialize_goal(goal)
