/**
 * [01 首頁] 財務總覽模組 (對應企劃書 p.6, p.9 & p.17 任務二消費前預算評估)
 */
import { api } from "../api/client.js";
import { formatCurrency, escapeHtml } from "../utils/formatter.js";

export async function renderOverviewPage(container, appCtx) {
  const ov = await api.getOverview();

  container.innerHTML = `
    <!-- 今日可用預算主卡片 -->
    <section class="card card-hero">
      <div class="card-title-row">
        <span class="card-title">今日可用預算</span>
        <span style="font-size:12px; opacity:0.9;">本月剩餘 ${ov.remaining_days} 天（含今日）</span>
      </div>
      <div class="hero-amount">${formatCurrency(ov.daily_budget)}</div>
      <div class="formula-box">
        <strong>透明計算依據：</strong><br/>
        ${escapeHtml(ov.formula_explanation)}
      </div>
      <div class="hero-meta">
        <span>本月收入：${formatCurrency(ov.monthly_income)}</span>
        <span>已支出：${formatCurrency(ov.total_expense)}</span>
      </div>
    </section>

    <!-- 任務二：消費前預算評估互動卡片 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">🧮 消費前預算評估（任務二）</span>
      </div>
      <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">
        猶豫要不要買？輸入預計消費金額，立即試算對今日與後續每日額度的影響。
      </p>
      <div style="display:grid; grid-template-columns: 1.2fr 1fr; gap:8px; margin-bottom:10px;">
        <input id="eval-item" class="input" type="text" placeholder="項目（如：吃火鍋）" value="吃火鍋" />
        <input id="eval-amount" class="input" type="number" placeholder="金額 (NT$)" value="600" />
      </div>
      <button id="btn-run-eval" class="btn btn-primary btn-block">試算消費後預算</button>
      <div id="eval-result-box" style="margin-top:10px;"></div>
    </section>

    <!-- 本月消費分析長條圖 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">📊 本月消費分析</span>
        <span style="font-size:12px; color:var(--text-subtle);">總支出 ${formatCurrency(ov.total_expense)}</span>
      </div>
      ${ov.category_breakdown.map(c => `
        <div class="cat-row">
          <div class="cat-row-head">
            <span><strong>${escapeHtml(c.category)}</strong>（${formatCurrency(c.amount)}）</span>
            <span>占總支出 ${c.percentage}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${c.percentage}%; background:${c.color};"></div>
          </div>
        </div>
      `).join("")}
    </section>

    <!-- 快捷操作按鈕 -->
    <div class="btn-group">
      <button id="go-ledger" class="btn btn-secondary" style="flex:1;">＋ 快速記一筆</button>
      <button id="go-ai" class="btn btn-outline" style="flex:1;">🤖 問問 AI 助理</button>
    </div>
  `;

  document.getElementById("go-ledger").addEventListener("click", () => appCtx.switchTab("ledger"));
  document.getElementById("go-ai").addEventListener("click", () => appCtx.switchTab("ai"));

  document.getElementById("btn-run-eval").addEventListener("click", async () => {
    const itemName = document.getElementById("eval-item").value.trim() || "預計消費";
    const amount = Number(document.getElementById("eval-amount").value);
    if (!amount || amount <= 0) {
      appCtx.showToast("請輸入有效的預計消費金額");
      return;
    }

    const res = await api.evaluatePurchase(amount, itemName);
    const box = document.getElementById("eval-result-box");
    const isWarn = res.status !== "within_budget";

    box.innerHTML = `
      <div style="padding:12px; border-radius:10px; background:${isWarn ? "var(--warning-bg)" : "var(--primary-tint)"}; border:1px solid ${isWarn ? "#fcd34d" : "#bbf7d0"};">
        <div style="font-size:13px; font-weight:700; color:${isWarn ? "var(--warning)" : "var(--primary)"}; margin-bottom:4px;">
          ${isWarn ? "⚠️ 超出可用預算提醒" : "✅ 符合可用預算"}
        </div>
        <p style="font-size:12.5px; line-height:1.5; margin-bottom:10px;">${escapeHtml(res.advice)}</p>
        <div class="btn-group">
          <button id="btn-eval-confirm" class="btn btn-primary btn-sm">確認實際消費並記帳</button>
          <button id="btn-eval-cancel" class="btn btn-outline btn-sm">取消試算</button>
        </div>
      </div>
    `;

    document.getElementById("btn-eval-cancel").addEventListener("click", () => {
      box.innerHTML = "";
      appCtx.showToast("已結束試算，未新增消費");
    });

    document.getElementById("btn-eval-confirm").addEventListener("click", async () => {
      await api.addTransaction({ title: itemName, amount, payment_method: "行動支付" });
      appCtx.showToast(`已記帳「${itemName} ${formatCurrency(amount)}」並更新可用預算`);
      await appCtx.refreshCurrentTab();
    });
  });
}
