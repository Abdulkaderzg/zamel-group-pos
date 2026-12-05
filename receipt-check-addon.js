(function () {
  function showHalfSecondGreenCheck() {
    let badge = document.getElementById("zgReceiptCheckBadge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "zgReceiptCheckBadge";
      badge.textContent = "✓";
      badge.style.cssText = `
        position:fixed;
        top:50%;
        left:50%;
        transform:translate(-50%, -50%) scale(0.92);
        width:68px;
        height:68px;
        border-radius:50%;
        background:#16a34a;
        color:#ffffff;
        font-size:38px;
        font-weight:900;
        display:flex;
        align-items:center;
        justify-content:center;
        z-index:2147483647;
        pointer-events:none;
        box-shadow:0 12px 28px rgba(22,163,74,0.45);
        opacity:0;
        transition:opacity 0.12s ease, transform 0.12s ease;
      `;
      document.body.appendChild(badge);
    }

    badge.style.opacity = "1";
    badge.style.transform = "translate(-50%, -50%) scale(1)";

    clearTimeout(badge._timer);
    badge._timer = setTimeout(() => {
      badge.style.opacity = "0";
      badge.style.transform = "translate(-50%, -50%) scale(0.9)";
    }, 500);
  }

  function interceptInvoiceAlert() {
    const origAlert = window.alert;
    if (typeof origAlert !== "function" || origAlert._zgReceiptIntercepted) return;

    const wrappedAlert = function (msg) {
      const txt = String(msg || "");
      if (/فاتورة|بيع|تم|نجاح|اكتمل|إتمام|invoice|sale|paid/i.test(txt)) {
        showHalfSecondGreenCheck();
        return;
      }
      return origAlert.apply(this, arguments);
    };
    wrappedAlert._zgReceiptIntercepted = true;
    window.alert = wrappedAlert;
  }

  function hideInvoiceModalIfShown() {
    const candidates = Array.from(document.querySelectorAll("div, section, dialog, .modal, .popup, .receipt-modal"));
    candidates.forEach((el) => {
      if (el.id === "zgReceiptCheckBadge" || el.id === "zgBarcodeModal") return;
      const style = getComputedStyle(el);
      const isOverlay =
        (style.position === "fixed" || style.position === "absolute") &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        Number(style.opacity || 1) > 0;

      if (!isOverlay) return;
      const text = (el.textContent || "").trim();
      if (/تم.*فاتورة|إتمام الفاتورة|فاتورة رقم|شكراً لتعاملكم|طباعة الفاتورة/i.test(text)) {
        el.style.display = "none";
        showHalfSecondGreenCheck();
      }
    });
  }

  function watchCheckoutButtons() {
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target && e.target.closest("button");
        if (!btn) return;
        const label = (btn.textContent || "").trim();
        if (/إتمام الفاتورة|تأكيد البيع|دفع|إتمام البيع|checkout/i.test(label)) {
          setTimeout(() => {
            hideInvoiceModalIfShown();
            showHalfSecondGreenCheck();
          }, 120);
          setTimeout(hideInvoiceModalIfShown, 450);
        }
      },
      true
    );
  }

  function boot() {
    interceptInvoiceAlert();
    watchCheckoutButtons();
    new MutationObserver(() => {
      hideInvoiceModalIfShown();
    }).observe(document.body, { childList: true, subtree: true, attributes: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
