/**
 * [03 規劃] 儲蓄與預算規劃模組 (對應企劃書 p.6, p.7 & p.9)
 */
import { api } from "../api/client.js";
import { formatCurrency, escapeHtml } from "../utils/formatter.js";

export async function renderPlanningPage(container, appCtx) {
  const [ov, goals] = await Promise.all([api.getOverview(), api.getGoals()]);

  container.innerHTML = `
    <!-- 儲蓄目標追蹤卡片 -->
    ${goals.map(g => `
      <section class="card">
        <div class="card-title-row">
          <span class="card-title">🎯 ${escapeHtml(g.title)}</span>
          <span class="tag tag-confirmed">已完成 ${g.progress_pct}%</span>
        </div>
        <div style="font-size:26px; font-weight:800; color:var(--primary);">${formatCurrency(g.current_amount)}</div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${g.progress_pct}%;"></div>
        </div>
        <p style="font-size:12.5px; color:var(--text-muted); line-height:1.5; margin-bottom:10px;">
          目標 ${formatCurrency(g.target_amount)}（尚差 ${formatCurrency(g.gap_amount)}）<br/>
          距離期限 <strong>${g.months_left} 個月</strong>，每月需存 <strong>${formatCurrency(g.monthly_needed)}</strong>
        </p>
        <div class="btn-group">
          <button class="btn btn-primary btn-sm btn-deposit" data-id="${g.goal_id}">＋ 快速存入 NT$ 500</button>
          <button class="btn btn-secondary btn-sm btn-new-goal">新增儲蓄目標</button>
        </div>
      </section>
    `).join("")}

    <!-- 本月預算安排與公式透明卡片 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">📐 本月預算安排</span>
      </div>
      <div class="stat-grid" style="margin-bottom:10px;">
        <div class="stat-box">
          <div class="stat-label">本月收入（兼職與生活費）</div>
          <div class="stat-value">${formatCurrency(ov.monthly_income)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">已支出金額</div>
          <div class="stat-value" style="color:var(--danger);">${formatCurrency(ov.total_expense)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">待扣款預留</div>
          <div class="stat-value">${formatCurrency(ov.pending_deduction)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">保留儲蓄</div>
          <div class="stat-value" style="color:var(--primary);">${formatCurrency(ov.reserved_saving)}</div>
        </div>
      </div>

      <div style="background:var(--primary-tint); padding:12px; border-radius:10px; border:1px solid var(--primary-soft); margin-bottom:12px;">
        <div style="font-size:13px; font-weight:700; color:var(--primary);">
          剩餘可用額度：${formatCurrency(ov.remaining_budget)}
        </div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
          計算：${ov.monthly_income.toLocaleString()} − ${ov.total_expense.toLocaleString()} − ${ov.pending_deduction.toLocaleString()} − ${ov.reserved_saving.toLocaleString()} = ${ov.remaining_budget.toLocaleString()}
        </div>
      </div>

      <button id="btn-edit-budget" class="btn btn-outline btn-block">調整收入、儲蓄保留與剩餘天數</button>
    </section>
  `;

  // 快速存入
  container.querySelectorAll(".btn-deposit").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.depositGoal(Number(btn.dataset.id), 500);
      appCtx.showToast("已存入 NT$ 500 至儲蓄目標！");
      await appCtx.refreshCurrentTab();
    });
  });

  // 新增儲蓄目標
  container.querySelectorAll(".btn-new-goal").forEach(btn => {
    btn.addEventListener("click", () => {
      appCtx.openModal("新增儲蓄目標", `
        <div class="form-row"><label>目標名稱</label><input id="g-title" class="input" placeholder="例如：畢業旅行 / 考證照基金" /></div>
        <div class="form-row"><label>目標金額 (NT$)</label><input id="g-target" class="input" type="number" value="10000" /></div>
        <div class="form-row"><label>目前已存 (NT$)</label><input id="g-current" class="input" type="number" value="1000" /></div>
        <div class="form-row"><label>預計達成月數</label><input id="g-months" class="input" type="number" value="4" /></div>
        <button id="btn-save-goal" class="btn btn-primary btn-block">建立目標</button>
      `);
      document.getElementById("btn-save-goal").addEventListener("click", async () => {
        await api.createGoal({
          title: document.getElementById("g-title").value.trim() || "新儲蓄目標",
          target_amount: Number(document.getElementById("g-target").value),
          current_amount: Number(document.getElementById("g-current").value),
          months_left: Number(document.getElementById("g-months").value)
        });
        appCtx.closeModal();
        appCtx.showToast("已建立新儲蓄目標");
        await appCtx.refreshCurrentTab();
      });
    });
  });

  // 調整預算設定
  document.getElementById("btn-edit-budget").addEventListener("click", () => {
    appCtx.openModal("調整收入與預算設定", `
      <div class="form-row"><label>本月總收入 (NT$)</label><input id="b-income" class="input" type="number" value="${ov.base_income}" /></div>
      <div class="form-row"><label>每月保留儲蓄 (NT$)</label><input id="b-saving" class="input" type="number" value="${ov.reserved_saving}" /></div>
      <div class="form-row"><label>本月剩餘天數（含今日）</label><input id="b-days" class="input" type="number" value="${ov.remaining_days}" /></div>
      <button id="btn-save-budget" class="btn btn-primary btn-block">儲存並重算今日預算</button>
    `);
    document.getElementById("btn-save-budget").addEventListener("click", async () => {
      await api.updateBudget({
        monthly_income: Number(document.getElementById("b-income").value),
        reserved_saving: Number(document.getElementById("b-saving").value),
        remaining_days: Number(document.getElementById("b-days").value)
      });
      appCtx.closeModal();
      appCtx.showToast("已更新預算設定並重算每日額度");
      await appCtx.refreshCurrentTab();
    });
  });
}
