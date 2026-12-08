"""
知識檢索與投資試算模組 (對應企劃書 p.7, p.9 & p.14)
"""
import json
from models.schema_models import LearningContent


def get_learning_units(level: str = None) -> dict:
    all_units = LearningContent.query.order_by(LearningContent.unit_code.asc()).all()
    completed_count = sum(1 for u in all_units if u.is_completed)
    total_count = len(all_units)

    filtered = [u for u in all_units if (not level or u.level == level)]
    items = []
    for u in filtered:
        items.append({
            "content_id": u.content_id,
            "unit_code": u.unit_code,
            "level": u.level,
            "title": u.title,
            "duration_minutes": u.duration_minutes,
            "summary": u.summary,
            "body_markdown": u.body_markdown,
            "quiz_question": u.quiz_question,
            "quiz_options": json.loads(u.quiz_options),
            "quiz_answer_idx": u.quiz_answer_idx,
            "source_reference": u.source_reference,
            "is_completed": u.is_completed,
        })

    return {
        "completed_count": completed_count,
        "total_count": total_count,
        "units": items,
    }


def simulate_compound_return(monthly_contribution: float, years: int, annual_rate_pct: float, initial_principal: float = 0.0) -> dict:
    """
    定期定額複利試算公式：
    FV = P * (1 + r)^n + PMT * [ ((1 + r)^n - 1) / r ]
    """
    months = max(1, int(years) * 12)
    monthly_rate = (float(annual_rate_pct) / 100.0) / 12.0
    principal = float(initial_principal)
    pmt = float(monthly_contribution)

    yearly_points = []
    balance = principal
    total_invested = principal

    for m in range(1, months + 1):
        balance = balance * (1 + monthly_rate) + pmt
        total_invested += pmt
        if m % 12 == 0:
            yearly_points.append({
                "year": m // 12,
                "invested": round(total_invested),
                "total_value": round(balance),
                "profit": round(balance - total_invested),
            })

    return {
        "initial_principal": round(principal),
        "monthly_contribution": round(pmt),
        "years": int(years),
        "annual_rate_pct": float(annual_rate_pct),
        "total_invested": round(total_invested),
        "future_value": round(balance),
        "estimated_profit": round(balance - total_invested),
        "yearly_points": yearly_points,
        "risk_disclaimer": "試算結果僅為固定假設報酬率之數學模型，實際市場報酬具波動風險，投資前請先預留 3–6 個月緊急預備金。",
    }
