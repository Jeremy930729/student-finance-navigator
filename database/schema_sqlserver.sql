-- ============================================================================
-- 金融科技與 AI 大專院校學生理財導航 - SQL Server 資料表結構 (對應企劃書 p.12-13)
-- ============================================================================

CREATE TABLE Users (
    user_id INT IDENTITY(1,1) PRIMARY KEY,
    student_id NVARCHAR(20) NOT NULL UNIQUE,
    name NVARCHAR(50) NOT NULL,
    email NVARCHAR(100) NOT NULL UNIQUE,
    school NVARCHAR(100) DEFAULT N'大專院校',
    ai_data_consent BIT DEFAULT 1, -- 是否授權 AI 存取個人財務資料
    created_at DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE Categories (
    category_id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(30) NOT NULL UNIQUE, -- 飲食、交通、娛樂、學習、生活、其他
    color_hex VARCHAR(10) NOT NULL,
    keywords NVARCHAR(MAX) NULL -- 自動分類關鍵字清單 (JSON 或逗號分隔)
);

CREATE TABLE Transactions (
    tx_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL FOREIGN KEY REFERENCES Users(user_id),
    category_id INT NOT NULL FOREIGN KEY REFERENCES Categories(category_id),
    tx_type VARCHAR(10) NOT NULL CHECK (tx_type IN ('expense', 'income')),
    title NVARCHAR(100) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
    payment_method NVARCHAR(30) DEFAULT N'現金',
    tx_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'pending_review')),
    source VARCHAR(20) DEFAULT 'manual' CHECK (source IN ('manual', 'csv_import', 'invoice')),
    created_at DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE Recurring_Expenses (
    recurring_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL FOREIGN KEY REFERENCES Users(user_id),
    category_id INT NOT NULL FOREIGN KEY REFERENCES Categories(category_id),
    title NVARCHAR(100) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
    billing_day INT NOT NULL CHECK (billing_day BETWEEN 1 AND 31),
    is_reserved BIT DEFAULT 0, -- 是否已列入本月待扣款預留
    is_active BIT DEFAULT 1
);

CREATE TABLE Budgets (
    budget_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL FOREIGN KEY REFERENCES Users(user_id),
    year_month VARCHAR(7) NOT NULL, -- 格式: YYYY-MM (例如 2026-12)
    monthly_income DECIMAL(12, 2) NOT NULL DEFAULT 12000,
    reserved_saving DECIMAL(12, 2) NOT NULL DEFAULT 2000,
    remaining_days INT NOT NULL DEFAULT 10,
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT UQ_User_Month UNIQUE (user_id, year_month)
);

CREATE TABLE Saving_Goals (
    goal_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL FOREIGN KEY REFERENCES Users(user_id),
    title NVARCHAR(100) NOT NULL,
    target_amount DECIMAL(12, 2) NOT NULL CHECK (target_amount > 0),
    current_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    months_left INT NOT NULL DEFAULT 3,
    status VARCHAR(20) DEFAULT 'active',
    created_at DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE Saving_Records (
    record_id INT IDENTITY(1,1) PRIMARY KEY,
    goal_id INT NOT NULL FOREIGN KEY REFERENCES Saving_Goals(goal_id),
    amount DECIMAL(12, 2) NOT NULL,
    note NVARCHAR(100) NULL,
    recorded_at DATETIME2 DEFAULT GETDATE()
);

CREATE TABLE Learning_Content (
    content_id INT IDENTITY(1,1) PRIMARY KEY,
    unit_code VARCHAR(10) NOT NULL UNIQUE,
    level VARCHAR(20) NOT NULL CHECK (level IN ('beginner', 'advanced')),
    title NVARCHAR(100) NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 3,
    summary NVARCHAR(500) NOT NULL,
    body_markdown NVARCHAR(MAX) NOT NULL,
    quiz_question NVARCHAR(300) NOT NULL,
    quiz_options NVARCHAR(MAX) NOT NULL, -- JSON 陣列
    quiz_answer_idx INT NOT NULL,
    source_reference NVARCHAR(200) NOT NULL,
    is_completed BIT DEFAULT 0
);

CREATE TABLE Chat_History (
    chat_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL FOREIGN KEY REFERENCES Users(user_id),
    role VARCHAR(15) NOT NULL CHECK (role IN ('user', 'assistant')),
    message NVARCHAR(MAX) NOT NULL,
    basis_json NVARCHAR(MAX) NULL, -- 透明計算依據與資料來源 JSON
    consent_granted BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE()
);
