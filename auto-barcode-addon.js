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

  function getOrCreateBarcode(key) {
    const clean = String(key || "").trim();
    if (!clean) return "";
    const map = readMap();
    if (map[clean]) return map[clean];
    const code = generateCode(`${STORE_ID}_${clean}`);
    map[clean] = code;
    writeMap(map);
    return code;
  }

  function ensureEditModalBarcodeField() {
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

    const itemName = (nameInput.value || "").trim();
    if (itemName && bcInput) {
      bcInput.value = getOrCreateBarcode(itemName);
    }

    const catInput = document.getElementById("lumeraEditCategory");
    if (catInput && (catInput.value.includes("ل.س") || /^\d+(\.\d+)?\s*ل\.س/.test(catInput.value.trim()))) {
      catInput.value = "";
    }

    const saveBtn = document.getElementById("lumeraEditSave");
    if (saveBtn && !saveBtn.dataset.bcHooked) {
      saveBtn.dataset.bcHooked = "1";
      saveBtn.addEventListener("click", () => {
        const finalName = ((document.getElementById("lumeraEditName") || {}).value || "").trim();
        const finalBc = ((document.getElementById("lumeraEditBarcode") || {}).value || "").trim();
        if (finalName && finalBc) {
          const map = readMap();
          map[finalName] = finalBc;
          writeMap(map);
        }
      });
    }
  }

  function tagItemRows() {
    const list = Array.isArray(window.__lumeraProducts) ? window.__lumeraProducts : [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p) continue;
      const code = p.barcode || p.sku || p.code || getOrCreateBarcode(p.id || p.name);
      if (code && !p.barcode) p.barcode = code;
      if (p.name) getOrCreateBarcode(p.name);
    }

    const rows = document.querySelectorAll("#itemsList .row, #itemsList > div, .item-row, [data-item-id]");
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.querySelector(".lumera-bc-tag")) continue;
      const titleEl = row.querySelector("b, strong, h3, h4, .name, .item-name");
      const name = (titleEl ? titleEl.textContent : "").replace(/🔖\s*290\d+/g, "").trim();
      if (!name || name.length > 80) continue;
      const code = getOrCreateBarcode(name);
      if (!code) continue;

      const tag = document.createElement("span");
      tag.className = "lumera-bc-tag";
      tag.textContent = `🔖 ${code}`;
      tag.style.cssText =
        "display:inline-block;margin-inline-start:6px;font-size:11px;padding:2px 6px;border-radius:6px;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;";
      if (titleEl && titleEl.parentNode) {
        titleEl.parentNode.appendChild(tag);
      }
    }

    ensureEditModalBarcodeField();
  }

  function runLight() {
    setTimeout(tagItemRows, 200);
    setTimeout(tagItemRows, 900);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runLight, { once: true });
  } else {
    runLight();
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("button, [role='tab'], .tab, .row")) {
      setTimeout(tagItemRows, 200);
    }
  });
})();
