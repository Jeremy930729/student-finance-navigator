"""
消費分類模組 (對應企劃書 p.14 Application Layer & p.16 任務一智慧記帳流程)
依店家或消費項目關鍵字進行規則式自動分類，並標記需人工確認之模糊項目。
"""

KEYWORD_RULES = {
    "飲食": ["早餐", "午餐", "晚餐", "便當", "滷肉飯", "火鍋", "飲料", "咖啡", "手搖", "麥當勞", "肯德基", "學餐", "全聯", "超市", "拉麵", "麵"],
    "交通": ["公車", "捷運", "高鐵", "台鐵", "火車", "客運", "加油", "機車", "悠遊卡", "一卡通", "Uber", "計程車", "停車"],
    "學習": ["影印", "書", "講義", "文具", "課程", "報名", "筆記", "列印"],
    "娛樂": ["電影", "KTV", "遊戲", "Spotify", "Netflix", "演唱會", "展覽"],
}

AMBIGUOUS_KEYWORDS = ["便利商店", "7-11", "全家", "萊爾富", "OK超商", "蝦皮", "網購"]


def classify_expense(title: str, explicit_category: str = None):
    """
    回傳 (category_name, status)
    - 若使用者已明確指定分類，狀態為 'confirmed'
    - 若命中模糊通路（如便利商店可能買食物或生活用品），自動分類並標記為 'pending_review'
    - 其餘依關鍵字比對，預設為 '飲食' 或 '其他'
    """
    clean_title = (title or "").strip()
    if explicit_category and explicit_category != "自動分類":
        return explicit_category, "confirmed"

    for kw in AMBIGUOUS_KEYWORDS:
        if kw.lower() in clean_title.lower():
            return "飲食", "pending_review"

    for category, keywords in KEYWORD_RULES.items():
        for kw in keywords:
            if kw.lower() in clean_title.lower():
                return category, "confirmed"

    return "其他", "pending_review"
