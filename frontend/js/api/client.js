/**
 * API 通訊模組
 * 優先呼叫 Python Flask RESTful API (/api/*)；
 * 若使用者未啟動後端而直接以靜態網頁開啟，自動無縫切換為內建離線模擬引擎，確保隨時可互動展示。
 */

const STORAGE_KEY = "student_finance_offline_v1";

function getDefaultOfflineState() {
  return {
    income: 12000,
    saving: 2000,
    days: 10,
    consent: true,
    transactions: [
      { tx_id: 1, title: "午餐", amount: 120, tx_type: "expense", category: "飲食", category_color: "#15803D", payment_method: "現金", tx_date: "2026-12-20", status: "confirmed" },
      { tx_id: 2, title: "公車", amount: 30, tx_type: "expense", category: "交通", category_color: "#0284C7", payment_method: "電子票證", tx_date: "2026-12-20", status: "confirmed" },
      { tx_id: 3, title: "便利商店", amount: 85, tx_type: "expense", category: "飲食", category_color: "#15803D", payment_method: "電子票證", tx_date: "2026-12-20", status: "pending_review" },
      { tx_id: 4, title: "本月日常餐飲彙整", amount: 3995, tx_type: "expense", category: "飲食", category_color: "#15803D", payment_method: "行動支付", tx_date: "2026-12-15", status: "confirmed" },
      { tx_id: 5, title: "通勤月票與車資彙整", amount: 1370, tx_type: "expense", category: "交通", category_color: "#0284C7", payment_method: "電子票證", tx_date: "2026-12-15", status: "confirmed" },
      { tx_id: 6, title: "生活日用品與雜支彙整", amount: 1400, tx_type: "expense", category: "其他", category_color: "#64748B", payment_method: "現金", tx_date: "2026-12-15", status: "confirmed" }
    ],
    recurring: [
      { recurring_id: 1, title: "Spotify 學生方案", amount: 75, category: "娛樂", billing_day: 25, is_reserved: false },
      { recurring_id: 2, title: "雲端筆記與 AI 工具訂閱", amount: 150, category: "學習", billing_day: 28, is_reserved: false }
    ],
    goals: [
      { goal_id: 1, title: "旅遊基金", target_amount: 12000, current_amount: 6000, months_left: 3 }
    ],
    units: [
      { content_id: 1, unit_code: "01", level: "beginner", title: "預算怎麼分配？", duration_minutes: 3, is_completed: true, summary: "學會學生族動態日額分配法，告別月底吃土。", body_markdown: "將收入先扣除固定支出與儲蓄，再除以本月剩餘天數，即可取得今日可用預算。", quiz_question: "剩餘可用 3,000 元、剩餘 10 天，今日可用預算為多少？", quiz_options: ["NT$ 150", "NT$ 300", "NT$ 600"], quiz_answer_idx: 1, source_reference: "金管會《大專生金融基礎教育手冊》" },
      { content_id: 2, unit_code: "02", level: "beginner", title: "先存錢，再消費", duration_minutes: 4, is_completed: true, summary: "每月領到生活費先鎖定儲蓄目標。", body_markdown: "採「收入 − 儲蓄 = 可用支出」順序，穩定累積旅遊或進修基金。", quiz_question: "何者符合先存後花原則？", quiz_options: ["收入 − 支出 = 儲蓄", "收入 − 儲蓄 = 可用支出", "月底剩多少算多少"], quiz_answer_idx: 1, source_reference: "證交所《年輕族群理財入門指南》" },
      { content_id: 3, unit_code: "03", level: "beginner", title: "認識複利與風險", duration_minutes: 5, is_completed: false, summary: "理解時間複利威力與風險對等原則。", body_markdown: "複利讓利息再滾入本金生息，時間越長效果越強；投資前應先預留緊急預備金。", quiz_question: "關於複利與風險何者正確？", quiz_options: ["高報酬一定零風險", "時間越長複利效果越明顯", "可用生活費短線投機"], quiz_answer_idx: 1, source_reference: "投信投顧公會" },
      { content_id: 4, unit_code: "04", level: "advanced", title: "緊急預備金與信用觀念", duration_minutes: 4, is_completed: false, summary: "建立生活費防護網，遠離循環利息。", body_markdown: "預備金應放於高流動性活存帳戶，信用卡帳單務必全額繳清。", quiz_question: "緊急預備金適合放在哪裡？", quiz_options: ["高波動投機商品", "高流動性銀行活存", "鎖死十年保單"], quiz_answer_idx: 1, source_reference: "金管會銀行局" },
      { content_id: 5, unit_code: "05", level: "advanced", title: "ETF 與定期定額入門", duration_minutes: 5, is_completed: false, summary: "透過一籃子指數股票分散風險。", body_markdown: "定期定額能在市場波動時平均買進成本，適合資金有限的大專院校學生。", quiz_question: "定期定額主要優點為何？", quiz_options: ["保證每月獲利", "分散風險並平均成本", "不需任何本金"], quiz_answer_idx: 1, source_reference: "臺灣證券交易所" },
      { content_id: 6, unit_code: "06", level: "advanced", title: "資產配置與風險指標", duration_minutes: 6, is_completed: false, summary: "降低單一市場震盪對整體資產的衝擊。", body_markdown: "透過不同資產類別配置，平衡報酬與波動度。", quiz_question: "資產配置目的為何？", quiz_options: ["全壓單一熱門股", "降低單一市場波動衝擊", "增加手續費"], quiz_answer_idx: 1, source_reference: "投信投顧公會" }
    ],
    messages: [
      { role: "user", message: "今天可以花600元吃火鍋嗎？" },
      {
        role: "assistant",
        message: "今日預算為 300 元。若花費 600 元，將超出今日額度 300 元。仍在本月可用預算內，但會降低接下來 9 天的每日額度。",
        basis: {
          consent_granted: true,
          items: [
            { label: "目前剩餘 NT$ 3,000", detail: "12,000 - 7,000 - 2,000；待扣款為 0" },
            { label: "消費後剩餘 NT$ 2,400", detail: "3,000 - 600 = 2,400" },
            { label: "後續每日約 NT$ 267", detail: "2,400 ÷ 9 天 = 266.67 元" }
          ],
          source_note: "依已登錄資料試算；未登錄支出可能影響結果。此對話不會自動新增消費紀錄。"
        }
      }
    ]
  };
}

class ApiClient {
  constructor() {
    this.online = false;
  }

  async init() {
    try {
      const res = await fetch("/api/overview");
      if (res.ok) {
        this.online = true;
        return true;
      }
    } catch (_) {
      this.online = false;
    }
    if (!localStorage.getItem(STORAGE_KEY)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(getDefaultOfflineState()));
    }
    return false;
  }

  _loadLocal() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || getDefaultOfflineState();
  }

  _saveLocal(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  async getOverview() {
    if (this.online) {
      return (await fetch("/api/overview")).json();
    }
    const s = this._loadLocal();
    const totalExpense = s.transactions.filter(t => t.tx_type === "expense").reduce((a, b) => a + b.amount, 0);
    const pendingDeduction = s.recurring.filter(r => r.is_reserved).reduce((a, b) => a + b.amount, 0);
    const remainingBudget = s.income - totalExpense - pendingDeduction - s.saving;
    const dailyBudget = Math.round(Math.max(0, remainingBudget) / Math.max(1, s.days));

    const map = {};
    s.transactions.filter(t => t.tx_type === "expense").forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    const colors = { 飲食: "#15803D", 交通: "#0284C7", 學習: "#7C3AED", 娛樂: "#D97706", 其他: "#64748B" };
    const category_breakdown = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({
        category,
        amount,
        color: colors[category] || "#64748B",
        percentage: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
      }));

    const alerts = [];
    if (remainingBudget < 0) {
      alerts.push({ level: "danger", message: `本月可用額度已透支 NT$ ${Math.abs(remainingBudget).toLocaleString()}！` });
    }
    const pendingCount = s.transactions.filter(t => t.status === "pending_review").length;
    if (pendingCount > 0) {
      alerts.push({ level: "info", message: `尚有 ${pendingCount} 筆自動分類消費待確認。` });
    }

    return {
      monthly_income: s.income,
      base_income: s.income,
      total_expense: totalExpense,
      pending_deduction: pendingDeduction,
      reserved_saving: s.saving,
      remaining_budget: remainingBudget,
      remaining_days: s.days,
      daily_budget: dailyBudget,
      formula_explanation: `NT$ ${s.income.toLocaleString()} − NT$ ${totalExpense.toLocaleString()} − NT$ ${pendingDeduction.toLocaleString()} − NT$ ${s.saving.toLocaleString()} = NT$ ${remainingBudget.toLocaleString()}；除以 ${s.days} 天 = 每日 NT$ ${dailyBudget.toLocaleString()}`,
      category_breakdown,
      alerts
    };
  }

  async evaluatePurchase(amount, item_name) {
    if (this.online) {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, item_name })
      });
      return res.json();
    }
    const ov = await this.getOverview();
    const afterRemaining = ov.remaining_budget - amount;
    const nextDays = Math.max(1, ov.remaining_days - 1);
    const afterDaily = Number((Math.max(0, afterRemaining) / nextDays).toFixed(2));
    const exceedsDaily = amount > ov.daily_budget;
    return {
      item_name,
      planned_amount: amount,
      status: amount > ov.remaining_budget ? "exceeds_monthly" : (exceedsDaily ? "exceeds_daily" : "within_budget"),
      current_daily_budget: ov.daily_budget,
      after_remaining_budget: afterRemaining,
      after_daily_budget: afterDaily,
      next_days: nextDays,
      advice: exceedsDaily
        ? `今日預算為 NT$ ${ov.daily_budget}。若花費 NT$ ${amount}，將超出今日額度 NT$ ${amount - ov.daily_budget}，後續 ${nextDays} 天每日額度降至約 NT$ ${Math.round(afterDaily)}。`
        : `符合今日預算！消費後本月剩餘 NT$ ${afterRemaining.toLocaleString()}，後續每日約 NT$ ${Math.round(afterDaily)}。`
    };
  }

  async getTransactions() {
    if (this.online) return (await fetch("/api/transactions")).json();
    return this._loadLocal().transactions;
  }

  async addTransaction(payload) {
    if (this.online) {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "新增失敗");
      return data;
    }
    const s = this._loadLocal();
    const isAmbiguous = ["便利商店", "7-11", "全家"].some(k => payload.title.includes(k));
    const cat = payload.category && payload.category !== "自動分類"
      ? payload.category
      : (payload.title.includes("公車") || payload.title.includes("高鐵") ? "交通" : "飲食");
    const newTx = {
      tx_id: Date.now(),
      title: payload.title,
      amount: Number(payload.amount),
      tx_type: "expense",
      category: cat,
      payment_method: payload.payment_method || "現金",
      tx_date: payload.tx_date || "2026-12-21",
      status: payload.category && payload.category !== "自動分類" ? "confirmed" : (isAmbiguous ? "pending_review" : "confirmed")
    };
    s.transactions.unshift(newTx);
    this._saveLocal(s);
    return newTx;
  }

  async updateTransaction(tx_id, patch) {
    if (this.online) {
      return (await fetch(`/api/transactions/${tx_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      })).json();
    }
    const s = this._loadLocal();
    const item = s.transactions.find(t => t.tx_id === tx_id);
    if (item) Object.assign(item, patch);
    this._saveLocal(s);
    return item;
  }

  async deleteTransaction(tx_id) {
    if (this.online) {
      return (await fetch(`/api/transactions/${tx_id}`, { method: "DELETE" })).json();
    }
    const s = this._loadLocal();
    s.transactions = s.transactions.filter(t => t.tx_id !== tx_id);
    this._saveLocal(s);
  }

  async importCsv(csv_text) {
    if (this.online) {
      return (await fetch("/api/transactions/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv_text })
      })).json();
    }
    const lines = csv_text.trim().split(/\r?\n/).slice(1);
    let count = 0;
    for (const line of lines) {
      const [tx_date, title, amount, payment_method] = line.split(",");
      if (title && Number(amount) > 0) {
        await this.addTransaction({ tx_date, title, amount: Number(amount), payment_method });
        count++;
      }
    }
    return { imported_count: count, skipped_count: 0 };
  }

  async getRecurring() {
    if (this.online) return (await fetch("/api/recurring")).json();
    return this._loadLocal().recurring;
  }

  async toggleRecurring(id) {
    if (this.online) {
      return (await fetch(`/api/recurring/${id}/toggle`, { method: "PATCH" })).json();
    }
    const s = this._loadLocal();
    const r = s.recurring.find(x => x.recurring_id === id);
    if (r) r.is_reserved = !r.is_reserved;
    this._saveLocal(s);
    return r;
  }

  async addRecurring(payload) {
    if (this.online) {
      return (await fetch("/api/recurring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })).json();
    }
    const s = this._loadLocal();
    s.recurring.push({ recurring_id: Date.now(), ...payload, is_reserved: true });
    this._saveLocal(s);
  }

  async updateBudget(payload) {
    if (this.online) {
      return (await fetch("/api/budget", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })).json();
    }
    const s = this._loadLocal();
    if (payload.monthly_income !== undefined) s.income = Number(payload.monthly_income);
    if (payload.reserved_saving !== undefined) s.saving = Number(payload.reserved_saving);
    if (payload.remaining_days !== undefined) s.days = Math.max(1, Number(payload.remaining_days));
    this._saveLocal(s);
    return this.getOverview();
  }

  async getGoals() {
    if (this.online) return (await fetch("/api/goals")).json();
    const s = this._loadLocal();
    return s.goals.map(g => {
      const gap = Math.max(0, g.target_amount - g.current_amount);
      return {
        ...g,
        gap_amount: gap,
        progress_pct: Math.min(100, Math.round((g.current_amount / g.target_amount) * 100)),
        monthly_needed: Math.round(gap / Math.max(1, g.months_left))
      };
    });
  }

  async createGoal(payload) {
    if (this.online) {
      return (await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })).json();
    }
    const s = this._loadLocal();
    s.goals.push({ goal_id: Date.now(), ...payload });
    this._saveLocal(s);
  }

  async depositGoal(goal_id, amount) {
    if (this.online) {
      return (await fetch(`/api/goals/${goal_id}/deposit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount })
      })).json();
    }
    const s = this._loadLocal();
    const g = s.goals.find(x => x.goal_id === goal_id);
    if (g) g.current_amount += Number(amount);
    this._saveLocal(s);
  }

  async getLearning(level = "") {
    if (this.online) {
      const q = level ? `?level=${encodeURIComponent(level)}` : "";
      return (await fetch(`/api/learning${q}`)).json();
    }
    const s = this._loadLocal();
    const completed_count = s.units.filter(u => u.is_completed).length;
    return {
      completed_count,
      total_count: s.units.length,
      units: level ? s.units.filter(u => u.level === level) : s.units
    };
  }

  async completeLearning(content_id) {
    if (this.online) {
      return (await fetch(`/api/learning/${content_id}/complete`, { method: "POST" })).json();
    }
    const s = this._loadLocal();
    const u = s.units.find(x => x.content_id === content_id);
    if (u) u.is_completed = true;
    this._saveLocal(s);
  }

  async simulateReturn(payload) {
    if (this.online) {
      return (await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })).json();
    }
    const months = payload.years * 12;
    const r = (payload.annual_rate_pct / 100) / 12;
    let bal = Number(payload.initial_principal);
    let inv = bal;
    for (let m = 1; m <= months; m++) {
      bal = bal * (1 + r) + Number(payload.monthly_contribution);
      inv += Number(payload.monthly_contribution);
    }
    return {
      total_invested: Math.round(inv),
      future_value: Math.round(bal),
      estimated_profit: Math.round(bal - inv),
      risk_disclaimer: "試算結果僅為固定假設報酬率模型，實際市場具波動風險。"
    };
  }

  async getAiHistory() {
    if (this.online) return (await fetch("/api/ai/history")).json();
    const s = this._loadLocal();
    return { consent: s.consent, messages: s.messages };
  }

  async setAiConsent(consent) {
    if (this.online) {
      return (await fetch("/api/ai/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent })
      })).json();
    }
    const s = this._loadLocal();
    s.consent = consent;
    this._saveLocal(s);
    return { consent };
  }

  async sendAiQuestion(question) {
    if (this.online) {
      return (await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      })).json();
    }
    const s = this._loadLocal();
    s.messages.push({ role: "user", message: question });
    const match = question.match(/(\d+)/);
    const amt = match ? Number(match[1]) : null;
    let reply = "";
    let basis = { consent_granted: s.consent, items: [], source_note: "" };

    if (!s.consent) {
      reply = "您目前已關閉個人財務資料授權，僅提供一般學生理財建議：消費前請先確認不影響本月固定支出與儲蓄保留。";
      basis.source_note = "隱私保護模式：未存取個人財務明細。";
    } else if (amt) {
      const ev = await this.evaluatePurchase(amt, "預計消費");
      reply = ev.advice;
      basis.items = [
        { label: `消費後剩餘 NT$ ${ev.after_remaining_budget.toLocaleString()}`, detail: `扣除預計消費 NT$ ${amt}` },
        { label: `後續每日約 NT$ ${Math.round(ev.after_daily_budget)}`, detail: `剩餘 ${ev.next_days} 天平均分配` }
      ];
      basis.source_note = "依已登錄資料試算；此對話不會自動新增消費紀錄。";
    } else {
      const ov = await this.getOverview();
      reply = `您本月剩餘可用額度 NT$ ${ov.remaining_budget.toLocaleString()}，剩餘 ${ov.remaining_days} 天，今日可用預算為 NT$ ${ov.daily_budget}。`;
      basis.items = [{ label: `今日可用預算 NT$ ${ov.daily_budget}`, detail: ov.formula_explanation }];
      basis.source_note = "依已登錄資料即時演算。";
    }

    s.messages.push({ role: "assistant", message: reply, basis });
    this._saveLocal(s);
    return { assistant_reply: reply, basis };
  }
}

export const api = new ApiClient();
