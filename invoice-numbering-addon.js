(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const SEQ_KEY = `zg_invoice_seq_${STORE_ID}`;
  const CURRENT_INV_KEY = `zg_current_invoice_no_${STORE_ID}`;

  function getNextInvoiceNumber() {
    let current = Number(localStorage.getItem(SEQ_KEY) || "0");
    if (Number.isNaN(current) || current < 0) current = 0;
    const next = current + 1;
    localStorage.setItem(SEQ_KEY, String(next));
    const formatted = `LUM-${String(next).padStart(4, "0")}`;
    localStorage.setItem(CURRENT_INV_KEY, formatted);
    return formatted;
  }

  function getActiveInvoiceNumber() {
    let saved = localStorage.getItem(CURRENT_INV_KEY);
    if (!saved) {
      saved = getNextInvoiceNumber();
    }
    return saved;
  }

  function renderInvoiceNumberBadge() {
    const invNo = getActiveInvoiceNumber();
    let badge = document.getElementById("lumeraInvoiceBadge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "lumeraInvoiceBadge";
      badge.style.cssText =
        "margin:8px 0;padding:6px 10px;border-radius:8px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-weight:700;font-size:13px;display:inline-flex;align-items:center;gap:6px;";
      const cartArea = document.getElementById("cart") || document.querySelector(".card");
      if (cartArea && cartArea.parentNode) {
        cartArea.parentNode.insertBefore(badge, cartArea);
      } else {
        document.body.appendChild(badge);
      }
    }
    badge.textContent = `🧾 رقم الفاتورة: ${invNo}`;
    window.__lumeraCurrentInvoiceNo = invNo;
  }

  function hookCheckoutForNextNumber() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const txt = (btn.textContent || "").trim();
      if (txt.includes("أكمل") || txt.includes("إتمام") || txt.includes("دفع")) {
        setTimeout(() => {
          getNextInvoiceNumber();
          renderInvoiceNumberBadge();
        }, 250);
      }
    });
  }

  function start() {
    renderInvoiceNumberBadge();
    hookCheckoutForNextNumber();
    const obs = new MutationObserver(() => renderInvoiceNumberBadge());
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
