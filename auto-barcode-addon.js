(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const START_CODE = 202100000;
  const PREFIX = "2021";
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

  function isValid2021Barcode(code) {
    const s = String(code || "").trim();
    if (!s.startsWith(PREFIX)) return false;
    const n = Number(s);
    return Number.isFinite(n) && n >= START_CODE;
  }

  function syncSeqWithExistingMap(map) {
    let seq = Number(localStorage.getItem(BC_SEQ_KEY));
    if (!Number.isFinite(seq) || seq < START_CODE) {
      seq = START_CODE;
    }
    Object.values(map || {}).forEach((val) => {
      if (isValid2021Barcode(val)) {
        const n = Number(String(val).trim());
        if (n >= seq) {
          seq = n + 1;
        }
      }
    });
    localStorage.setItem(BC_SEQ_KEY, String(seq));
    return seq;
  }

  function getNextSequentialBarcode() {
    const map = readMap();
    let seq = syncSeqWithExistingMap(map);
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

  function getOrAssign2021Barcode(rawName) {
    const name = cleanName(rawName);
    if (!name) return "";

    const map = readMap();
    if (map[name] && isValid2021Barcode(map[name])) {
      return String(map[name]).trim();
    }

    const nextCode = getNextSequentialBarcode();
    map[name] = nextCode;
    writeMap(map);
    return nextCode;
  }

  function save2021BarcodeForName(rawName, bcVal) {
    const name = cleanName(rawName);
    const bc = String(bcVal || "").trim();
    if (!name) return;

    const map = readMap();
    if (isValid2021Barcode(bc)) {
      map[name] = bc;
      writeMap(map);
      syncSeqWithExistingMap(map);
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
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <label for="lumeraEditBarcode" style="font-size:12px;margin:0;">الباركود (تصاعدي من 202100000)</label>
          <button id="lumeraGenSeqBtn" type="button" class="sec sm" style="padding:2px 8px;font-size:11px;">ترقيم 2021...</button>
        </div>
        <input id="lumeraEditBarcode" type="text" style="width:100%;" />
      `;
      nameInput.parentNode.insertBefore(wrap, nameInput.nextSibling);
      bcInput = document.getElementById("lumeraEditBarcode");

      bcInput.addEventListener("input", () => {
        save2021BarcodeForName(nameInput.value, bcInput.value);
      });

      const genBtn = document.getElementById("lumeraGenSeqBtn");
      if (genBtn) {
        genBtn.addEventListener("click", () => {
          const nextCode = getNextSequentialBarcode();
          bcInput.value = nextCode;
          save2021BarcodeForName(nameInput.value, nextCode);
        });
      }
    }

    const itemName = cleanName(nameInput.value);
    if (itemName && bcInput) {
      const code = getOrAssign2021Barcode(itemName);
      if (bcInput.value !== code) {
        bcInput.value = code;
      }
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

      const code = getOrAssign2021Barcode(txt);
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
      const bcInput = document.getElementById("lumeraEditBarcode");
      if (bcInput && cleanName(e.target.value)) {
        bcInput.value = getOrAssign2021Barcode(e.target.value);
      }
    }
  });
})();
