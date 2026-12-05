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
    if (bcLabel) {
      if (bcLabel.htmlFor) {
        const el = document.getElementById(bcLabel.htmlFor);
        if (el) return el;
      }
      const parent = bcLabel.parentElement;
      if (parent) {
        const inp = parent.querySelector("input");
        if (inp) return inp;
      }
    }
    return null;
  }

  function syncAddFormBarcode() {
    const bcInput = findAddBarcodeInput();
    if (!bcInput) return;

    const labels = Array.from(document.querySelectorAll("label"));
    const nameLabel = labels.find((l) => (l.textContent || "").trim() === "اسم الصنف");
    let itemName = "";
    if (nameLabel && nameLabel.parentElement) {
      const nInp = nameLabel.parentElement.querySelector("input");
      if (nInp) itemName = cleanName(nInp.value);
    }

    if (!isValid2021(bcInput.value)) {
      bcInput.value = getBarcodeForName(itemName);
      bcInput.dispatchEvent(new Event("input", { bubbles: true }));
      bcInput.dispatchEvent(new Event("change", { bubbles: true }));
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

  function runSync() {
    syncAddFormBarcode();
    syncEditModalBarcode();
  }

  document.addEventListener("click", (e) => {
    const txt = (e.target && e.target.textContent) || "";
    if (txt.includes("توليد") || txt.includes("حفظ الصنف") || txt.includes("تعديل")) {
      setTimeout(runSync, 40);
      setTimeout(runSync, 180);
    } else {
      setTimeout(runSync, 120);
    }
  });

  document.addEventListener("input", () => {
    setTimeout(syncAddFormBarcode, 50);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(runSync, 200));
  } else {
    setTimeout(runSync, 200);
  }
})();
