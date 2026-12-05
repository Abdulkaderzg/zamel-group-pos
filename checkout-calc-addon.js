(function () {
  const STORE_NAME = "Lumera Café & Waffles";
  let openModalFlag = false;

  function flashCheck() {
    let el = document.getElementById("zgGreenFlash");
    if (!el) {
      el = document.createElement("div");
      el.id = "zgGreenFlash";
      el.textContent = "✓";
      el.style.cssText =
        "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:68px;height:68px;border-radius:50%;background:#16a34a;color:#fff;font-size:38px;font-weight:900;display:flex;align-items:center;justify-content:center;z-index:2147483647;pointer-events:none;opacity:0;transition:opacity 0.12s ease;";
      document.body.appendChild(el);
    }
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      el.style.opacity = "0";
    }, 500);
  }

  function getTotalNumber() {
    const tEl = document.getElementById("totalText");
    if (!tEl) return 0;
    const num = parseFloat((tEl.textContent || "").replace(/[^\d.]/g, ""));
    return isNaN(num) ? 0 : num;
  }

  function getCartLines() {
    const box = document.getElementById("cartBox");
    if (!box) return [];
    return Array.from(box.querySelectorAll(".row"))
      .map((r) => (r.innerText || "").replace(/\s+/g, " ").replace(/\s*-\s*\+\s*$/, "").trim())
      .filter(Boolean);
  }

  function doPrint() {
    const total = getTotalNumber().toFixed(2) + " ل.س";
    const lines = getCartLines().map((x) => `<div>${x}</div>`).join("") || "<div>فاتورة</div>";
    const w = window.open("", "_blank", "width=340,height=480");
    if (!w) return window.print();
    w.document.write(
      `<html dir="rtl" lang="ar"><body style="font-family:Arial,sans-serif;padding:10px"><h3>${STORE_NAME}</h3><hr>${lines}<hr><b>الإجمالي: ${total}</b><script>window.onload=()=>{window.print();setTimeout(()=>window.close(),400);};<\/script></body></html>`
    );
    w.document.close();
  }

  function doWhatsApp() {
    const total = getTotalNumber().toFixed(2) + " ل.س";
    const lines = getCartLines().map((x) => `• ${x}`).join("\n");
    const msg = `*${STORE_NAME}*\n${lines}\n*الإجمالي:* ${total}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");
  }

  function finishAndClear() {
    const m = document.getElementById("zgCalcBox");
    if (m) m.style.display = "none";
    openModalFlag = false;

    const clearBtn = Array.from(document.querySelectorAll("button")).find((b) =>
      (b.textContent || "").trim() === "تفريغ"
    );
    if (clearBtn) clearBtn.click();

    flashCheck();
  }

  function createCalcBox() {
    if (document.getElementById("zgCalcBox")) return;
    const box = document.createElement("div");
    box.id = "zgCalcBox";
    box.style.cssText =
      "display:none;position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:2147483646;align-items:center;justify-content:center;padding:14px;";
    box.innerHTML = `
      <div style="background:#fff;color:#0f172a;width:100%;max-width:360px;border-radius:14px;padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <b>حاسبة الفاتورة</b>
          <button id="zgCalcClose" type="button" class="sec sm">إغلاق</button>
        </div>
        <div style="margin-bottom:8px;font-size:14px;">المطلوب: <b id="zgReqAmt">0.00 ل.س</b></div>
        <label for="zgPaidAmt" style="margin-top:4px;">المبلغ من الزبون:</label>
        <input id="zgPaidAmt" type="number" step="any" style="margin-bottom:10px;font-size:16px;font-weight:700;" />
        <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:10px;margin-bottom:12px;font-size:15px;font-weight:800;color:#15803d;">
          الباقي: <span id="zgChangeAmt">0.00 ل.س</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <button id="zgActPrint" type="button" class="sec sm">🖨️ طباعة</button>
          <button id="zgActWa" type="button" class="sec sm">💬 واتساب</button>
          <button id="zgActDone" type="button" class="main" style="margin-top:0;">✓ أكمل</button>
        </div>
      </div>
    `;
    document.body.appendChild(box);

    const paidInp = document.getElementById("zgPaidAmt");
    paidInp.addEventListener("input", () => {
      const req = Number(box.dataset.req || 0);
      const paid = parseFloat(paidInp.value || "0");
      const diff = (isNaN(paid) ? 0 : paid) - req;
      const chEl = document.getElementById("zgChangeAmt");
      chEl.textContent = diff >= 0 ? `${diff.toFixed(2)} ل.س` : `ناقص ${Math.abs(diff).toFixed(2)} ل.س`;
      chEl.style.color = diff >= 0 ? "#15803d" : "#dc2626";
    });

    document.getElementById("zgCalcClose").onclick = () => {
      box.style.display = "none";
      openModalFlag = false;
    };

    document.getElementById("zgActPrint").onclick = () => {
      doPrint();
      finishAndClear();
    };

    document.getElementById("zgActWa").onclick = () => {
      doWhatsApp();
      finishAndClear();
    };

    document.getElementById("zgActDone").onclick = () => {
      finishAndClear();
    };
  }

  function openCalcBox() {
    createCalcBox();
    const req = getTotalNumber();
    if (req <= 0) return;

    const box = document.getElementById("zgCalcBox");
    box.dataset.req = String(req);
    document.getElementById("zgReqAmt").textContent = `${req.toFixed(2)} ل.س`;

    const paidInp = document.getElementById("zgPaidAmt");
    paidInp.value = String(req);
    paidInp.dispatchEvent(new Event("input"));

    box.style.display = "flex";
    openModalFlag = true;
    setTimeout(() => {
      paidInp.focus();
      paidInp.select();
    }, 60);
  }

  document.addEventListener(
    "click",
    (e) => {
      if (openModalFlag) return;
      const btn = e.target && e.target.closest("button");
      if (!btn || btn.closest("#zgCalcBox")) return;
      if ((btn.textContent || "").trim() === "إتمام الفاتورة") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        openCalcBox();
      }
    },
    true
  );
})();
