"""
金融科技與 AI — 大專院校學生理財導航 (Python Flask 後端主程式)
負責整合 RESTful API 路由、SQLite/SQLAlchemy 資料層與前端 PWA 靜態檔案服務。
"""
import os
import json
from flask import Flask, send_from_directory
from flask_cors import CORS

from config import Config
from models import db
from models.schema_models import (
    User, Category, Transaction, RecurringExpense,
    Budget, SavingGoal, LearningContent, ChatHistory
)
from routes.overview_routes import overview_bp
from routes.ledger_routes import ledger_bp
from routes.planning_routes import planning_bp
from routes.learning_routes import learning_bp
from routes.ai_routes import ai_bp

FRONTEND_FOLDER = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))


def seed_initial_data():
    """載入企劃書第 6 頁之 12 月示意情境預設資料"""
    if User.query.first():
        return

    user = User(
        student_id="M1561102",
        name="柯卓見",
        email="student@ncue.edu.tw",
        school="國立彰化師範大學 資管系所",
        ai_data_consent=True,
    )
    db.session.add(user)
    db.session.flush()

    categories_data = [
        ("飲食", "#15803D", "早餐,午餐,晚餐,便當,火鍋,飲料,咖啡,便利商店"),
        ("交通", "#0284C7", "公車,捷運,高鐵,台鐵,悠遊卡"),
        ("學習", "#7C3AED", "影印,書籍,文具,課程"),
        ("娛樂", "#D97706", "電影,Spotify,Netflix,遊戲"),
        ("其他", "#64748B", "雜支,生活用品"),
    ]
    cat_map = {}
    for name, color, kws in categories_data:
        c = Category(name=name, color_hex=color, keywords=kws)
        db.session.add(c)
        db.session.flush()
        cat_map[name] = c.category_id

    # 本月預算設定 (企劃書 p.6：收入 12,000、保留儲蓄 2,000、剩餘 10 天)
    budget = Budget(
        user_id=user.user_id,
        year_month="2026-12",
        monthly_income=12000.0,
        reserved_saving=2000.0,
        remaining_days=10,
    )
    db.session.add(budget)

    # 12 月消費明細 (總計 NT$ 7,000：飲食 4,200 [60%]、交通 1,400 [20%]、其他 1,400 [20%])
    tx_seed = [
        ("午餐", 120, "飲食", "現金", "2026-12-20", "confirmed", "manual"),
        ("公車", 30, "交通", "電子票證", "2026-12-20", "confirmed", "manual"),
        ("便利商店", 85, "飲食", "電子票證", "2026-12-20", "pending_review", "invoice"),
        ("本月日常餐飲彙整", 3995, "飲食", "行動支付", "2026-12-15", "confirmed", "csv_import"),
        ("通勤月票與車資彙整", 1370, "交通", "電子票證", "2026-12-15", "confirmed", "csv_import"),
        ("生活日用品與雜支彙整", 1400, "其他", "現金", "2026-12-15", "confirmed", "csv_import"),
    ]
    for title, amt, cat_name, pay, d_str, status, src in tx_seed:
        db.session.add(Transaction(
            user_id=user.user_id,
            category_id=cat_map[cat_name],
            tx_type="expense",
            title=title,
            amount=amt,
            payment_method=pay,
            tx_date=d_str,
            status=status,
            source=src,
        ))

    # 訂閱及週期性支出 (預設未勾選預留，使待扣款預留為 NT$ 0，勾選後即動態扣減可用額度)
    db.session.add(RecurringExpense(
        user_id=user.user_id,
        category_id=cat_map["娛樂"],
        title="Spotify 學生方案",
        amount=75,
        billing_day=25,
        is_reserved=False,
    ))
    db.session.add(RecurringExpense(
        user_id=user.user_id,
        category_id=cat_map["學習"],
        title="雲端筆記與 AI 工具訂閱",
        amount=150,
        billing_day=28,
        is_reserved=False,
    ))

    # 儲蓄目標 (企劃書 p.6：旅遊基金 已存 6,000 / 目標 12,000 / 剩餘 3 個月)
    db.session.add(SavingGoal(
        user_id=user.user_id,
        title="旅遊基金",
        target_amount=12000.0,
        current_amount=6000.0,
        months_left=3,
    ))

    # 理財學習 6 個單元 (企劃書 p.6：目前進度 2/6 單元)
    units = [
        (
            "01", "beginner", "預算怎麼分配？", 3, True,
            "學會學生族最實用的 50/30/20 與動態日額分配法，告別月底吃土。",
            "大專院校學生的生活費與打工收入通常固定，建議先扣除「固定支出」與「目標儲蓄」，再將剩餘可用額度除以本月剩餘天數，就能得到每天安心花費的上限。",
            "如果本月剩餘可用額度為 3,000 元，距離月底還有 10 天，今日可用預算應為多少？",
            ["NT$ 150", "NT$ 300", "NT$ 600"], 1,
            "金融監督管理委員會《大專生金融基礎教育手冊》"
        ),
        (
            "02", "beginner", "先存錢，再消費", 4, True,
            "改變「有剩才存」的習慣，每月一領到生活費就先鎖定儲蓄目標。",
            "「收入 − 儲蓄 = 支出」是累積第一桶金的核心公式。即使每月只保留 1,500～2,000 元，搭配自動轉帳或獨立子帳戶，也能穩定達成旅遊或進修基金目標。",
            "下列哪一個公式最符合「先存錢，再消費」的理財原則？",
            ["收入 − 支出 = 儲蓄", "收入 − 儲蓄 = 可用支出", "想買就買，月底再算"], 1,
            "臺灣證券交易所《年輕族群理財入門指南》"
        ),
        (
            "03", "beginner", "認識複利與風險", 5, False,
            "理解時間複利的威力，以及報酬率與波動風險之間的對等關係。",
            "複利是指將每期獲得的利息或報酬再投入本金生息，時間越長效果越顯著。但高預期報酬往往伴隨高價格波動，投資前應評估自身風險承受度並預留緊急預備金。",
            "關於複利與投資風險，下列敘述何者正確？",
            ["高報酬一定零風險", "時間越長，複利累積效果越明顯", "可以把下個月房租拿去短線投機"], 1,
            "中華民國證券投資信託暨顧問商業同業公會"
        ),
        (
            "04", "advanced", "緊急預備金與信用觀念", 4, False,
            "建立 3 個月生活費防護網，並認識信用卡循環利息與先買後付陷阱。",
            "緊急預備金應存放在高流動性、低風險的活存帳戶，用以應對突發醫療或筆電維修。使用信用卡或 BNPL（先買後付）務必全額繳清，避免高達 10%～15% 的循環利息侵蝕本金。",
            "學生時期建立的緊急預備金最適合放在哪裡？",
            ["高波動加密貨幣", "高流動性銀行活存帳戶", "鎖死十年的儲蓄險"], 1,
            "金管會銀行局《青年信用與消費金融宣導》"
        ),
        (
            "05", "advanced", "ETF 與定期定額入門", 5, False,
            "不用天天盯盤！認識一籃子股票的 ETF 與微笑曲線定期定額策略。",
            "ETF（指數股票型基金）透過追蹤大盤指數分散單一公司倒閉風險。學生族資金有限，透過每月固定日期投入固定金額（定期定額），能在市場下跌時買到更多單位數，平均持有成本。",
            "定期定額投資 ETF 的主要優點為何？",
            ["保證每個月都賺錢", "分散風險並自動平均買進成本", "不需要任何本金"], 1,
            "臺灣證券交易所《ETF 投資人教育專區》"
        ),
        (
            "06", "advanced", "資產配置與風險指標", 6, False,
            "看懂波動度、夏普值與股債配置，打造適合自己的長期投資組合。",
            "資產配置是將資金分配到不同相關性的資產類別（如股票型 ETF 與債券/現金），當單一市場震盪時能降低整體資產回檔幅度，讓投資計畫更穩健持久。",
            "進行資產配置的主要目的為何？",
            ["把所有錢壓在單一熱門股", "降低單一市場波動對整體資產的衝擊", "增加每日交易手續費"], 1,
            "投信投顧公會《資產配置與風險管理》"
        ),
    ]
    for code, lvl, title, dur, done, summ, body, q, opts, ans, ref in units:
        db.session.add(LearningContent(
            unit_code=code,
            level=lvl,
            title=title,
            duration_minutes=dur,
            summary=summ,
            body_markdown=body,
            quiz_question=q,
            quiz_options=json.dumps(opts, ensure_ascii=False),
            quiz_answer_idx=ans,
            source_reference=ref,
            is_completed=done,
        ))

    # 預設示範 AI 對話 (企劃書 p.6：今天可以花600元吃火鍋嗎？)
    db.session.add(ChatHistory(
        user_id=user.user_id,
        role="user",
        message="今天可以花600元吃火鍋嗎？",
        consent_granted=True,
    ))
    demo_basis = {
        "consent_granted": True,
        "items": [
            {"label": "目前剩餘 NT$ 3,000", "detail": "12,000 - 7,000 - 2,000；待扣款為 0"},
            {"label": "消費後剩餘 NT$ 2,400", "detail": "3,000 - 600 = 2,400"},
            {"label": "後續每日約 NT$ 267", "detail": "2,400 ÷ 9 天 = 266.67 元"},
        ],
        "source_note": "依已登錄資料試算；未登錄支出可能影響結果。此對話不會自動新增消費紀錄。",
    }
    db.session.add(ChatHistory(
        user_id=user.user_id,
        role="assistant",
        message="今日預算為 300 元。若花費 600 元，將超出今日額度 300 元。仍在本月可用預算內，但會降低接下來 9 天的每日額度。",
        basis_json=json.dumps(demo_basis, ensure_ascii=False),
        consent_granted=True,
    ))

    db.session.commit()


def create_app():
    app = Flask(__name__, static_folder=FRONTEND_FOLDER, static_url_path="")
    app.config.from_object(Config)
    CORS(app)
    db.init_app(app)

    # 註冊五大功能模組 API 藍圖
    app.register_blueprint(overview_bp)
    app.register_blueprint(ledger_bp)
    app.register_blueprint(planning_bp)
    app.register_blueprint(learning_bp)
    app.register_blueprint(ai_bp)

    with app.app_context():
        db.create_all()
        seed_initial_data()

    @app.route("/")
    def serve_index():
        return send_from_directory(FRONTEND_FOLDER, "index.html")

    return app


if __name__ == "__main__":
    application = create_app()
    print("============================================================")
    print(" 學生理財導航系統已啟動！請開啟瀏覽器：http://127.0.0.1:5000")
    print("============================================================")
    application.run(host="127.0.0.1", port=5000, debug=True)
