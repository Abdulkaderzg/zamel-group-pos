(function () {
  const STORE_NAME = "Lumera Café & Waffles";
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
      `التاريخ: ${snap.time}`, "-------------------" ]; if (snap.items && snap.items.length) { snap.items.forEach((it) => lines.push(`• ${it}`));
    }
    lines.push("-------------------");
    lines.push(`*الإجمالي:* ${snap.totalText}`); window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  function completeAndClearUI(snap) {
    const modal = document.getElementById("zgCheckoutCalcModal");
    if (modal) modal.style.display = "none";
    modalOpen = false;

    // تفريغ السلة وتصفير الخصم والتوتال في الواجهة فوراً
    const clearBtn = Array.from(document.querySelectorAll("#sec-pos button")).find((b) =>
      /تفريغ/.test((b.textContent || "").trim())
    );
    if (clearBtn) clearBtn.click();

    const discEl = document.getElementById("discountPct");
    if (discEl) discEl.value = "";
    const custEl = document.getElementById("customTotal");
    if (custEl) custEl.value = "";
    const subEl = document.getElementById("subText");
    if (subEl) subEl.textContent = "0.00 ل.س";
    const discTextEl = document.getElementById("discText");
    if (discTextEl) discTextEl.textContent = "- 0.00 ل.س";
    const totalEl = document.getElementById("totalText");
    if (totalEl) totalEl.textContent = "0.00 ل.س";

    // إذا كانت المالية مفتوحة أو تم فتحها لاحقاً، نحدثها إن أمكن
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
      <div style="background:#ffffff; color:#0f172a; width:100%;
