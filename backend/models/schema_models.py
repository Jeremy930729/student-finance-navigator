from datetime import datetime, date
from . import db


class User(db.Model):
    __tablename__ = "Users"
    user_id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.String(20), unique=True, nullable=False)
    name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    school = db.Column(db.String(100), default="大專院校")
    ai_data_consent = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class Category(db.Model):
    __tablename__ = "Categories"
    category_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(30), unique=True, nullable=False)
    color_hex = db.Column(db.String(10), nullable=False)
    keywords = db.Column(db.Text, nullable=True)


class Transaction(db.Model):
    __tablename__ = "Transactions"
    tx_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("Users.user_id"), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey("Categories.category_id"), nullable=False)
    tx_type = db.Column(db.String(10), nullable=False, default="expense")  # expense | income
    title = db.Column(db.String(100), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(30), default="現金")
    tx_date = db.Column(db.String(10), nullable=False, default=lambda: date.today().isoformat())
    status = db.Column(db.String(20), default="confirmed")  # confirmed | pending_review
    source = db.Column(db.String(20), default="manual")     # manual | csv_import | invoice
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    category = db.relationship("Category", lazy=True)

    def to_dict(self):
        return {
            "tx_id": self.tx_id,
            "title": self.title,
            "amount": self.amount,
            "tx_type": self.tx_type,
            "category": self.category.name if self.category else "其他",
            "category_color": self.category.color_hex if self.category else "#64748B",
            "payment_method": self.payment_method,
            "tx_date": self.tx_date,
            "status": self.status,
            "source": self.source,
        }


class RecurringExpense(db.Model):
    __tablename__ = "Recurring_Expenses"
    recurring_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("Users.user_id"), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey("Categories.category_id"), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    billing_day = db.Column(db.Integer, nullable=False, default=25)
    is_reserved = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)

    category = db.relationship("Category", lazy=True)

    def to_dict(self):
        return {
            "recurring_id": self.recurring_id,
            "title": self.title,
            "amount": self.amount,
            "category": self.category.name if self.category else "其他",
            "billing_day": self.billing_day,
            "is_reserved": self.is_reserved,
            "is_active": self.is_active,
        }


class Budget(db.Model):
    __tablename__ = "Budgets"
    budget_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("Users.user_id"), nullable=False)
    year_month = db.Column(db.String(7), nullable=False)
    monthly_income = db.Column(db.Float, nullable=False, default=12000.0)
    reserved_saving = db.Column(db.Float, nullable=False, default=2000.0)
    remaining_days = db.Column(db.Integer, nullable=False, default=10)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SavingGoal(db.Model):
    __tablename__ = "Saving_Goals"
    goal_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("Users.user_id"), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    target_amount = db.Column(db.Float, nullable=False)
    current_amount = db.Column(db.Float, nullable=False, default=0.0)
    months_left = db.Column(db.Integer, nullable=False, default=3)
    status = db.Column(db.String(20), default="active")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class SavingRecord(db.Model):
    __tablename__ = "Saving_Records"
    record_id = db.Column(db.Integer, primary_key=True)
    goal_id = db.Column(db.Integer, db.ForeignKey("Saving_Goals.goal_id"), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    note = db.Column(db.String(100), nullable=True)
    recorded_at = db.Column(db.DateTime, default=datetime.utcnow)


class LearningContent(db.Model):
    __tablename__ = "Learning_Content"
    content_id = db.Column(db.Integer, primary_key=True)
    unit_code = db.Column(db.String(10), unique=True, nullable=False)
    level = db.Column(db.String(20), nullable=False)  # beginner | advanced
    title = db.Column(db.String(100), nullable=False)
    duration_minutes = db.Column(db.Integer, default=3)
    summary = db.Column(db.String(500), nullable=False)
    body_markdown = db.Column(db.Text, nullable=False)
    quiz_question = db.Column(db.String(300), nullable=False)
    quiz_options = db.Column(db.Text, nullable=False)
    quiz_answer_idx = db.Column(db.Integer, nullable=False)
    source_reference = db.Column(db.String(200), nullable=False)
    is_completed = db.Column(db.Boolean, default=False)


class ChatHistory(db.Model):
    __tablename__ = "Chat_History"
    chat_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("Users.user_id"), nullable=False)
    role = db.Column(db.String(15), nullable=False)  # user | assistant
    message = db.Column(db.Text, nullable=False)
    basis_json = db.Column(db.Text, nullable=True)
    consent_granted = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
