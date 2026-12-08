# 金融科技與 AI — 大專院校學生理財導航 (Student Financial Navigator)

本專案依據《金融科技與 AI 大專院校學生理財導航》系統規劃書實作，採**前後端分離**與**模組化資料夾架構**，整合消費紀錄、動態預算演算、儲蓄目標追蹤、分級理財學習與可驗證依據的 AI 財務助理。

## 專案資料夾架構

```text
student-finance-navigator/
├── README.md                          # 專案說明與啟動指南
├── requirements.txt                   # Python 後端相依套件清單
├── .env.example                       # 環境變數設定範本 (LLM API Key / DB URL)
│
├── database/                          # 【資料層】資料庫結構與測試資料
│   ├── schema_sqlserver.sql           # SQL Server 完整 9 張資料表 DDL (企劃書 p.12-13)
│   ├── schema_mysql.sql               # MySQL 完整 9 張資料表 DDL (企劃書 p.14)
│   └── sample_transactions.csv        # CSV 批次匯入測試資料範例 (企劃書 p.16, p.19)
│
├── backend/                           # 【後端應用層 Application Layer - Python Flask】
│   ├── app.py                         # Flask 主程式入口、靜態檔案託管與 12 月示意種子資料
│   ├── config.py                      # 系統組態設定 (資料庫連線、安全與隱私參數)
│   ├── models/                        # ORM 資料模型層 (對應 9 張核心資料表)
│   │   ├── __init__.py
│   │   └── schema_models.py           # Users, Transactions, Categories, Recurring_Expenses, Budgets, Saving_Goals, Saving_Records, Learning_Content, Chat_History
│   ├── modules/                       # 核心業務邏輯與演算法模組 (企劃書 p.14 六大模組)
│   │   ├── __init__.py
│   │   ├── transaction_service.py     # 交易資料處理模組 (CRUD、重複檢查、CSV 解析匯入)
│   │   ├── classifier_service.py      # 消費分類模組 (關鍵字規則自動分類與狀態標記)
│   │   ├── budget_engine.py           # 預算演算模組 (今日可用預算、消費前預算評估試算)
│   │   ├── saving_engine.py           # 儲蓄演算模組 (目標進度、資金缺口與每月應存試算)
│   │   ├── learning_service.py        # 知識檢索模組 (分級理財知識檢索與複利情境模擬)
│   │   └── ai_advisor_service.py      # AI 問答控制模組 (任務三：授權檢查 + 規則演算 + LLM 解讀)
│   └── routes/                        # RESTful API 路由層 (依五大功能模組切分)
│       ├── __init__.py
│       ├── overview_routes.py         # 首頁總覽 & 消費前預算評估 API
│       ├── ledger_routes.py           # 智慧記帳 & CSV 匯入 & 固定支出 API
│       ├── planning_routes.py         # 預算設定 & 儲蓄規劃 API
│       ├── learning_routes.py         # 理財學習 & 複利試算 API
│       └── ai_routes.py               # AI 財務助理問答 & 對話紀錄 API
│
└── frontend/                          # 【前端介面層 Presentation Layer - HTML / CSS / JS / PWA】
    ├── index.html                     # PWA 行動網頁主框架與五大底部導覽列
    ├── manifest.json                  # PWA 設定檔
    ├── css/                           # 樣式表資料夾 (依設計系統與元件拆分)
    │   ├── variables.css              # 主題色票變數 (森林綠 #14532D、圓角、陰影)
    │   ├── layout.css                 # 行動裝置外框、導覽列、彈窗、警示橫幅樣式
    │   └── components.css             # 卡片、進度條、分類長條圖、記帳列、AI 氣泡樣式
    └── js/                            # JavaScript ES6 模組化資料夾
        ├── app.js                     # 前端主控制器與分頁路由
        ├── api/
        │   └── client.js              # API 通訊層 (自動連接 Flask API，支援離線 LocalStorage 備援)
        ├── utils/
        │   └── formatter.js           # 金額格式化 (NT$)、日期計算與安全跳脫工具
        └── pages/                     # 五大功能分頁獨立視圖模組
            ├── overview.js            # [01 首頁] 財務總覽、今日預算、消費分析、消費前預算評估
            ├── ledger.js              # [02 記帳] 智慧記帳、分類確認/修正、CSV 匯入、待扣款管理
            ├── planning.js            # [03 規劃] 旅遊基金等儲蓄目標追蹤、本月預算安排公式
            ├── learning.js            # [04 學習] 入門/進階理財知識卡片、隨堂測驗、複利情境試算
            └── ai_assistant.js        # [05 AI 助理] 個人資料授權開關、透明計算依據與風險來源
```

## 快速啟動方式

### 1. 安裝後端套件
```bash
pip install -r requirements.txt
```

### 2. 啟動 Python Flask 後端與前端網頁
```bash
python backend/app.py
```
啟動後請在瀏覽器開啟：`http://127.0.0.1:5000`（建議使用瀏覽器開發者工具切換為手機檢視模式，體驗最佳行動 PWA 介面）。

### 3. 選用：串接真實 LLM API (Gemini)
複製 `.env.example` 為 `.env` 並填入 `GEMINI_API_KEY`，`backend/modules/ai_advisor_service.py` 即會自動結合後端精確演算數據與 Gemini 生成自然語言解讀；未設定金鑰時則自動使用內建規則式白話引擎，確保離線展示穩定無誤。
