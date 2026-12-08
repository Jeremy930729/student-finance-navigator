/**
 * [04 學習] 理財學習與報酬情境試算模組 (對應企劃書 p.6, p.7 & p.9)
 */
import { api } from "../api/client.js";
import { formatCurrency, escapeHtml } from "../utils/formatter.js";

let selectedLevel = "beginner";

export async function renderLearningPage(container, appCtx) {
  const data = await api.getLearning(selectedLevel);
  const progressPct = Math.round((data.completed_count / Math.max(1, data.total_count)) * 100);

  container.innerHTML = `
    <!-- 學習進度總覽卡片 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">🌱 從零開始學理財</span>
        <span class="tag tag-confirmed">目前進度 ${data.completed_count}/${data.total_count} 單元</span>
      </div>
      <p style="font-size:12.5px; color:var(--text-muted);">
        短篇白話知識搭配隨堂練習，依自己的程度循序漸進學習。
      </p>
      <div class="progress-track">
        <div class="progress-fill" style="width:${progressPct}%;"></div>
      </div>
      <div class="btn-group" style="margin-top:10px;">
        <button id="lvl-beginner" class="btn btn-sm ${selectedLevel === "beginner" ? "btn-primary" : "btn-outline"}">入門課程</button>
        <button id="lvl-advanced" class="btn btn-sm ${selectedLevel === "advanced" ? "btn-primary" : "btn-outline"}">進階課程</button>
      </div>
    </section>

    <!-- 分級知識單元清單 -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">${selectedLevel === "beginner" ? "入門理財單元" : "進階投資與風險單元"}</span>
      </div>
      ${data.units.map(u => `
        <div class="tx-item" style="align-items:flex-start;">
          <div style="flex:1;">
            <div style="font-weight:700; font-size:14px;">
              ${escapeHtml(u.unit_code)} ${escapeHtml(u.title)}
              <span class="tag ${u.is_completed ? "tag-confirmed" : "tag-pending"}">
                ${u.is_completed ? "已完成" : "尚未開始"}
              </span>
            </div>
            <div style="font-size:12px; color:var(--text-subtle); margin-top:3px;">
              約 ${u.duration_minutes} 分鐘 ・ ${escapeHtml(u.summary)}
            </div>
          </div>
          <button class="btn btn-secondary btn-sm btn-read-unit" data-code="${u.unit_code}">
            ${u.is_completed ? "複習" : "開始學習"}
          </button>
        </div>
      `).join("")}
    </section>

    <!-- 儲蓄與報酬情境試算器 (F14) -->
    <section class="card">
      <div class="card-title-row">
        <span class="card-title">📈 儲蓄與報酬情境試算</span>
      </div>
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
        調整初始本金、每月定期投入、期間與假設年化報酬率，體驗時間複利效果。
      </p>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div class="form-row"><label>初始本金 (NT$)</label><input id="sim-principal" class="input" type="number" value="6000" /></div>
        <div class="form-row"><label>每月投入 (NT$)</label><input id="sim-monthly" class="input" type="number" value="2000" /></div>
        <div class="form-row"><label>投資期間 (年)</label><input id="sim-years" class="input" type="number" value="3" /></div>
        <div class="form-row"><label>假設年化報酬率 (%)</label><input id="sim-rate" class="input" type="number" step="0.5" value="6" /></div>
      </div>
      <button id="btn-run-sim" class="btn btn-primary btn-block">開始複利情境試算</button>
      <div id="sim-output" style="margin-top:10px;"></div>
    </section>
  `;

  document.getElementById("lvl-beginner").addEventListener("click", async () => {
    selectedLevel = "beginner";
    await appCtx.refreshCurrentTab();
  });
  document.getElementById("lvl-advanced").addEventListener("click", async () => {
    selectedLevel = "advanced";
    await appCtx.refreshCurrentTab();
  });

  // 閱讀單元與隨堂練習
  container.querySelectorAll(".btn-read-unit").forEach(btn => {
    btn.addEventListener("click", () => {
      const unit = data.units.find(x => x.unit_code === btn.dataset.code);
      if (!unit) return;
      appCtx.openModal(`${unit.unit_code} ${unit.title}`, `
        <p style="font-size:13.5px; line-height:1.65; margin-bottom:12px;">${escapeHtml(unit.body_markdown)}</p>
        <div style="font-size:11.5px; color:var(--text-subtle); margin-bottom:12px;">
          資料來源：${escapeHtml(unit.source_reference)}
        </div>
        <div style="background:var(--bg-shell); padding:12px; border-radius:10px; margin-bottom:12px;">
          <div style="font-weight:700; font-size:13px; margin-bottom:8px;">📝 隨堂小練習：${escapeHtml(unit.quiz_question)}</div>
          ${unit.quiz_options.map((opt, idx) => `
            <label style="display:block; padding:6px 0; font-size:13px; cursor:pointer;">
              <input type="radio" name="unit-quiz" value="${idx}" /> ${escapeHtml(opt)}
            </label>
          `).join("")}
        </div>
        <button id="btn-submit-quiz" class="btn btn-primary btn-block">提交練習並完成單元</button>
      `);

      document.getElementById("btn-submit-quiz").addEventListener("click", async () => {
        const chosen = document.querySelector('input[name="unit-quiz"]:checked');
        if (!chosen) {
          appCtx.showToast("請先選擇一個答案！");
          return;
        }
        if (Number(chosen.value) !== unit.quiz_answer_idx) {
          appCtx.showToast("答案還差一點點，再想一下喔！");
          return;
        }
        await api.completeLearning(unit.content_id);
        appCtx.closeModal();
        appCtx.showToast("答對了！已完成本學習單元 🎉");
        await appCtx.refreshCurrentTab();
      });
    });
  });

  // 複利情境試算
  document.getElementById("btn-run-sim").addEventListener("click", async () => {
    const res = await api.simulateReturn({
      initial_principal: Number(document.getElementById("sim-principal").value),
      monthly_contribution: Number(document.getElementById("sim-monthly").value),
      years: Number(document.getElementById("sim-years").value),
      annual_rate_pct: Number(document.getElementById("sim-rate").value)
    });
    document.getElementById("sim-output").innerHTML = `
      <div style="background:var(--primary-tint); border:1px solid var(--primary-soft); border-radius:10px; padding:12px;">
        <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
          <span>總投入本金：</span><strong>${formatCurrency(res.total_invested)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
          <span>預估複利收益：</span><strong style="color:var(--primary);">+${formatCurrency(res.estimated_profit)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:15px; border-top:1px dashed #bbf7d0; padding-top:6px; margin-top:4px;">
          <span>期末預估總資產：</span><strong style="color:var(--primary);">${formatCurrency(res.future_value)}</strong>
        </div>
        <p style="font-size:11.5px; color:var(--text-subtle); margin-top:8px; line-height:1.4;">
          ⚠️ ${escapeHtml(res.risk_disclaimer)}
        </p>
      </div>
    `;
  });
}
