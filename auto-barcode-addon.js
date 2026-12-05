(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const START_CODE = 202100000;

  let lastClickedRowId = "";

  function readMap() {
    try {
      const d = JSON.parse(localStorage.getItem(BC_MAP_KEY) || "{}");
      return d && typeof d === "object" ? d : {};
    } catch (_) {
      return {};
    }
  }

  function writeMap(map) {
    try {
      localStorage.setItem(BC_MAP_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function getNextSequentialBarcode() {
    let seq = Number(localStorage.getItem(BC_SEQ_KEY));
    if (!Number.isFinite(seq) || seq < START_CODE) {
      seq = START_CODE;
    }
    const assigned = seq;
    localStorage.setItem(BC_SEQ_KEY, String(assigned + 1));
    return String(assigned);
  }

  function cleanName(raw) {
    return String(raw || "")
      .split("•")[0]
      .replace(/🔖\s*\d+/g, "")
      .trim();
  }

  function getBarcodeForItem(rawName, forceSeq = false) {
    const name = cleanName(rawName);
    if (!name) return "";
    const map = readMap();
    if (!forceSeq && map[name] && String(map[name]).startsWith("2021")) {
      return String(map[name]);
    }
    const code = getNextSequentialBarcode();
    map[name] = code;
    writeMap(map);
    return code;
  }

  function isPriceString(val) {
    const t = String(val || "").trim();
    if (!t) return false;
    return /ل\.س|ر\.س|\$|€|sar|aed|usd/i.test(t) || /^\d+(\.\d+)?$/.test(t);
  }

  function resolveProductId(nameText) {
    const clean = cleanName(nameText);
    const list = Array.isArray(window.__lumeraProducts) ? window.__lumeraProducts : [];
    const found = list.find((p) => {
      if (!p) return false;
      const pName = cleanName(p.name || p.title || "");
      return pName && (pName === clean || clean.startsWith(pName));
    });
    if (found && (found.id || found.product_id)) {
      return String(found.id || found.product_id);
    }
    if (lastClickedRowId) return lastClickedRowId;
    return "";
  }

  function syncProductIdOnModal(modal) {
    if (!modal) return;
    const nameVal = ((document.getElementById("lumeraEditName") || {}).value) || "";
    const resolvedId = resolveProductId(nameVal);
    if (!resolvedId) return;

    modal.dataset.productId = resolvedId;
    modal.dataset.itemId = resolvedId;
    if (window.__lumeraEditingProduct && typeof window.__lumeraEditingProduct === "object") {
      if (!window.__lumeraEditingProduct.id) window.__lumeraEditingProduct.id = resolvedId;
    }
  }

  function cleanCategoryField() {
    const catInput = document.getElementById("lumeraEditCategory");
    if (catInput && isPriceString(catInput.value)) {
      catInput.value = "";
    }
  }

  function fixEditModal() {
    const modal = document.getElementById("lumeraEditProductModal");
    const nameInput = document.getElementById("lumeraEditName");
    if (!modal || !nameInput) return;

    syncProductIdOnModal(modal);

    let bcInput = document.getElementById("lumeraEditBarcode");
    if (!bcInput) {
      const wrap = document.createElement("div");
      wrap.id = "lumeraEditBarcodeWrap";
      wrap.style.cssText = "margin-top:10px;";
      wrap.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <label for="lumeraEditBarcode" style="font-size:12px;margin:0;">الباركود (تصاعدي من 202100000 / قابل للتعديل)</label>
          <button id="lumeraGenSeqBtn" type="button" class="sec sm" style="padding:2px 8px;font-size:11px;">ترقيم 2021...</button>
        </div>
        <input id="lumeraEditBarcode" type="text" style="width:100%;" />
      `;
      nameInput.parentNode.insertBefore(wrap, nameInput.nextSibling);
      bcInput = document.getElementById("lumeraEditBarcode");

      const genBtn = document.getElementById("lumeraGenSeqBtn");
      if (genBtn) {
        genBtn.addEventListener("click", () => {
          const currentName = cleanName((document.getElementById("lumeraEditName") || {}).value);
          const nextCode = getNextSequentialBarcode();
          if (bcInput) bcInput.value = nextCode;
          if (currentName) {
            const map = readMap();
            map[currentName] = nextCode;
            writeMap(map);
          }
        });
      }
    }

    const itemName = cleanName(nameInput.value);
    if (itemName && bcInput) {
      const code = getBarcodeForItem(itemName, false);
      if (bcInput.value !== code) {
        bcInput.value = code;
      }
    }

    cleanCategoryField();

    const saveBtn = document.getElementById("lumeraEditSave");
    if (saveBtn && !saveBtn.dataset.bcBound) {
      saveBtn.dataset.bcBound = "1";
      saveBtn.addEventListener("click", () => {
        syncProductIdOnModal(modal);
        const finalName = cleanName((document.getElementById("lumeraEditName") || {}).value);
        const finalBc = ((document.getElementById("lumeraEditBarcode") || {}).value || "").trim();
        if (finalName && finalBc) {
          const map = readMap();
          map[finalName] = finalBc;
          writeMap(map);
        }
        cleanCategoryField();
      });
    }
  }

  function fixCartBarcodes() {
    const headings = Array.from(document.querySelectorAll("h2, h3, div, b, strong")).filter(
      (el) => (el.textContent || "").trim() === "الفاتورة الحالية"
    );
    const cartBox = headings.length
      ? headings[0].closest(".card, section, div[class*='card'], div[class*='cart']") ||
        headings[0].parentElement
      : null;

    const scope = cartBox || document.body;
    const allBold = scope.querySelectorAll("b, strong");

    for (let i = 0; i < allBold.length; i++) {
      const bEl = allBold[i];
      const txt = cleanName(bEl.textContent);
      if (!txt || txt === "الفاتورة الحالية" || txt.length > 60) continue;

      const code = getBarcodeForItem(txt, false);
      if (!code) continue;

      const nextEl = bEl.nextElementSibling;
      if (nextEl && nextEl.classList && nextEl.classList.contains("lumera-cart-bc")) {
        nextEl.textContent = `🔖 ${code}`;
      } else {
        const bcDiv = document.createElement("div");
        bcDiv.className = "lumera-cart-bc";
        bcDiv.textContent = `🔖 ${code}`;
        bcDiv.style.cssText =
          "font-size:11px;color:#475569;font-weight:700;margin-top:2px;margin-bottom:2px;";
        bEl.parentNode.insertBefore(bcDiv, bEl.nextSibling);
      }
    }
  }

  function runAll() {
    fixEditModal();
    fixCartBarcodes();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      runAll();
      setTimeout(runAll, 200);
      setTimeout(runAll, 600);
    });
  } else {
    runAll();
    setTimeout(runAll, 200);
    setTimeout(runAll, 600);
  }

  document.addEventListener("click", (e) => {
    const row = e.target.closest("[data-id], [data-item-id], .row, .item-row");
    if (row) {
      lastClickedRowId =
        row.getAttribute("data-id") || row.getAttribute("data-item-id") || lastClickedRowId;
    }
    setTimeout(runAll, 60);
    setTimeout(runAll, 300);
    setTimeout(cleanCategoryField, 550);
  });

  document.addEventListener("focusin", (e) => {
    if (e.target && e.target.id === "lumeraEditCategory") {
      cleanCategoryField();
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "lumeraEditCategory" && isPriceString(e.target.value)) {
      e.target.value = "";
    }
  });
})();
