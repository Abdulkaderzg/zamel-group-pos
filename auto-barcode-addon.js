(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;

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

  function generateCode(seedStr) {
    let hash = 0;
    const s = String(seedStr || "LUMERA");
    for (let i = 0; i < s.length; i++) {
      hash = (hash * 31 + s.charCodeAt(i)) % 100000000;
    }
    return `290${String(hash).padStart(8, "0")}`;
  }

  function getStableBarcode(key) {
    const clean = String(key || "").split("•")[0].replace(/🔖\s*290\d+/g, "").trim();
    if (!clean) return "";
    const map = readMap();
    if (map[clean]) return map[clean];
    const code = generateCode(`${STORE_ID}_${clean}`);
    map[clean] = code;
    writeMap(map);
    return code;
  }

  function isPriceText(val) {
    const t = String(val || "").trim();
    if (!t) return false;
    return /ل\.س|ر\.س|\$|€|sar|aed|usd/i.test(t) || /^\d+(\.\d+)?$/.test(t);
  }

  function cleanCategoryField() {
    const catInput = document.getElementById("lumeraEditCategory");
    if (catInput && isPriceText(catInput.value)) {
      catInput.value = "";
    }
  }

  function tagCartItems() {
    const cartRoot = document.getElementById("cart") || document.body;
    const rows = cartRoot.querySelectorAll(".row, .cart-item, #cartItems > div, #cartList > div");

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.querySelector(".lumera-cart-bc")) continue;

      const nameEl = row.querySelector("b, strong, .name, .item-name");
      const name = (nameEl ? nameEl.textContent : "").split("•")[0].replace(/🔖\s*290\d+/g, "").trim();
      if (!name || name.length > 80) continue;

      const code = getStableBarcode(name);
      if (!code) continue;

      const sub = document.createElement("div");
      sub.className = "lumera-cart-bc";
      sub.textContent = `🔖 ${code}`;
      sub.style.cssText =
        "margin-top:2px;font-size:11px;color:#475569;font-weight:600;line-height:1.2;";

      if (nameEl && nameEl.parentNode) {
        nameEl.parentNode.insertBefore(sub, nameEl.nextSibling);
      }
    }
  }

  function syncEditModal() {
    const modal = document.getElementById("lumeraEditProductModal");
    const nameInput = document.getElementById("lumeraEditName");
    if (!modal || !nameInput) return;

    let bcInput = document.getElementById("lumeraEditBarcode");
    if (!bcInput) {
      const wrap = document.createElement("div");
      wrap.id = "lumeraEditBarcodeWrap";
      wrap.style.cssText = "margin-top:10px;";
      wrap.innerHTML = `
        <label for="lumeraEditBarcode" style="display:block;font-size:12px;margin-bottom:4px;">الباركود (تلقائي / قابل للتعديل)</label>
        <input id="lumeraEditBarcode" type="text" style="width:100%;" />
      `;
      nameInput.parentNode.insertBefore(wrap, nameInput.nextSibling);
      bcInput = document.getElementById("lumeraEditBarcode");
    }

    const rawName = (nameInput.value || "").split("•")[0].replace(/🔖\s*290\d+/g, "").trim();
    if (rawName && bcInput) {
      const existingMap = readMap();
      if (existingMap[rawName]) {
        bcInput.value = existingMap[rawName];
      } else if (!bcInput.value.trim()) {
        bcInput.value = getStableBarcode(rawName);
      }
    }

    cleanCategoryField();

    const saveBtn = document.getElementById("lumeraEditSave");
    if (saveBtn && !saveBtn.dataset.bcHooked) {
      saveBtn.dataset.bcHooked = "1";
      saveBtn.addEventListener("click", () => {
        const finalName = (((document.getElementById("lumeraEditName") || {}).value) || "")
          .split("•")[0]
          .trim();
        const finalBc = (((document.getElementById("lumeraEditBarcode") || {}).value) || "").trim();
        if (finalName && finalBc) {
          const map = readMap();
          map[finalName] = finalBc;
          writeMap(map);
        }
        cleanCategoryField();
      });
    }
  }

  function runLight() {
    setTimeout(() => {
      tagCartItems();
      syncEditModal();
    }, 150);
    setTimeout(() => {
      tagCartItems();
      syncEditModal();
    }, 550);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runLight, { once: true });
  } else {
    runLight();
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("button, [role='tab'], .tab, .row, .card, .product-card")) {
      setTimeout(() => {
        tagCartItems();
        syncEditModal();
      }, 150);
      setTimeout(tagCartItems, 450);
    }
  });
})();
