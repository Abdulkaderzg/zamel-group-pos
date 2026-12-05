(function () {
  const SHOP_TITLE = "Lumera Café & Waffles";
  let targetCheckoutBtn = null;
  let bypassOnce = false;
  let isOpen = false;
  let cachedSnapshot = { items: [], total: 0, totalLabel: "0.00 ل.س" };

  function flashGreenCheck() {
    let icon = document.getElementById("lumeraCheckBadge");
    if (!icon) {
      icon = document.createElement("div");
      icon.id = "lumeraCheckBadge";
      icon.textContent = "✓";
      icon.style.cssText = [
        "position:fixed",
        "top:50%",
        "left:50%",
        "transform:translate(-50%,-50%) scale(0.9)",
        "width:68px",
        "height:68px",
        "border-radius:50%",
        "background:#16a34a",
        "color:#ffffff",
        "font-size:38px",
        "font-weight:900",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        "z-index:2147483647",
        "pointer-events:none",
        "box-shadow:0 12px 28px rgba(22,163,74,0.45)",
        "opacity:0",
        "transition:opacity 0.12s ease,transform 0.12s ease"
      ].join(";");
      document.body.appendChild(icon);
    }
    icon.style.opacity = "1";
    icon.style.transform = "translate(-50%,-50%) scale(1)";
    clearTimeout(icon._timer);
    icon._timer = setTimeout(() => {
      icon.style.opacity = "0";
      icon.style.transform = "translate(-50%,-50%) scale(0.9)";
    }, 500);
  }

  function parseAmount(str) {
    const clean = String(str || "").replace(/[^\d.]/g, "");
    const n = parseFloat(clean);
    return isNaN(n) ? 0 : n;
  }

  function captureInvoiceSnapshot() {
    const items = [];
    const cartBox = document.getElementById("cartBox");
    if (cartBox) {
      cartBox.querySelectorAll(".row").forEach((row) => {
        const text = (row.innerText || row.textContent || "")
          .replace(/\s+/g, " ")
          .replace(/\s*-\s*\+\s*$/g, "")
          .trim();
        if (text && !items.includes(text)) items.push(text);
      });
    }

    const totalEl = document.getElementById("totalText");
    const rawTotal = totalEl ? (totalEl.innerText || totalEl.textContent || "").trim() : "";
    const total = parseAmount(rawTotal);

    if (items.length || total > 0) {
      cachedSnapshot = {
        items,
        total,
        totalLabel: rawTotal || `${total.toFixed(2)} ل.س`,
        dateText: new Date().toLocaleString("ar-SY")
      };
    }
    return cachedSnapshot;
  }

  function printInvoice(snap) {
    const rows = (snap.items && snap.items.length ? snap.items : ["أصناف الفاتورة"])
      .map((line) => `<div style="padding:6px 0;border-bottom:1px dashed #cbd5e1;">${line}</div>`)
      .join("");

    const win = window.open("", "_blank", "width=360,height=540");
    if (!win) {
      window.print();
      return;
    }

    win.document.write(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <title>فاتورة - ${SHOP_TITLE}</title>
        <style>
          @page { margin: 4mm; }
          body { font-family: system-ui, Tahoma, Arial, sans-serif; margin: 0; padding: 12px; color: #0f172a; font-size: 13px; }
          .title { text-align: center; font-size: 16px; font-weight: 800; }
          .meta { text-align: center; font-size: 11px; color: #64748b; margin: 4px 0 10px; }
          .line { border-top: 1px dashed #334155; margin: 8px 0; }
          .grand { font-size: 15px; font-weight: 800; display: flex; justify-content: space-between; margin-top: 8px; }
        </style>
      </head>
      <body>
        <div class="title">${SHOP_TITLE}</div>
        <div class="meta">${snap.dateText || ""}</div>
        <div class="line"></div>
        ${rows}
        <div class="line"></div>
        <div class="grand"><span>الإجمالي:</span><span>${snap.totalLabel}</span></div>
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

  function shareInvoiceWhatsApp(snap) {
    const lines = [
      `*${SHOP_TITLE}*`,
      snap.dateText ? `التاريخ: ${snap.dateText}` : "",
      "----------------------",
      ...(snap.items && snap.items.length ? snap.items.map((x) => `• ${x}`) : ["أصناف الفاتورة"]),
      "----------------------",
      `*الإجمالي:* ${snap.totalLabel}`
    ].filter(Boolean);

    const url = `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function submitOriginalSale() {
    const modal = document.getElementById("lumeraCheckoutModal");
    if (modal) modal.style.display = "none";
    isOpen = false;

    const btn = targetCheckoutBtn;
    targetCheckoutBtn = null;

    bypassOnce = true;
    try {
      if (btn && document.body.contains(btn)) {
        btn.click();
      } else {
        const fallbackBtn = Array.from(document.querySelectorAll("button")).find(
          (b) => (b.textContent || "").trim() === "إتمام الفاتورة"
        );
        if (fallbackBtn) fallbackBtn.click();
      }
    } finally {
      setTimeout(() => {
        bypassOnce = false;
      }, 250);
    }

    flashGreenCheck();
  }

  function buildModal() {
    if (document.getElementById("lumeraCheckoutModal")) return;

    const modal = document.createElement("div");
    modal.id = "lumeraCheckoutModal";
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "background:rgba(15,23,42,0.72)",
      "z-index:2147483646",
      "align-items:center",
      "justify-content:center",
      "padding:14px"
    ].join(";");

    modal.innerHTML = `
      <div style="background:#ffffff;color:#0f172a;width:100%;max-width:390px;border-radius:16px;padding:16px;box-shadow:0 18px 38px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <b style="font-size:15px;">حاسبة الفاتورة والباقي</b>
          <button id="lumeraCalcClose" type="button" class="sec sm">إغلاق</button>
        </div>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:13px;font-weight:700;">الإجمالي المطلوب:</span>
          <b id="lumeraCalcDue" style="font-size:16px;color:#ea580c;">0.00 ل.س</b>
        </div>

        <label for="lumeraCalcPaid" style="display:block;font-size:13px;font-weight:700;margin-bottom:4px;">المبلغ المستلم من الزبون:</label>
        <input id="lumeraCalcPaid" type="number" step="any" min="0" placeholder="أدخل المبلغ المستلم"
          style="width:100%;box-sizing:border-box;padding:11px;font-size:16px;font-weight:700;border:2px solid #cbd5e1;border-radius:10px;margin-bottom:8px;" />

        <div id="lumeraCalcPresets" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;"></div>

        <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:14px;font-weight:800;color:#14532d;">الباقي للزبون:</span>
          <span id="lumeraCalcChange" style="font-size:18px;font-weight:900;color:#15803d;">0.00 ل.س</span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <button id="lumeraActPrint" type="button" class="sec sm" style="padding:10px 6px;font-weight:800;">🖨️ طباعة</button>
          <button id="lumeraActWhatsApp" type="button" class="sec sm" style="padding:10px 6px;font-weight:800;">💬 واتساب</button>
          <button id="lumeraActComplete" type="button" class="main" style="margin-top:0;padding:10px 6px;font-weight:800;">✓ أكمل</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const paidInput = document.getElementById("lumeraCalcPaid");
    const changeEl = document.getElementById("lumeraCalcChange");

    function refreshChange() {
      const due = Number(modal.dataset.due || 0);
      const paid = parseFloat(paidInput.value || "0");
      const diff = (isNaN(paid) ? 0 : paid) - due;
      if (diff >= 0) {
        changeEl.textContent = `${diff.toFixed(2)} ل.س`;
        changeEl.style.color = "#15803d";
      } else {
        changeEl.textContent = `ناقص ${Math.abs(diff).toFixed(2)} ل.س`;
        changeEl.style.color = "#dc2626";
      }
    }

    paidInput.addEventListener("input", refreshChange);

    document.getElementById("lumeraCalcClose").onclick = () => {
      modal.style.display = "none";
      isOpen = false;
      targetCheckoutBtn = null;
    };

    document.getElementById("lumeraActPrint").onclick = () => {
      const snap = captureInvoiceSnapshot();
      printInvoice(snap);
      submitOriginalSale();
    };

    document.getElementById("lumeraActWhatsApp").onclick = () => {
      const snap = captureInvoiceSnapshot();
      shareInvoiceWhatsApp(snap);
      submitOriginalSale();
    };

    document.getElementById("lumeraActComplete").onclick = () => {
      submitOriginalSale();
    };
  }

  function openModalForButton(btn) {
    buildModal();
    const snap = captureInvoiceSnapshot();
    const due = Number(snap.total || 0);
    if (due <= 0) return;

    targetCheckoutBtn = btn;
    const modal = document.getElementById("lumeraCheckoutModal");
    modal.dataset.due = String(due);

    document.getElementById("lumeraCalcDue").textContent = `${due.toFixed(2)} ل.س`;
    const paidInput = document.getElementById("lumeraCalcPaid");
    paidInput.value = String(due);

    const presetsBox = document.getElementById("lumeraCalcPresets");
    const amounts = Array.from(
      new Set(
        [
          Math.ceil(due),
          Math.ceil(due / 50) * 50,
          Math.ceil(due / 100) * 100,
          Math.ceil(due / 500) * 500
        ].filter((v) => v > 0)
      )
    ).slice(0, 4);

    presetsBox.innerHTML = amounts
      .map((amt) => `<button type="button" class="sec sm" data-amt="${amt}">${amt}</button>`)
      .join("");

    presetsBox.querySelectorAll("[data-amt]").forEach((pBtn) => {
      pBtn.onclick = () => {
        paidInput.value = pBtn.getAttribute("data-amt");
        paidInput.dispatchEvent(new Event("input"));
      };
    });

    paidInput.dispatchEvent(new Event("input"));
    modal.style.display = "flex";
    isOpen = true;

    setTimeout(() => {
      paidInput.focus();
      paidInput.select();
    }, 60);
  }

  document.addEventListener(
    "click",
    (e) => {
      if (bypassOnce || isOpen) return;
      const btn = e.target && e.target.closest("button");
      if (!btn || btn.closest("#lumeraCheckoutModal")) return;

      const label = (btn.textContent || "").trim();
      const onclickVal = btn.getAttribute("onclick") || "";
      if (label === "إتمام الفاتورة" || /saveSale\s*\(/.test(onclickVal)) {
        const totalEl = document.getElementById("totalText");
        if (parseAmount(totalEl ? totalEl.textContent : "") <= 0) return;

        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        openModalForButton(btn);
      }
    },
    true
  );

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildModal);
  } else {
    buildModal();
  }
})();
