(function () {
  const STORE_NAME = "Lumera Café & Waffles";
  const BASE = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const KEY = "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
  const STORE = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";

  let lastSnapshot = null;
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
    const cartBox = document.getElementById("cartBox");
    if (cartBox) {
      cartBox.querySelectorAll(".row").forEach((r) => {
        const txt = (r.innerText || r.textContent || "")
          .replace(/\s+/g, " ")
          .replace(/\s*-\s*\+\s*$/g, "")
          .trim();
        if (txt && !items.includes(txt)) items.push(txt);
      });
    }

    const totalEl = document.getElementById("totalText");
    const totalRaw = totalEl ? (totalEl.innerText || totalEl.textContent || "").trim() : "";
    const totalNum = parseNumeric(totalRaw);

    if (!items.length && !totalNum && lastSnapshot) return lastSnapshot;

    const snap = {
      items,
      totalNum,
      totalText: totalRaw || `${totalNum.toFixed(2)} ل.س`,
      payMethod: (document.getElementById("payMethod")?.value) || "cash",
      time: new Date().toLocaleString("ar-SY")
    };
    if (items.length || totalNum > 0) lastSnapshot = snap;
    return snap;
  }

  function printReceipt(snap) {
    const rowsHtml = (snap.items && snap.items.length ? snap.items : ["أصناف الفاتورة"])
      .map((r) => `<div style="padding:5px 0; border-bottom:1px dotted #cbd5e1;">${r}</div>`)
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
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  function findAuthToken() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const val = localStorage.getItem(k) || "";
      if (val.includes("access_token")) {
        try {
          const parsed = JSON.parse(val);
          if (parsed?.access_token) return parsed.access_token;
          if (parsed?.currentSession?.access_token) return parsed.currentSession.access_token;
        } catch (_) {}
      }
      if (/^sb-.*-auth-token$/i.test(k)) {
        try {
          const parsed = JSON.parse(val);
          if (parsed?.access_token) return parsed.access_token;
        } catch (_) {}
      }
    }
    return KEY;
  }

  async function postSaleToSupabase(snap) {
    if (!snap || snap.totalNum <= 0) return false;
    const authToken = findAuthToken();
    const res = await fetch(`${BASE}/rest/v1/sales`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: KEY,
        Authorization: `Bearer ${authToken}`,
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        store_id: STORE,
        items: snap.items.map((name) => ({ name })),
        total_amount: snap.totalNum,
        payment_method: snap.payMethod || "cash"
      })
    });
    return res.ok;
  }

  async function finalizeInvoice(snap) {
    const modal = document.getElementById("zgCheckoutCalcModal");
    if (modal) modal.style.display = "none";
    modalOpen = false;

    try {
      await postSaleToSupabase(snap);
    } catch (_) {}

    const cartBox = document.getElementById("cartBox");
    if (cartBox) cartBox.textContent = "الفاتورة فارغة";

    const discEl = document.getElementById("discountPct");
    if (discEl) discEl.value = "";
    const custEl = document.getElementById("customTotal");
    if (custEl) custEl.value = "";
    const calcInfo = document.getElementById("calcInfo");
    if (calcInfo) calcInfo.textContent = "الحساب تلقائي";

    const subEl = document.getElementById("subText");
    if (subEl) subEl.textContent = "0.00 ل.س";
    const discTextEl = document.getElementById("discText");
    if (discTextEl) discTextEl.textContent = "- 0.00 ل.س";
    const totalEl = document.getElementById("totalText");
    if (totalEl) totalEl.textContent = "0.00 ل.س";

    const searchFinBtn = Array.from(document.querySelectorAll("#sec-finance button")).find((b) =>
      /بحث الفترة/.test((b.textContent || "").trim())
    );
    if (searchFinBtn) searchFinBtn.click();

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
    };

    document.getElementById("zgBtnPrintOnly").onclick = async () => {
      const snap = readCartAndTotal();
      printReceipt(snap);
      await finalizeInvoice(snap);
    };

    document.getElementById("zgBtnWaOnly").onclick = async () => {
      const snap = readCartAndTotal();
      sendWhatsAppReceipt(snap);
      await finalizeInvoice(snap);
    };

    document.getElementById("zgBtnCompleteNoPrint").onclick = async () => {
      const snap = readCartAndTotal();
      await finalizeInvoice(snap);
    };
  }

  function openCheckoutCalc() {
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

  function hookCheckoutTriggers() {
    document.addEventListener(
      "click",
      (e) => {
        if (modalOpen) return;
        const btn = e.target && e.target.closest("button");
        if (!btn || btn.closest("#zgCheckoutCalcModal")) return;

        const txt = (btn.textContent || "").trim();
        const onclickAttr = btn.getAttribute("onclick") || "";
        if (/إتمام الفاتورة/.test(txt) || /saveSale\s*\(/.test(onclickAttr)) {
          const snap = readCartAndTotal();
          if (!snap.items.length && snap.totalNum <= 0) return;

          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openCheckoutCalc();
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
