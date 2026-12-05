(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const START_CODE = 202100000;
  const PREFIX = "2021";

  function toEnglishDigits(str) {
    return String(str || "")
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/,/g, ".")
      .trim();
  }

  function normalizeNumberInput(el) {
    if (!el || el.tagName !== "INPUT") return;
    if (el.id === "pPrice" || el.id === "pQty" || el.id === "pCost" || el.type === "number") {
      const cleaned = toEnglishDigits(el.value);
      if (cleaned !== el.value) {
        el.value = cleaned;
      }
    }
  }

  document.addEventListener("input", (e) => normalizeNumberInput(e.target), true);
  document.addEventListener("change", (e) => normalizeNumberInput(e.target), true);
  document.addEventListener(
    "click",
    () => {
      normalizeNumberInput(document.getElementById("pPrice"));
      normalizeNumberInput(document.getElementById("pQty"));
      normalizeNumberInput(document.getElementById("pCost"));
    },
    true
  );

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

  function isValid2021(code) {
    const s = String(code || "").trim();
    if (!s.startsWith(PREFIX)) return false;
    const n = Number(s);
    return Number.isFinite(n) && n >= START_CODE;
  }

  function getNext2021Barcode() {
    const map = readMap();
    let seq = Number(localStorage.getItem(BC_SEQ_KEY));
    if (!Number.isFinite(seq) || seq < START_CODE) {
      seq = START_CODE;
    }
    Object.values(map).forEach((v) => {
      if (isValid2021(v)) {
        const n = Number(String(v).trim());
        if (n >= seq) seq = n + 1;
      }
    });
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

  function getBarcodeForName(rawName) {
    const name = cleanName(rawName);
    const map = readMap();
    if (name && map[name] && isValid2021(map[name])) {
      return String(map[name]).trim();
    }
    const code = getNext2021Barcode();
    if (name) {
      map[name] = code;
      writeMap(map);
    }
    return code;
  }

  function syncAddFormBarcode() {
    const labels = Array.from(document.querySelectorAll("label"));
    const bcLabel = labels.find((l) => (l.textContent || "").includes("باركود الصنف"));
    const bcInput = bcLabel && bcLabel.parentElement ? bcLabel.parentElement.querySelector("input") : null;
    if (!bcInput) return;

    const nameInp = document.getElementById("pName");
    if (!isValid2021(bcInput.value)) {
      bcInput.value = getBarcodeForName(nameInp ? nameInp.value : "");
    }
  }

  function syncEditModalBarcode() {
    const nameInput = document.getElementById("lumeraEditName");
    if (!nameInput) return;

    let bcInput = document.getElementById("lumeraEditBarcode");
    if (!bcInput) {
      const wrap = document.createElement("div");
      wrap.id = "lumeraEditBarcodeWrap";
      wrap.style.cssText = "margin-top:10px;";
      wrap.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <label for="lumeraEditBarcode" style="font-size:12px;margin:0;">الباركود (تصاعدي من 202100000)</label>
          <button id="lumeraGenSeqBtn" type="button" class="sec sm" style="padding:2px 8px;font-size:11px;">ترقيم 2021...</button>
        </div>
        <input id="lumeraEditBarcode" type="text" style="width:100%;" />
      `;
      nameInput.parentNode.insertBefore(wrap, nameInput.nextSibling);
      bcInput = document.getElementById("lumeraEditBarcode");

      const genBtn = document.getElementById("lumeraGenSeqBtn");
      if (genBtn) {
        genBtn.addEventListener("click", () => {
          const code = getNext2021Barcode();
          bcInput.value = code;
          const nm = cleanName(nameInput.value);
          if (nm) {
            const map = readMap();
            map[nm] = code;
            writeMap(map);
          }
        });
      }
    }

    const nm = cleanName(nameInput.value);
    if (!isValid2021(bcInput.value)) {
      bcInput.value = getBarcodeForName(nm);
    }
  }

  function fixCartBarcodes() {
    const cartBox = document.getElementById("cartBox");
    if (!cartBox) return;

    const rows = cartBox.querySelectorAll(".row");
    rows.forEach((row) => {
      const bEl = row.querySelector("b, strong");
      if (!bEl) return;
      const txt = cleanName(bEl.textContent);
      if (!txt || txt.length > 60) return;

      const code = getBarcodeForName(txt);
      if (!code) return;

      let bcDiv = row.querySelector(".lumera-cart-bc");
      if (!bcDiv) {
        bcDiv = document.createElement("div");
        bcDiv.className = "lumera-cart-bc";
        bcDiv.style.cssText = "font-size:11px;color:#475569;font-weight:700;margin-top:2px;";
        bEl.parentNode.insertBefore(bcDiv, bEl.nextSibling);
      }
      bcDiv.textContent = `🔖 ${code}`;
    });
  }

  function runAll() {
    syncAddFormBarcode();
    syncEditModalBarcode();
    fixCartBarcodes();
  }

  document.addEventListener("click", (e) => {
    const txt = ((e.target && e.target.textContent) || "").trim();
    if (txt.includes("حفظ الصنف")) return;
    setTimeout(runAll, 120);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(runAll, 250));
  } else {
    setTimeout(runAll, 250);
  }
})();
