-- ============================================================================
-- 金融科技與 AI 大專院校學生理財導航 - MySQL 資料表結構 (對應企劃書 p.13-14)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS student_finance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE student_finance_db;

CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    school VARCHAR(100) DEFAULT '大專院校',
    ai_data_consent TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE,
    color_hex VARCHAR(10) NOT NULL,
    keywords TEXT NULL
);

CREATE TABLE Transactions (
    tx_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    tx_type ENUM('expense', 'income') NOT NULL,
    title VARCHAR(100) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_method VARCHAR(30) DEFAULT '現金',
    tx_date DATE NOT NULL,
    status ENUM('confirmed', 'pending_review') DEFAULT 'confirmed',
    source ENUM('manual', 'csv_import', 'invoice') DEFAULT 'manual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (category_id) REFERENCES Categories(category_id)
);

CREATE TABLE Recurring_Expenses (
    recurring_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    title VARCHAR(100) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    billing_day INT NOT NULL,
    is_reserved TINYINT(1) DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (category_id) REFERENCES Categories(category_id)
);

CREATE TABLE Budgets (
    budget_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    year_month VARCHAR(7) NOT NULL,
    monthly_income DECIMAL(12, 2) NOT NULL DEFAULT 12000,
    reserved_saving DECIMAL(12, 2) NOT NULL DEFAULT 2000,
    remaining_days INT NOT NULL DEFAULT 10,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_month (user_id, year_month),
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
);

CREATE TABLE Saving_Goals (
    goal_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(100) NOT NULL,
    target_amount DECIMAL(12, 2) NOT NULL,
    current_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    months_left INT NOT NULL DEFAULT 3,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
);

CREATE TABLE Saving_Records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    goal_id INT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    note VARCHAR(100) NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (goal_id) REFERENCES Saving_Goals(goal_id)
);

CREATE TABLE Learning_Content (
    content_id INT AUTO_INCREMENT PRIMARY KEY,
    unit_code VARCHAR(10) NOT NULL UNIQUE,
    level ENUM('beginner', 'advanced') NOT NULL,
    title VARCHAR(100) NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 3,
    summary VARCHAR(500) NOT NULL,
    body_markdown TEXT NOT NULL,
    quiz_question VARCHAR(300) NOT NULL,
    quiz_options JSON NOT NULL,
    quiz_answer_idx INT NOT NULL,
    source_reference VARCHAR(200) NOT NULL,
    is_completed TINYINT(1) DEFAULT 0
);

CREATE TABLE Chat_History (
    chat_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    role ENUM('user', 'assistant') NOT NULL,
    message TEXT NOT NULL,
    basis_json JSON NULL,
    consent_granted TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
);
