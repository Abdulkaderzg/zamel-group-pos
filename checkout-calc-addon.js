(function () {
  const STORE_NAME = "Lumera Café & Waffles";
  let pendingTriggerEl = null;
  let lastSnapshot = null;
  let bypassNextClick = false;
  let modalOpen = false;

  function showGreenCheckHalfSec() {
    let badge = document.getElementById("zgCalcGreenCheck");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "zgCalcGreenCheck";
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
    clearTimeout(badge._t);
    badge._t = setTimeout(() => {
      badge.style.opacity = "0";
      badge.style.transform = "translate(-50%, -50%) scale(0.9)";
    }, 500);
  }

  function parseNumeric(txt) {
    const cleaned = String(txt || "").replace(/[^\d.]/g, "");
    const val = parseFloat(cleaned);
    return isNaN(val) ? 0 : val;
  }

  function readCartAndTotal() {
    const items = [];
    const secPos = document.getElementById("sec-pos") || document.body;

    // البحث عن عناصر السلة التي تحتوي على أسعار أو أزرار + / -
    const allEls = Array.from(secPos.querySelectorAll("div, li, tr"));
    for (const el of allEls) {
      if (el.closest && el.closest("#zgCheckoutCalcModal")) continue;
      if (el.children.length > 6) continue;
      const txt = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ");
      if (!txt || txt.length > 160) continue;
      if (/ل\.س/.test(txt) && /\d/.test(txt) && !/المجموع|الخصم|الإجمالي|إتمام الفاتورة|تعديل التوتال|إعادة ضبط/i.test(txt)) {
        const cleanItem = txt.replace(/^\+\s*-\s*|\+\s*|\-\s*/g, "").trim();
        if (cleanItem && !items.includes(cleanItem)) {
          items.push(cleanItem);
        }
      }
    }

    let totalNum = 0;
    let totalRaw = "";

    // قراءة الإجمالي النهائي من السطر الذي يحتوي "الإجمالي:"
    const totalLine = Array.from(secPos.querySelectorAll("div, span, b, strong, p")).find((el) => {
      if (el.closest && el.closest("#zgCheckoutCalcModal")) return false;
      const t = (el.innerText || el.textContent || "").trim();
      return /^الإجمالي\s*:/.test(t) && t.length < 80;
    });

    if (totalLine) {
      const parentTxt = (totalLine.parentElement ? totalLine.parentElement.innerText : totalLine.innerText || "").replace(/\s+/g, " ").trim();
      const match = parentTxt.match(/الإجمالي\s*:\s*([\d.,]+(?:\s*ل\.س)?)/i);
      if (match) {
        totalRaw = match[1].trim();
        totalNum = parseNumeric(totalRaw);
      }
    }

    if (!totalNum) {
      const fallbackEls = Array.from(
        document.querySelectorAll("#cartTotal, #totalAmount, .total, [id*='total'], [class*='total']")
      );
      for (const el of fallbackEls) {
        if (el.closest && el.closest("#zgCheckoutCalcModal")) continue;
        const raw = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ");
        const n = parseNumeric(raw);
        if (n > 0) {
          totalNum = n;
          totalRaw = raw;
          break;
        }
      }
    }

    if (!items.length && !totalNum && lastSnapshot) {
      return lastSnapshot;
    }

    const snap = {
      items,
      totalNum,
      totalText: totalRaw || `${totalNum.toFixed(2)} ل.س`,
      time: new Date().toLocaleString("ar-SY")
    };
    if (items.length || totalNum > 0) {
      lastSnapshot = snap;
    }
    return snap;
  }

  function printReceipt(snap) {
    const rowsHtml = (snap.items && snap.items.length ? snap.items : ["أصناف الفاتورة"])
      .map((r) => `<div style="padding:4px 0; border-bottom:1px dotted #cbd5e1;">${r}</div>`)
      .join("");

    const win = window.open("", "_blank", "width=360,height=520");
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8" />
        <title>فاتورة - ${STORE_NAME}</title>
        <style>
          @page { margin: 4mm; }
          body { font-family: Tahoma, Arial, sans-serif; margin: 0; padding: 10px; color: #0f172a; font-size: 13px; }
          .hdr { text-align: center; font-weight: 800; font-size: 16px; margin-bottom: 4px; }
          .sub { text-align: center; font-size: 11px; color: #475569; margin-bottom: 10px; }
          .hr { border-top: 1px dashed #334155; margin: 8px 0; }
          .tot { font-size: 15px; font-weight: 800; margin-top: 8px; }
        </style>
      </head>
      <body>
        <div class="hdr">${STORE_NAME}</div>
        <div class="sub">${snap.time}</div>
        <div class="hr"></div>
        ${rowsHtml}
        <div class="hr"></div>
        <div class="tot">الإجمالي: ${snap.totalText}</div>
        <script>
          window.onload = function () {
            window.print();
            setTimeout(function () { window.close(); }, 500);
          };
        <\/script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function sendWhatsAppReceipt(snap) {
    const lines = [
      `*${STORE_NAME}*`,
      `التاريخ: ${snap.time}`,
      "-------------------"
    ];
    if (snap.items && snap.items.length) {
      snap.items.forEach((it) => lines.push(`• ${it}`));
    }
    lines.push("-------------------");
    lines.push(`*الإجمالي:* ${snap.totalText}`);
    const url = `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function triggerCheckoutAndRefresh(snap) {
    const modal = document.getElementById("zgCheckoutCalcModal");
    if (modal) modal.style.display = "none";
    modalOpen = false;

    const btnToFire = pendingTriggerEl;
    pendingTriggerEl = null;

    if (btnToFire) {
      bypassNextClick = true;
      // تجربة تشغيل معالج النقر أو استدعاء دوال إتمام البيع إن وجدت
      if (typeof btnToFire.onclick === "function") {
        try { btnToFire.onclick(new MouseEvent("click", { bubbles: true })); } catch (_) {}
      }
      try {
        btnToFire.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      } catch (_) {}
      setTimeout(() => {
        bypassNextClick = false;
      }, 450);
    }

    // محاولة استدعاء دوال التحديث العامة في الصفحة إن كانت متاحة في window
    setTimeout(() => {
      try {
        if (typeof window.loadFinance === "function") window.loadFinance();
        if (typeof window.renderCart === "function") window.renderCart();
        if (typeof window.clearCart === "function") window.clearCart();
      } catch (_) {}
    }, 250);

    showGreenCheckHalfSec();
  }

  function ensureCheckoutCalcModal() {
    if (document.getElementById("zgCheckoutCalcModal")) return;

    const modal = document.createElement("div");
    modal.id = "zgCheckoutCalcModal";
    modal.style.cssText = `
      display:none;
      position:fixed;
      inset:0;
      background:rgba(15,23,42,0.75);
      z-index:2147483646;
      align-items:center;
      justify-content:center;
      padding:14px;
    `;

    modal.innerHTML = `
      <div style="background:#ffffff; color:#0f172a; width:100%; max-width:390px; border-radius:16px; padding:16px; box-shadow:0 16px 36px rgba(0,0,0,0.35);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <b style="font-size:15px;">إتمام الفاتورة والحساب</b>
          <button id="zgCloseCalcModalBtn" type="button" class="sec sm">إغلاق</button>
        </div>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:13px; font-weight:700;">المطلوب دفعه:</span>
          <b id="zgCalcRequiredVal" style="font-size:16px; color:#ea580c;">0.00 ل.س</b>
        </div>

        <label for="zgCustomerPaidInput" style="display:block; font-size:13px; font-weight:700; margin-bottom:4px;">المبلغ الذي أعطاه الزبون:</label>
        <input id="zgCustomerPaidInput" type="number" step="any" min="0" placeholder="أدخل المبلغ المستلم من الزبون"
          style="width:100%; box-sizing:border-box; padding:11px; font-size:16px; font-weight:700; border:2px solid #cbd5e1; border-radius:10px; margin-bottom:8px;" />

        <div id="zgQuickAmountsRow" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;"></div>

        <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:12px; padding:12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:14px; font-weight:800; color:#14532d;">الباقي للزبون:</span>
          <span id="zgCustomerChangeVal" style="font-size:18px; font-weight:900; color:#15803d;">0.00 ل.س</span>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
          <button id="zgBtnPrintOnly" type="button" class="sec sm" style="padding:10px 6px; font-weight:800;">🖨️ طباعة</button>
          <button id="zgBtnWaOnly" type="button" class="sec sm" style="padding:10px 6px; font-weight:800;">💬 واتساب</button>
          <button id="zgBtnCompleteNoPrint" type="button" class="main" style="padding:10px 6px; font-weight:800;">✓ أكمل</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const paidInput = document.getElementById("zgCustomerPaidInput");
    const closeBtn = document.getElementById("zgCloseCalcModalBtn");

    function updateChange() {
      const req = Number(modal.dataset.requiredTotal || 0);
      const paid = parseFloat(paidInput.value || "0");
      const validPaid = isNaN(paid) ? 0 : paid;
      const diff = validPaid - req;
      const changeEl = document.getElementById("zgCustomerChangeVal");
      if (!changeEl) return;

      if (diff >= 0) {
        changeEl.textContent = `${diff.toFixed(2)} ل.س`;
        changeEl.style.color = "#15803d";
      } else {
        changeEl.textContent = `ناقص ${Math.abs(diff).toFixed(2)} ل.س`;
        changeEl.style.color = "#dc2626";
      }
    }

    paidInput.addEventListener("input", updateChange);

    closeBtn.onclick = () => {
      modal.style.display = "none";
      modalOpen = false;
      pendingTriggerEl = null;
    };

    document.getElementById("zgBtnPrintOnly").onclick = () => {
      const snap = readCartAndTotal();
      printReceipt(snap);
      triggerCheckoutAndRefresh(snap);
    };

    document.getElementById("zgBtnWaOnly").onclick = () => {
      const snap = readCartAndTotal();
      sendWhatsAppReceipt(snap);
      triggerCheckoutAndRefresh(snap);
    };

    document.getElementById("zgBtnCompleteNoPrint").onclick = () => {
      const snap = readCartAndTotal();
      triggerCheckoutAndRefresh(snap);
    };
  }

  function openCheckoutCalcForTrigger(el) {
    if (modalOpen) return;
    ensureCheckoutCalcModal();
    const snap = readCartAndTotal();
    const req = Number(snap.totalNum || 0);

    const modal = document.getElementById("zgCheckoutCalcModal");
    modal.dataset.requiredTotal = String(req);

    document.getElementById("zgCalcRequiredVal").textContent = `${req.toFixed(2)} ل.س`;
    const paidInput = document.getElementById("zgCustomerPaidInput");
    paidInput.value = req > 0 ? String(req) : "";

    const quickRow = document.getElementById("zgQuickAmountsRow");
    const presets = Array.from(
      new Set([
        Math.ceil(req),
        Math.ceil(req / 50) * 50,
        Math.ceil(req / 100) * 100,
        Math.ceil(req / 500) * 500
      ].filter((n) => n > 0))
    ).slice(0, 4);

    quickRow.innerHTML = presets
      .map((amt) => `<button type="button" class="sec sm" data-zg-amt="${amt}">${amt}</button>`)
      .join("");

    quickRow.querySelectorAll("[data-zg-amt]").forEach((pBtn) => {
      pBtn.onclick = () => {
        paidInput.value = pBtn.getAttribute("data-zg-amt");
        paidInput.dispatchEvent(new Event("input"));
      };
    });

    paidInput.dispatchEvent(new Event("input"));
    modal.style.display = "flex";
    modalOpen = true;
    setTimeout(() => {
      paidInput.focus();
      paidInput.select();
    }, 80);
  }

  function isLikelyCheckoutTrigger(el) {
    if (!el) return false;
    if (el.closest("#zgCheckoutCalcModal")) return false;
    const tag = (el.tagName || "").toLowerCase();
    const role = (el.getAttribute && el.getAttribute("role")) || "";
    const isClickable = tag === "button" || tag === "a" || role === "button" || el.type === "submit";
    if (!isClickable) return false;

    const label = ((el.innerText || el.textContent || "") + " " + (el.id || "") + " " + (el.className || "")).trim();
    if (/إغلاق|إلغاء|مسح|إفراغ|حذف|تعديل|إضافة|بحث|دخول|خروج|إعادة ضبط/i.test(label)) return false;

    return /إتمام الفاتورة|تأكيد البيع|إتمام البيع|إتمام|دفع|checkout|pay|invoice|complete/i.test(label);
  }

  function hookCheckoutTriggers() {
    document.addEventListener(
      "click",
      (e) => {
        if (bypassNextClick || modalOpen) return;
        const candidate = e.target && e.target.closest("button, a, [role='button'], input[type='submit']");
        if (!candidate) return;

        if (isLikelyCheckoutTrigger(candidate)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          pendingTriggerEl = candidate;
          openCheckoutCalcForTrigger(candidate);
        }
      },
      true
    );
  }

  function boot() {
    ensureCheckoutCalcModal();
    hookCheckoutTriggers();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
