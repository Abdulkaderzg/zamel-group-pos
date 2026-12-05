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

  function generateCodeFromSeed(seedStr) {
    let hash = 0;
    const s = String(seedStr || "LUMERA");
    for (let i = 0; i < s.length; i++) {
      hash = (hash * 31 + s.charCodeAt(i)) % 100000000;
    }
    const body = String(hash).padStart(8, "0");
    return `290${body}`;
  }

  function ensureBarcode(idOrName) {
    const cleanKey = String(idOrName || "").trim();
    if (!cleanKey) return "";
    const map = readMap();
    if (map[cleanKey]) return map[cleanKey];
    const code = generateCodeFromSeed(`${STORE_ID}_${cleanKey}`);
    map[cleanKey] = code;
    writeMap(map);
    return code;
  }

  function attachBarcodesToProducts() {
    const list = Array.isArray(window.__lumeraProducts) ? window.__lumeraProducts : [];
    list.forEach((p) => {
      if (!p) return;
      const existing = p.barcode || p.sku || p.code;
      const code = existing ? String(existing).trim() : ensureBarcode(p.id || p.name);
      if (!p.barcode && code) p.barcode = code;
      if (p.id) ensureBarcode(p.id);
      if (p.name) ensureBarcode(p.name);
    });

    document.querySelectorAll("#itemsList .row").forEach((row) => {
      const nameEl = row.querySelector("b");
      const name = (nameEl ? nameEl.textContent : "").trim();
      if (!name) return;
      const code = ensureBarcode(name);
      if (!row.querySelector(".lumera-bc-tag")) {
        const badge = document.createElement("span");
        badge.className = "lumera-bc-tag";
        badge.textContent = `🔖 ${code}`;
        badge.style.cssText =
          "font-size:11px;padding:2px 6px;border-radius:6px;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;flex-shrink:0;";
        if (nameEl && nameEl.parentNode) {
          nameEl.parentNode.appendChild(badge);
        }
      }
    });

    // إصلاح القراءة الخاطئة للقسم في نافذة التعديل إذا وجدت
    const catInput = document.getElementById("lumeraEditCategory");
    if (catInput && catInput.value.includes("ل.س")) {
      catInput.value = "";
    }
  }

  function start() {
    attachBarcodesToProducts();
    const obs = new MutationObserver(() => attachBarcodesToProducts());
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(attachBarcodesToProducts, 400);
    setTimeout(attachBarcodesToProducts, 1400);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
