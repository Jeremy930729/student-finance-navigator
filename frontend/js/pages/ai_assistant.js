/**
 * [05 AI 助理] AI 財務助理模組 (對應企劃書 p.6, p.10 & p.18 任務三 AI 財務問答流程)
 */
import { api } from "../api/client.js";
import { escapeHtml } from "../utils/formatter.js";

function renderBasisBlock(basis) {
  if (!basis) return "";
  const itemsHtml = (basis.items || []).map(it => `
    <div class="basis-item">
      <strong>${escapeHtml(it.label)}</strong><br/>
      <span style="color:var(--text-muted);">${escapeHtml(it.detail)}</span>
    </div>
  `).join("");

  return `
    <div class="basis-card">
      ${itemsHtml ? `<div style="font-weight:700; color:var(--primary); margin-bottom:4px;">📊 計算依據</div>${itemsHtml}` : ""}
      <div style="font-size:11px; color:var(--text-subtle); margin-top:6px;">
        ${escapeHtml(basis.source_note || "")}
      </div>
    </div>
  `;
}

export async function renderAiAssistantPage(container, appCtx) {
  const history = await api.getAiHistory();

  container.innerHTML = `
    <!-- 個人財務資料授權控制卡 (任務三流程節點) -->
    <section class="card" style="padding:12px 14px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-size:13.5px; font-weight:700;">🔐 授權 AI 讀取個人財務資料</div>
          <div style="font-size:11.5px; color:var(--text-subtle);">關閉時僅提供一般理財知識，不存取帳務明細</div>
        </div>
        <input id="chk-ai-consent" type="checkbox" ${history.consent ? "checked" : ""} style="width:20px; height:20px; accent-color:var(--primary);" />
      </div>
    </section>

    <!-- 對話訊息串 -->
    <section class="card">
      <div id="chat-stream" class="chat-stream">
        ${history.messages.map(m => `
          <div class="bubble ${m.role === "user" ? "bubble-user" : "bubble-ai"}">
            ${m.role === "assistant" ? `<div style="font-size:11px; font-weight:700; color:var(--primary); margin-bottom:3px;">AI 財務助理</div>` : ""}
            <div>${escapeHtml(m.message)}</div>
            ${m.role === "assistant" ? renderBasisBlock(m.basis) : ""}
          </div>
        `).join("")}
      </div>
    </section>

    <!-- 快捷提問提示詞 -->
    <div class="chip-row">
      <button class="chip" data-q="今天可以花600元吃火鍋嗎？">🍲 今天可以花600元吃火鍋嗎？</button>
      <button class="chip" data-q="我的旅遊基金進度如何？">🎯 我的旅遊基金進度如何？</button>
      <button class="chip" data-q="我現在適合開始定期定額 ETF 嗎？">📈 適合定期定額 ETF 嗎？</button>
    </div>

    <!-- 提問輸入框 -->
    <section class="card" style="padding:10px;">
      <div style="display:flex; gap:8px;">
        <input id="ai-input" class="input" type="text" placeholder="詢問財務問題..." />
        <button id="btn-send-ai" class="btn btn-primary">送出</button>
      </div>
    </section>
  `;

  const stream = document.getElementById("chat-stream");
  stream.scrollTop = stream.scrollHeight;

  document.getElementById("chk-ai-consent").addEventListener("change", async (e) => {
    const granted = e.target.checked;
    await api.setAiConsent(granted);
    appCtx.showToast(granted ? "已授權 AI 結合個人財務數據演算" : "已關閉個人資料授權（隱私保護模式）");
  });

  async function ask(text) {
    const q = (text || "").trim();
    if (!q) return;
    document.getElementById("ai-input").value = "";
    await api.sendAiQuestion(q);
    await appCtx.refreshCurrentTab();
  }

  document.getElementById("btn-send-ai").addEventListener("click", () => {
    ask(document.getElementById("ai-input").value);
  });

  document.getElementById("ai-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") ask(e.target.value);
  });

  container.querySelectorAll(".chip").forEach(chip => {
    chip.addEventListener("click", () => ask(chip.dataset.q));
  });
}
