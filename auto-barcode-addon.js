(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const START_CODE = 202100000;
  const PREFIX = "2021";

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

  function findAddBarcodeInput() {
    const labels = Array.from(document.querySelectorAll("label"));
    const bcLabel = labels.find((l) => (l.textContent || "").includes("باركود الصنف"));
    if (bcLabel && bcLabel.parentElement) {
      return bcLabel.parentElement.querySelector("input");
    }
    return null;
  }

  function syncAddFormBarcode() {
    const bcInput = findAddBarcodeInput();
    if (!bcInput) return;
    if (!isValid2021(bcInput.value)) {
      const labels = Array.from(document.querySelectorAll("label"));
      const nameLabel = labels.find((l) => (l.textContent || "").trim() === "اسم الصنف");
      const nameInp =
        nameLabel && nameLabel.parentElement ? nameLabel.parentElement.querySelector("input") : null;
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

      const code = getBarcodeForName(txt);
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
    syncAddFormBarcode();
    syncEditModalBarcode();
    fixCartBarcodes();
  }

  document.addEventListener("click", (e) => {
    const txt = ((e.target && e.target.textContent) || "").trim();
    if (txt.includes("حفظ الصنف")) return;
    if (txt.includes("توليد")) {
      setTimeout(syncAddFormBarcode, 50);
    } else if (txt.includes("تعديل")) {
      setTimeout(syncEditModalBarcode, 120);
    } else {
      setTimeout(fixCartBarcodes, 120);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(runAll, 300));
  } else {
    setTimeout(runAll, 300);
  }
})();
