(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const START_CODE = 202100000;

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

  function getStableBarcode(rawName) {
    const name = cleanName(rawName);
    if (!name) return "";
    const map = readMap();
    if (map[name]) return String(map[name]);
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

  function cleanCategoryField() {
    const catInput = document.getElementById("lumeraEditCategory");
    if (catInput && isPriceString(catInput.value)) {
      catInput.value = "";
    }
  }

  function fixEditModal() {
    const nameInput = document.getElementById("lumeraEditName");
    if (!nameInput) return;

    let bcInput = document.getElementById("lumeraEditBarcode");
    if (!bcInput) {
      const wrap = document.createElement("div");
      wrap.id = "lumeraEditBarcodeWrap";
      wrap.style.cssText = "margin-top:10px;";
      wrap.innerHTML = `
        <label for="lumeraEditBarcode" style="display:block;font-size:12px;margin-bottom:4px;">الباركود (تصاعدي من 202100000 / قابل للتعديل)</label>
        <input id="lumeraEditBarcode" type="text" style="width:100%;" />
      `;
      nameInput.parentNode.insertBefore(wrap, nameInput.nextSibling);
      bcInput = document.getElementById("lumeraEditBarcode");
    }

    const itemName = cleanName(nameInput.value);
    if (itemName && bcInput) {
      const code = getStableBarcode(itemName);
      if (bcInput.value !== code) {
        bcInput.value = code;
      }
    }

    cleanCategoryField();

    const saveBtn = document.getElementById("lumeraEditSave");
    if (saveBtn && !saveBtn.dataset.bcBound) {
      saveBtn.dataset.bcBound = "1";
      saveBtn.addEventListener("click", () => {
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

      const code = getStableBarcode(txt);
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

  document.addEventListener("click", () => {
    setTimeout(runAll, 50);
    setTimeout(runAll, 250);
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
