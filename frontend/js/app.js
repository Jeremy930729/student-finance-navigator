/**
 * 學生理財導航 — 前端主控制器 (Presentation Layer Entry)
 * 協調五大功能分頁模組、全局狀態提醒與彈窗互動。
 */
import { api } from "./api/client.js";
import { escapeHtml } from "./utils/formatter.js";
import { renderOverviewPage } from "./pages/overview.js";
import { renderLedgerPage } from "./pages/ledger.js";
import { renderPlanningPage } from "./pages/planning.js";
import { renderLearningPage } from "./pages/learning.js";
import { renderAiAssistantPage } from "./pages/ai_assistant.js";

const TAB_META = {
  overview: { title: "財務總覽", render: renderOverviewPage },
  ledger:   { title: "智慧記帳", render: renderLedgerPage },
  planning: { title: "儲蓄與預算規劃", render: renderPlanningPage },
  learning: { title: "理財學習", render: renderLearningPage },
  ai:       { title: "AI 財務助理", render: renderAiAssistantPage }
};

class StudentFinanceApp {
  constructor() {
    this.currentTab = "overview";
    this.mainEl = document.getElementById("app-main");
    this.titleEl = document.getElementById("page-title");
    this.alertsEl = document.getElementById("global-alerts");
    this.connBadgeEl = document.getElementById("connection-badge");
  }

  async bootstrap() {
    const isOnline = await api.init();
    this.connBadgeEl.textContent = isOnline ? "● Python 後端連線" : "● 本地離線展示模式";

    // 底部導覽列事件
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => this.switchTab(btn.dataset.tab));
    });

    // 彈窗關閉事件
    document.getElementById("modal-close").addEventListener("click", () => this.closeModal());
    document.getElementById("modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") this.closeModal();
    });

    await this.refreshCurrentTab();
  }

  async switchTab(tabKey) {
    if (!TAB_META[tabKey]) return;
    this.currentTab = tabKey;

    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tabKey);
    });

    this.titleEl.textContent = TAB_META[tabKey].title;
    await this.refreshCurrentTab();
  }

  async refreshCurrentTab() {
    const ov = await api.getOverview();
    this.alertsEl.innerHTML = (ov.alerts || []).map(a => `
      <div class="alert-banner ${escapeHtml(a.level)}">${escapeHtml(a.message)}</div>
    `).join("");

    await TAB_META[this.currentTab].render(this.mainEl, this);
  }

  openModal(title, htmlContent) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = htmlContent;
    document.getElementById("modal-backdrop").classList.remove("hidden");
  }

  closeModal() {
    document.getElementById("modal-backdrop").classList.add("hidden");
  }

  showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
  }
}

const app = new StudentFinanceApp();
app.bootstrap();
