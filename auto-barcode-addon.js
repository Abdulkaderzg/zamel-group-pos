(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const START_CODE = 202100000;
  const MAIN_CATEGORIES = ["مشروبات", "وافل وكريب", "مواد جاهزة"];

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

  function inferCategory(rawName, currentCat) {
    const cat = String(currentCat || "").trim();
    if (MAIN_CATEGORIES.includes(cat)) return cat;

    const text = `${String(rawName || "")} ${cat}`.toLowerCase();

    const waffleCrepeKw = ["وافل", "كريب", "waffle", "crepe", "بانكيك", "pancake"];
    if (waffleCrepeKw.some((kw) => text.includes(kw.toLowerCase()))) {
      return "وافل وكريب";
    }

    const drinksKw = [
      "مشروبات",
      "مشروب",
      "عصير",
      "موهيتو",
      "ميلك شيك",
      "فرابتشينو",
      "لاتيه",
      "كابتشينو",
      "إسبريسو",
      "اسبريسو",
      "موكا",
      "قهوة",
      "شاي",
      "هوت شوكولا",
      "سلاش",
      "آيس",
      "ايس"
    ];
    if (drinksKw.some((kw) => text.includes(kw.toLowerCase()))) {
      return "مشروبات";
    }

    return "مواد جاهزة";
  }

  function getOrAssignBarcode(rawName, existingBarcode) {
    const name = cleanName(rawName);
    const map = readMap();

    if (existingBarcode && String(existingBarcode).trim()) {
      const val = String(existingBarcode).trim();
      if (name && !map[name]) {
        map[name] = val;
        writeMap(map);
      }
      return val;
    }

    if (!name) return "";
    if (map[name]) return String(map[name]);

    const code = getNextSequentialBarcode();
    map[name] = code;
    writeMap(map);
    return code;
  }

  function saveBarcodeForName(rawName, bcVal) {
    const name = cleanName(rawName);
    const bc = String(bcVal || "").trim();
    if (!name || !bc) return;
    const map = readMap();
    map[name] = bc;
    writeMap(map);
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
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <label for="lumeraEditBarcode" style="font-size:12px;margin:0;">الباركود (من 202100000 وتصاعدياً)</label>
          <button id="lumeraGenSeqBtn" type="button" class="sec sm" style="padding:2px 8px;font-size:11px;">ترقيم 2021...</button>
        </div>
        <input id="lumeraEditBarcode" type="text" style="width:100%;" />
      `;
      nameInput.parentNode.insertBefore(wrap, nameInput.nextSibling);
      bcInput = document.getElementById("lumeraEditBarcode");

      bcInput.addEventListener("input", () => {
        saveBarcodeForName(nameInput.value, bcInput.value);
      });

      const genBtn = document.getElementById("lumeraGenSeqBtn");
      if (genBtn) {
        genBtn.addEventListener("click", () => {
          const nextCode = getNextSequentialBarcode();
          bcInput.value = nextCode;
          saveBarcodeForName(nameInput.value, nextCode);
        });
      }
    }

    const itemName = cleanName(nameInput.value);
    if (itemName && bcInput && !bcInput.value.trim()) {
      bcInput.value = getOrAssignBarcode(itemName, "");
    }

    const catInput = document.getElementById("lumeraEditCategory");
    if (catInput) {
      catInput.value = inferCategory(itemName, catInput.value);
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

      const code = getOrAssignBarcode(txt, "");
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
    setTimeout(runAll, 60);
    setTimeout(runAll, 300);
  });

  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "lumeraEditName") {
      const catInput = document.getElementById("lumeraEditCategory");
      if (catInput) {
        catInput.value = inferCategory(e.target.value, "");
      }
    }
  });
})();
