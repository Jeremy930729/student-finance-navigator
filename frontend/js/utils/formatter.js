export function formatCurrency(num) {
  const val = Math.round(Number(num) || 0);
  return `NT$ ${val.toLocaleString("zh-TW")}`;
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
