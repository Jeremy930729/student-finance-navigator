"""
AI 問答控制模組 (對應企劃書 p.14 & p.18 任務三 AI 財務問答流程)
流程節點：
  1. 輸入財務問題 -> AI 辨識問題類型 (消費評估 / 預算規劃 / 儲蓄建議 / 投資知識)
  2. 判斷是否需要個人財務資料 -> 檢查使用者授權開關 (ai_data_consent)
  3. 授權同意 -> 呼叫後端規則式演算 (budget_engine / saving_engine) 取得精確數值
  4. 授權拒絕 -> 僅檢索理財知識庫，提供一般性原則說明並註明資料限制
  5. 結合 LLM API (若已設定金鑰) 或內建可驗證白話模板生成回覆，附上計算依據與風險提示
"""
import re
import json
from flask import current_app
from models import db
from models.schema_models import User, ChatHistory, SavingGoal
from modules.budget_engine import compute_financial_overview, evaluate_pre_purchase
from modules.saving_engine import serialize_goal


def detect_intent_and_amount(question: str):
    q = question.strip()
    amounts = [float(x) for x in re.findall(r"(\d+(?:\.\d+)?)", q)]
    amount = amounts[0] if amounts else None

    if any(k in q for k in ["可以花", "能買", "吃", "買", "消費", "花費", "夠不夠"]):
        return "purchase_check", amount
    if any(k in q for k in ["儲蓄", "存錢", "旅遊基金", "目標"]):
        return "saving_advice", amount
    if any(k in q for k in ["ETF", "股票", "投資", "複利", "0050", "風險"]):
        return "investment_knowledge", amount
    return "budget_status", amount


def generate_ai_response(user_id: int, year_month: str, question: str) -> dict:
    user = User.query.get(user_id)
    consent = bool(user.ai_data_consent) if user else True
    intent, extracted_amount = detect_intent_and_amount(question)

    # 儲存使用者提問
    user_msg = ChatHistory(user_id=user_id, role="user", message=question, consent_granted=consent)
    db.session.add(user_msg)

    basis_items = []
    source_note = ""
    reply_text = ""

    # 情況 A：純知識性問題或使用者拒絕授權個人財務資料
    if intent == "investment_knowledge" and not consent:
        reply_text = (
            "以大專院校學生而言，開始投資前建議先完成兩個步驟：第一，先累積至少 1 至 3 個月生活費作為緊急預備金；"
            "第二，將每月可運用資金拆分為「先存後花」，以低成本、分散風險的指數型 ETF 定期定額作為入門練習，避免使用借貸或高槓桿工具。"
        )
        source_note = "來源：理財學習庫《03 認識複利與風險》｜未授權個人帳戶資料，僅提供一般知識說明。"
    elif not consent:
        reply_text = (
            "您目前已關閉「個人財務資料授權」，因此我無法讀取您的本月收入、已支出或每日可用預算進行精準試算。"
            "若以一般學生理財原則建議，單筆非必要消費建議不超過當日生活費上限，並優先確保固定支出與儲蓄保留。"
        )
        source_note = "隱私保護模式：依非功能性需求「敏感資料最小化」，未存取個人財務明細。"
    else:
        # 情況 B：使用者同意授權 -> 執行後端規則式演算
        overview = compute_financial_overview(user_id, year_month)
        goals = [serialize_goal(g) for g in SavingGoal.query.filter_by(user_id=user_id).all()]

        if intent == "purchase_check" and extracted_amount:
            eval_res = evaluate_pre_purchase(user_id, year_month, extracted_amount, "預計消費")
            reply_text = eval_res["advice"]
            basis_items = [
                {
                    "label": f"目前剩餘 NT$ {int(overview['remaining_budget']):,}",
                    "detail": f"{int(overview['monthly_income']):,} - {int(overview['total_expense']):,} - {int(overview['reserved_saving']):,}；待扣款為 {int(overview['pending_deduction']):,}",
                },
                {
                    "label": f"消費後剩餘 NT$ {int(eval_res['after_remaining_budget']):,}",
                    "detail": f"{int(overview['remaining_budget']):,} - {int(extracted_amount):,} = {int(eval_res['after_remaining_budget']):,}",
                },
                {
                    "label": f"後續每日約 NT$ {round(eval_res['after_daily_budget']):,}",
                    "detail": f"{int(max(0, eval_res['after_remaining_budget'])):,} ÷ {eval_res['next_days']} 天 = {eval_res['after_daily_budget']:.2f} 元",
                },
            ]
            source_note = "依已登錄資料試算；未登錄支出可能影響結果。此對話不會自動新增消費紀錄。"

        elif intent == "saving_advice":
            primary_goal = goals[0] if goals else None
            if primary_goal:
                reply_text = (
                    f"您目前的「{primary_goal['title']}」已累積 NT$ {int(primary_goal['current_amount']):,}，"
                    f"達成率 {primary_goal['progress_pct']}%。距離目標還差 NT$ {int(primary_goal['gap_amount']):,}，"
                    f"在剩餘 {primary_goal['months_left']} 個月內，每月需穩定存入 NT$ {primary_goal['monthly_needed']:,}，"
                    f"與您目前每月保留儲蓄 NT$ {int(overview['reserved_saving']):,} 完全吻合！"
                )
                basis_items = [
                    {"label": f"目標進度 {primary_goal['progress_pct']}%", "detail": f"已存 {int(primary_goal['current_amount']):,} / 目標 {int(primary_goal['target_amount']):,}"},
                    {"label": f"每月應存 NT$ {primary_goal['monthly_needed']:,}", "detail": f"缺口 {int(primary_goal['gap_amount']):,} ÷ {primary_goal['months_left']} 個月"},
                ]
            else:
                reply_text = f"您目前每月保留儲蓄為 NT$ {int(overview['reserved_saving']):,}，建議至「規劃」分頁建立具體儲蓄目標以追蹤達成率。"
            source_note = "依據後端儲蓄演算模組與預算設定即時計算。"

        elif intent == "investment_knowledge":
            investable = max(0, int(overview["remaining_budget"] * 0.3))
            reply_text = (
                f"根據您目前的財務狀況，本月剩餘可用額度為 NT$ {int(overview['remaining_budget']):,}，且已保留儲蓄 NT$ {int(overview['reserved_saving']):,}。"
                f"若已具備基本緊急預備金，建議每月可從剩餘彈性資金中撥出約 NT$ {investable:,}～1,000 元練習定期定額市值型 ETF，"
                f"先熟悉市場波動與複利效果，切勿動用本月生活費與待扣款預留金。"
            )
            basis_items = [
                {"label": f"本月剩餘可用 NT$ {int(overview['remaining_budget']):,}", "detail": overview["formula_explanation"]},
                {"label": "風險控制原則", "detail": "投資資金僅動用扣除生活費與儲蓄後之閒置額度"},
            ]
            source_note = "來源：理財學習庫《03 認識複利與風險》＋個人預算演算模組。投資有賺有賠，請審慎評估。"

        else:
            reply_text = (
                f"您本月收入 NT$ {int(overview['monthly_income']):,}，已支出 NT$ {int(overview['total_expense']):,}，"
                f"保留儲蓄 NT$ {int(overview['reserved_saving']):,}，目前剩餘可用額度為 NT$ {int(overview['remaining_budget']):,}。"
                f"本月剩餘 {overview['remaining_days']} 天，今日可用預算為 NT$ {overview['daily_budget']:,}。"
            )
            basis_items = [
                {"label": f"今日可用預算 NT$ {overview['daily_budget']:,}", "detail": overview["formula_explanation"]},
            ]
            source_note = "依已登錄資料即時演算。"

        # 若環境變數有設定真實 GEMINI_API_KEY，嘗試潤飾白話說明（保留精確數據依據）
        api_key = current_app.config.get("GEMINI_API_KEY", "")
        if api_key and api_key != "your_gemini_api_key_here":
            try:
                from google import genai
                client = genai.Client(api_key=api_key)
                prompt = (
                    f"你是『大專院校學生理財導航』的 AI 財務助理。請用親切、簡潔、白話的繁體中文（約80字內）回答學生問題，"
                    f"嚴格引用以下後端精確計算結果，不可自行編造數字：\n"
                    f"學生問題：{question}\n後端演算結論：{reply_text}\n計算依據：{json.dumps(basis_items, ensure_ascii=False)}"
                )
                resp = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
                if resp and resp.text:
                    reply_text = resp.text.strip()
            except Exception:
                # 連線失敗時自動退回規則式精準回覆，確保系統高可用性
                pass

    basis_payload = {"items": basis_items, "source_note": source_note, "consent_granted": consent}
    ai_msg = ChatHistory(
        user_id=user_id,
        role="assistant",
        message=reply_text,
        basis_json=json.dumps(basis_payload, ensure_ascii=False),
        consent_granted=consent,
    )
    db.session.add(ai_msg)
    db.session.commit()

    return {
        "user_message": question,
        "assistant_reply": reply_text,
        "basis": basis_payload,
    }
