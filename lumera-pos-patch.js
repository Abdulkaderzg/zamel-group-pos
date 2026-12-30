(() => {
  const PATCH_VERSION = "v35";

  function toast(msg) {
    if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  // 1) اختصارات الكيبورد: Ctrl+Q لتعليق الفاتورة و F4 لخصم كامل الفاتورة
  window.addEventListener(
    "keydown",
    (e) => {
      const appView = document.getElementById("appView");
      if (!appView || appView.classList.contains("hidden")) return;

      const key = (e.key || "").toLowerCase();

      if ((e.ctrlKey || e.metaKey) && !e.altKey && key === "q") {
        e.preventDefault();
        e.stopImmediatePropagation();
        const holdModal = document.getElementById("zgHoldModal");
        if (holdModal && holdModal.style.display === "flex") {
          if (typeof window.closeHoldModal === "function") window.closeHoldModal();
        } else if (typeof window.openHoldModal === "function") {
          window.openHoldModal();
        } else {
          document.querySelector('[onclick*="openHoldModal"]')?.click();
        }
        return;
      }

      if (e.key === "F4") {
        e.preventDefault();
        e.stopImmediatePropagation();
        const billModal = document.getElementById("zgBillDiscModal");
        if (billModal && billModal.style.display === "flex") {
          if (typeof window.closeBillDiscModal === "function") window.closeBillDiscModal();
        } else if (typeof window.openBillDiscModal === "function") {
          window.openBillDiscModal();
        } else {
          document.querySelector('[onclick*="openBillDiscModal"]')?.click();
        }
      }
    },
    { capture: true }
  );

  // 2) بحث ضمني فوري للمصاريف + ملخص العدد والمجموع
  function applyExpenseFilter() {
    const input =
      document.getElementById("expSearchInput") ||
      document.querySelector("[data-expense-search]");
    const listEl = document.getElementById("expList");
    if (!input || !listEl) return;

    const q = input.value.trim().toLowerCase();
    const rows = Array.from(listEl.querySelectorAll(".row"));
    let matchedCount = 0;
    let matchedSum = 0;

    rows.forEach((row) => {
      const text = (row.textContent || "").toLowerCase();
      const show = !q || text.includes(q);
      row.style.display = show ? "" : "none";
      if (show) {
        matchedCount += 1;
        const numMatch = (row.textContent || "").match(/([\d.,]+)\s*ل\.س/);
        if (numMatch) {
          const val = Number(numMatch[1].replace(/,/g, ""));
          if (!Number.isNaN(val)) {
            matchedSum += text.includes("+") ? -val : val;
          }
        }
      }
    });

    const summaryEl = document.getElementById("expFilterSummary");
    if (summaryEl) {
      const label = q ? `المطابقة لـ «${input.value.trim()}»` : "إجمالي الفترة";
      summaryEl.textContent = `${label}: ${matchedCount} بند • المجموع: ${Math.round(matchedSum)} ل.س`;
    }
  }

  function ensureExpenseSearchUI() {
    const expList = document.getElementById("expList");
    if (!expList || document.getElementById("expSearchInput")) return;

    const bar = document.createElement("div");
    bar.className = "exp-filter-bar";
    bar.innerHTML = `
      <div style="display:grid; grid-template-columns:minmax(0, 1fr) auto; gap:8px; align-items:center;">
        <input id="expSearchInput" type="text" placeholder="بحث ضمني فوري في مصاريف الفترة..." />
        <button type="button" id="expSearchClearBtn" class="sec sm">مسح</button>
      </div>
      <div id="expFilterSummary" style="font-size:12px; font-weight:700; color:var(--ink-muted); margin-top:6px;">
        المطابقة: 0 بند • المجموع: 0 ل.س
      </div>
    `;
    expList.parentNode.insertBefore(bar, expList);

    const input = document.getElementById("expSearchInput");
    input.addEventListener("input", applyExpenseFilter);
    document.getElementById("expSearchClearBtn").addEventListener("click", () => {
      input.value = "";
      applyExpenseFilter();
      toast("تم مسح بحث المصاريف");
    });
  }

  function wrapFinanceRenderer() {
    if (typeof window.renderExpensesFiltered === "function" && !window.renderExpensesFiltered._patched) {
      const orig = window.renderExpensesFiltered;
      const wrapped = function (...args) {
        ensureExpenseSearchUI();
        const res = orig.apply(this, args);
        applyExpenseFilter();
        return res;
      };
      wrapped._patched = true;
      window.renderExpensesFiltered = wrapped;
    }
  }

  // مراقبة أي إعادة رسم لمحتوى المالية على الديسكتوب والموبايل
  const observer = new MutationObserver(() => {
    ensureExpenseSearchUI();
    applyExpenseFilter();
  });

  function init() {
    ensureExpenseSearchUI();
    wrapFinanceRenderer();
    applyExpenseFilter();

    const financeSec = document.getElementById("sec-finance");
    if (financeSec) {
      observer.observe(financeSec, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.__lumeraPosPatch = PATCH_VERSION;
})();
