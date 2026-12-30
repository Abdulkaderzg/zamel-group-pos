(function () {
  "use strict";

  const onReady = (fn) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn, { once: true });
    } else {
      fn();
    }
  };

  function safeRound5(n) {
    if (typeof window.roundTo5 === "function") return window.roundTo5(n);
    return Math.round(Number(n || 0) / 5) * 5;
  }

  function safeMoney(n) {
    if (typeof window.money === "function") return window.money(n);
    return Number(n || 0).toLocaleString("en-US");
  }

  function safeToast(msg) {
    if (typeof window.showToast === "function") window.showToast(msg);
  }

  function installExpensePeriodSearch() {
    const expList = document.getElementById("expList");
    if (!expList || document.getElementById("zgExpenseSearchBox")) return;

    const box = document.createElement("div");
    box.id = "zgExpenseSearchBox";
    box.style.cssText =
      "background:var(--bg-subtle,#f4f7f5);border:1px solid var(--border-soft,#cbd5e1);border-radius:10px;padding:10px;margin:8px 0;";
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <b style="font-size:13px;">بحث ضمني في مصاريف الفترة المحددة</b>
        <span id="zgExpSearchSummary" style="font-size:12px;font-weight:700;color:var(--accent,#ea580c);"></span>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;">
        <input id="zgExpSearchInput" type="text" placeholder="اكتب جزءاً من البند أو الاسم (مثال: عبد)..." />
        <button type="button" id="zgExpClearBtn" class="sec sm">مسح</button>
      </div>
    `;
    expList.parentElement.insertBefore(box, expList);

    const input = document.getElementById("zgExpSearchInput");
    const clearBtn = document.getElementById("zgExpClearBtn");
    const summaryEl = document.getElementById("zgExpSearchSummary");

    const applyFilter = () => {
      const q = String(input.value || "").trim().toLowerCase();
      const rows = Array.from(expList.children);
      if (!rows.length) {
        summaryEl.textContent = "";
        return;
      }

      let matched = 0;
      let total = 0;

      rows.forEach((row) => {
        const text = (row.textContent || "").toLowerCase();
        const isMatch = !q || text.includes(q);
        row.style.display = isMatch ? "" : "none";
        if (isMatch) {
          matched += 1;
          const nums = text.match(/[\d,]+(?:\.\d+)?/g);
          if (nums && nums.length) {
            const val = Number(nums[nums.length - 1].replace(/,/g, ""));
            if (!Number.isNaN(val)) total += safeRound5(val);
          }
        }
      });

      summaryEl.textContent = q
        ? `المطابق: ${matched} بند • المجموع: ${safeMoney(total)}`
        : `الإجمالي: ${matched} بند`;
    };

    input.addEventListener("input", applyFilter);
    clearBtn.addEventListener("click", () => {
      input.value = "";
      applyFilter();
      input.focus();
    });

    if (typeof window.renderFinanceLists === "function") {
      const origRender = window.renderFinanceLists;
      window.renderFinanceLists = function (...args) {
        const res = origRender.apply(this, args);
        setTimeout(applyFilter, 0);
        return res;
      };
    }

    applyFilter();
  }

  function installBillDiscountAndHoldFixes() {
    const billModal = document.getElementById("zgBillDiscModal");
    const billCard = billModal ? billModal.querySelector(".zg-modal-card") : null;

    if (billCard && !document.getElementById("zgBillDirectTotalInput")) {
      const pctInp = document.getElementById("billDiscPctInput");
      const wrap = document.createElement("div");
      wrap.style.marginTop = "10px";
      wrap.innerHTML = `
        <label for="zgBillDirectTotalInput">أو اكتب التوتال الجديد مباشرة ثم Enter</label>
        <input id="zgBillDirectTotalInput" type="number" min="0" step="5" placeholder="مثال: 15000" />
      `;
      if (pctInp && pctInp.parentElement) {
        pctInp.parentElement.insertAdjacentElement("afterend", wrap);
      } else {
        billCard.appendChild(wrap);
      }

      const directInp = document.getElementById("zgBillDirectTotalInput");
      const origApply = window.applyBillDiscModal;

      window.applyBillDiscModal = function () {
        const raw = directInp ? directInp.value.trim() : "";
        if (raw !== "") {
          const val = Number(raw);
          if (!Number.isNaN(val) && val >= 0) {
            const rounded = safeRound5(val);
            if (typeof window.customTotal !== "undefined") window.customTotal = rounded;
            const cTot = document.getElementById("customTotal");
            if (cTot) cTot.value = String(rounded);
            if (typeof window.renderCart === "function") window.renderCart();
            if (typeof window.closeBillDiscModal === "function") window.closeBillDiscModal();
            safeToast(`تم تعديل التوتال إلى ${safeMoney(rounded)}`);
            return;
          }
        }
        if (typeof origApply === "function") origApply();
      };

      directInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          window.applyBillDiscModal();
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (typeof window.closeBillDiscModal === "function") window.closeBillDiscModal();
        }
      });
    }

    const openBillFixed = () => {
      if (!Array.isArray(window.cart) || !window.cart.length) {
        safeToast("الفاتورة فارغة");
        return;
      }
      const totals = typeof window.getTotals === "function" ? window.getTotals() : { final: 0 };
      const pctInp = document.getElementById("billDiscPctInput");
      const directInp = document.getElementById("zgBillDirectTotalInput");
      if (pctInp && typeof window.billDiscountPct !== "undefined") {
        pctInp.value = String(window.billDiscountPct || 0);
      }
      if (directInp) {
        directInp.value = String(safeRound5(totals.final || 0));
      }
      if (billModal) billModal.style.display = "flex";
      setTimeout(() => {
        const target = directInp || pctInp;
        if (target) {
          target.focus();
          target.select();
        }
      }, 30);
    };

    const openHoldFixed = () => {
      if (!Array.isArray(window.cart) || !window.cart.length) {
        safeToast("الفاتورة فارغة ولا يوجد ما يُعلّق");
        return;
      }
      if (typeof window.openHoldModal === "function") window.openHoldModal();
      const inp = document.getElementById("holdNoteInput");
      if (inp) {
        setTimeout(() => {
          inp.focus();
          inp.select();
        }, 30);
      }
    };

    window.addEventListener(
      "keydown",
      (e) => {
        const appView = document.getElementById("appView");
        if (!appView || appView.classList.contains("hidden")) return;

        if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || "").toLowerCase() === "q") {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          const holdModal = document.getElementById("zgHoldModal");
          if (holdModal && holdModal.style.display === "flex") {
            if (typeof window.confirmHoldInvoice === "function") window.confirmHoldInvoice();
          } else {
            openHoldFixed();
          }
          return;
        }

        if (e.key === "F4" && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openBillFixed();
          return;
        }

        if (e.key === "F2" && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (typeof window.goTab === "function") window.goTab("customers");
        }
      },
      true
    );
  }

  onReady(() => {
    installExpensePeriodSearch();
    installBillDiscountAndHoldFixes();
  });
})();
