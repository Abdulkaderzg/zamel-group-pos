(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const INV_EDITS_KEY = `zg_invoice_edits_${STORE_ID}`;

  let targetInvoiceEl = null;

  function readEdits() {
    try {
      const d = JSON.parse(localStorage.getItem(INV_EDITS_KEY) || "{}");
      return d && typeof d === "object" ? d : {};
    } catch (_) {
      return {};
    }
  }

  function writeEdits(map) {
    try {
      localStorage.setItem(INV_EDITS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function buildInvoiceEditModal() {
    if (document.getElementById("lumeraEditInvoiceModal")) return;

    const modal = document.createElement("div");
    modal.id = "lumeraEditInvoiceModal";
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "background:rgba(15,23,42,0.72)",
      "z-index:2147483647",
      "align-items:center",
      "justify-content:center",
      "padding:14px"
    ].join(";");

    modal.innerHTML = `
      <div style="background:#fff;color:#0f172a;width:100%;max-width:410px;border-radius:14px;padding:16px;box-shadow:0 18px 36px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <b style="font-size:15px;">تعديل الفاتورة</b>
          <button id="lumeraInvEditClose" type="button" class="sec sm">إغلاق</button>
        </div>

        <label for="lumeraInvNoInput">رقم الفاتورة</label>
        <input id="lumeraInvNoInput" type="text" />

        <label for="lumeraInvTotalInput" style="margin-top:10px;">الإجمالي الجديد (ل.س)</label>
        <input id="lumeraInvTotalInput" type="number" step="0.01" />

        <label for="lumeraInvNoteInput" style="margin-top:10px;">ملاحظات / تعديل الأصناف</label>
        <textarea id="lumeraInvNoteInput" rows="3" style="width:100%;"></textarea>

        <button id="lumeraInvEditSave" type="button" class="main" style="margin-top:12px;">حفظ تعديل الفاتورة</button>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("lumeraInvEditClose").onclick = () => {
      modal.style.display = "none";
      targetInvoiceEl = null;
    };

    document.getElementById("lumeraInvEditSave").onclick = () => {
      if (!targetInvoiceEl) return;
      const invNo = (document.getElementById("lumeraInvNoInput").value || "LUM-0001").trim();
      const newTotal = (document.getElementById("lumeraInvTotalInput").value || "0").trim();
      const note = (document.getElementById("lumeraInvNoteInput").value || "").trim();

      const edits = readEdits();
      edits[invNo] = { invNo, newTotal, note, updatedAt: new Date().toISOString() };
      writeEdits(edits);

      applyEditsToInvoices();
      document.getElementById("lumeraEditInvoiceModal").style.display = "none";
      targetInvoiceEl = null;
    };
  }

  function findInvoiceContainers() {
    const candidates = Array.from(
      document.querySelectorAll("#receipt, #invoiceBox, .receipt, .invoice, #ordersList .row, #salesList .row")
    );
    return candidates.filter((el) => el && el.offsetParent !== null);
  }

  function applyEditsToInvoices() {
    const edits = readEdits();
    const containers = findInvoiceContainers();

    containers.forEach((box, idx) => {
      if (box.querySelector(".lumera-edit-inv-btn")) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sec sm lumera-edit-inv-btn";
      btn.textContent = "✏️ تعديل فاتورة";
      btn.style.cssText = "margin-top:8px;";
      btn.onclick = (e) => {
        e.stopPropagation();
        targetInvoiceEl = box;
        const defaultNo = window.__lumeraCurrentInvoiceNo || `LUM-${String(idx + 1).padStart(4, "0")}`;
        const existing = edits[defaultNo] || {};
        document.getElementById("lumeraInvNoInput").value = existing.invNo || defaultNo;
        document.getElementById("lumeraInvTotalInput").value = existing.newTotal || "";
        document.getElementById("lumeraInvNoteInput").value = existing.note || "";
        document.getElementById("lumeraEditInvoiceModal").style.display = "flex";
      };
      box.appendChild(btn);

      Object.values(edits).forEach((ed) => {
        if (!ed || !ed.invNo) return;
        let tag = box.querySelector(`[data-inv-edit="${ed.invNo}"]`);
        if (!tag) {
          tag = document.createElement("div");
          tag.setAttribute("data-inv-edit", ed.invNo);
          tag.style.cssText =
            "margin-top:6px;padding:6px 8px;border-radius:8px;background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;font-size:12px;font-weight:700;";
          box.appendChild(tag);
        }
        tag.textContent = `فاتورة ${ed.invNo} — الإجمالي المعدّل: ${ed.newTotal} ل.س${ed.note ? ` (${ed.note})` : ""}`;
      });
    });
  }

  function start() {
    buildInvoiceEditModal();
    applyEditsToInvoices();
    const obs = new MutationObserver(() => applyEditsToInvoices());
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(applyEditsToInvoices, 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
