/**
 * [02 記帳] 智慧記帳模組 (對應企劃書 p.6, p.8 & p.16 任務一智慧記帳流程)
 */
import { api } from "../api/client.js";
import { formatCurrency, escapeHtml } from "../utils/formatter.js";

const SAMPLE_CSV = `日期,項目,金額,付款方式
2026-12-21,學餐滷肉飯套餐,95,LINE Pay
2026-12-21,高鐵學生優惠票,280,信用卡`;

export async function renderLedgerPage(container, appCtx) {
  const [ov, txs, recurring] = await Promise.all([
    api.getOverview(),
    api.getTransactions(),
    api.getRecurring()
  ]);

  container.innerHTML = `
    <!-- 本月累積支出摘要 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">本月累積支出</span>
        <span style="font-size:12px; color:var(--text-subtle);">待扣款預留：${formatCurrency(ov.pending_deduction)}</span>
      </div>
      <div style="font-size:28px; font-weight:800; color:var(--primary);">${formatCurrency(ov.total_expense)}</div>
    </section>

    <!-- 手動快速記帳表單 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">✍️ 快速記一筆</span>
        <button id="btn-open-csv" class="btn btn-secondary btn-sm">📥 CSV 批次匯入</button>
      </div>
      <div class="form-row">
        <label>消費項目</label>
        <input id="tx-title" class="input" type="text" placeholder="例如：午餐、公車、便利商店..." />
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div class="form-row">
          <label>金額 (NT$)</label>
          <input id="tx-amount" class="input" type="number" placeholder="120" />
        </div>
        <div class="form-row">
          <label>消費分類</label>
          <select id="tx-category" class="select">
            <option value="自動分類">✨ 系統自動分類</option>
            <option value="飲食">飲食</option>
            <option value="交通">交通</option>
            <option value="學習">學習</option>
            <option value="娛樂">娛樂</option>
            <option value="其他">其他</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <label>付款方式</label>
        <select id="tx-payment" class="select">
          <option value="現金">現金</option>
          <option value="電子票證">電子票證（悠遊卡/一卡通）</option>
          <option value="行動支付">行動支付（LINE Pay / 街口）</option>
          <option value="信用卡">信用卡 / 簽帳金融卡</option>
        </select>
      </div>
      <button id="btn-add-tx" class="btn btn-primary btn-block">儲存消費紀錄並重算預算</button>
    </section>

    <!-- 近期消費明細與自動分類確認 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">📋 消費明細（共 ${txs.length} 筆）</span>
      </div>
      <div>
        ${txs.map(t => `
          <div class="tx-item">
            <div>
              <div style="font-weight:700; font-size:14px;">
                ${escapeHtml(t.title)}
                <span class="tag ${t.status === "confirmed" ? "tag-confirmed" : "tag-pending"}">
                  ${t.status === "confirmed" ? `${escapeHtml(t.category)}・已確認` : `自動分類:${escapeHtml(t.category)}・待確認`}
                </span>
              </div>
              <div style="font-size:12px; color:var(--text-subtle); margin-top:3px;">
                ${escapeHtml(t.tx_date)} ・ ${escapeHtml(t.payment_method)}
              </div>
              ${t.status !== "confirmed" ? `
                <div class="btn-group" style="margin-top:6px;">
                  <button class="btn btn-secondary btn-sm btn-confirm-cat" data-id="${t.tx_id}">✓ 確認分類</button>
                  <button class="btn btn-outline btn-sm btn-edit-cat" data-id="${t.tx_id}" data-cat="${escapeHtml(t.category)}">✎ 修改分類</button>
                </div>
              ` : ""}
            </div>
            <div style="text-align:right;">
              <div style="font-weight:800; font-size:15px;">-${formatCurrency(t.amount)}</div>
              <button class="btn btn-danger btn-sm btn-del-tx" data-id="${t.tx_id}" style="margin-top:4px; padding:2px 7px; font-size:11px;">刪除</button>
            </div>
          </div>
        `).join("")}
      </div>
    </section>

    <!-- 訂閱及週期性支出管理 (F06) -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">🔄 訂閱及週期性支出管理</span>
      </div>
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">
        勾選項目將自動計入「本月待扣款預留」，提前保留預算避免超支。
      </p>
      ${recurring.map(r => `
        <div class="tx-item">
          <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:13.5px;">
            <input type="checkbox" class="chk-recurring" data-id="${r.recurring_id}" ${r.is_reserved ? "checked" : ""} />
            <span><strong>${escapeHtml(r.title)}</strong>（每月 ${r.billing_day} 日）</span>
          </label>
          <span style="font-weight:700;">${formatCurrency(r.amount)}</span>
        </div>
      `).join("")}
    </section>
  `;

  // 綁定新增消費
  document.getElementById("btn-add-tx").addEventListener("click", async () => {
    const title = document.getElementById("tx-title").value.trim();
    const amount = Number(document.getElementById("tx-amount").value);
    const category = document.getElementById("tx-category").value;
    const payment_method = document.getElementById("tx-payment").value;

    try {
      await api.addTransaction({ title, amount, category, payment_method });
      appCtx.showToast("已儲存消費紀錄並重新計算今日預算");
      await appCtx.refreshCurrentTab();
    } catch (err) {
      appCtx.showToast(err.message);
    }
  });

  // 確認自動分類
  container.querySelectorAll(".btn-confirm-cat").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.updateTransaction(Number(btn.dataset.id), { status: "confirmed" });
      appCtx.showToast("已確認消費分類");
      await appCtx.refreshCurrentTab();
    });
  });

  // 修改分類彈窗
  container.querySelectorAll(".btn-edit-cat").forEach(btn => {
    btn.addEventListener("click", () => {
      const txId = Number(btn.dataset.id);
      appCtx.openModal("修正消費分類", `
        <div class="form-row">
          <label>選擇正確分類</label>
          <select id="modal-cat-select" class="select">
            <option value="飲食">飲食</option>
            <option value="交通">交通</option>
            <option value="學習">學習</option>
            <option value="娛樂">娛樂</option>
            <option value="其他">其他</option>
          </select>
        </div>
        <button id="modal-save-cat" class="btn btn-primary btn-block">儲存並標記為已確認</button>
      `);
      document.getElementById("modal-save-cat").addEventListener("click", async () => {
        const newCat = document.getElementById("modal-cat-select").value;
        await api.updateTransaction(txId, { category: newCat, status: "confirmed" });
        appCtx.closeModal();
        appCtx.showToast(`已修改為「${newCat}」`);
        await appCtx.refreshCurrentTab();
      });
    });
  });

  // 刪除消費
  container.querySelectorAll(".btn-del-tx").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.deleteTransaction(Number(btn.dataset.id));
      appCtx.showToast("已刪除該筆消費紀錄");
      await appCtx.refreshCurrentTab();
    });
  });

  // 勾選待扣款預留
  container.querySelectorAll(".chk-recurring").forEach(chk => {
    chk.addEventListener("change", async () => {
      await api.toggleRecurring(Number(chk.dataset.id));
      appCtx.showToast("已更新待扣款預留與可用預算");
      await appCtx.refreshCurrentTab();
    });
  });

  // CSV 批次匯入彈窗
  document.getElementById("btn-open-csv").addEventListener("click", () => {
    appCtx.openModal("消費資料批次匯入 (CSV)", `
      <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:8px;">
        貼上電子發票或行動支付匯出之 CSV 內容，系統將自動檢查重複與自動分類：
      </p>
      <textarea id="csv-input" class="textarea" rows="5">${SAMPLE_CSV}</textarea>
      <button id="btn-exec-csv" class="btn btn-primary btn-block" style="margin-top:10px;">開始匯入並自動分類</button>
    `);
    document.getElementById("btn-exec-csv").addEventListener("click", async () => {
      const csvText = document.getElementById("csv-input").value;
      const res = await api.importCsv(csvText);
      appCtx.closeModal();
      appCtx.showToast(`匯入完成：成功 ${res.imported_count} 筆，略過重複/異常 ${res.skipped_count} 筆`);
      await appCtx.refreshCurrentTab();
    });
  });
}
