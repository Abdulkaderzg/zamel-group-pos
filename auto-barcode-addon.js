(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BC_MAP_KEY = `zg_auto_barcodes_${STORE_ID}`;
  const BC_SEQ_KEY = `zg_auto_barcode_seq_${STORE_ID}`;
  const ITEMS_OVERRIDE_KEY = `zg_items_overrides_${STORE_ID}`;
  const START_CODE = 202100000;

  let lastClickedId = "";
  let lastClickedRowEl = null;

  function readJson(key, fallback) {
    try {
      const d = JSON.parse(localStorage.getItem(key) || "null");
      return d && typeof d === "object" ? d : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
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

  function isPriceOrNumberOnly(val) {
    const t = String(val || "").trim();
    if (!t) return true;
    return /ل\.س|ر\.س|\$|€|sar|aed|usd/i.test(t) || /^\d+(\.\d+)?$/.test(t);
  }

  function inferCategory(rawName, currentCat) {
    const cat = String(currentCat || "").trim();
    if (cat && !isPriceOrNumberOnly(cat)) return cat;

    const name = String(rawName || "").trim();
    if (!name) return "";

    const categoryRules = [
      { category: "وافل", keywords: ["وافل", "waffle"] },
      { category: "كريب", keywords: ["كريب", "crepe"] },
      { category: "بانكيك", keywords: ["بانكيك", "pancake"] },
      {
        category: "مشروبات",
        keywords: [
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
        ]
      },
      {
        category: "حلويات",
        keywords: [
          "حلويات",
          "حلو",
          "كيك",
          "تشيز",
          "تارت",
          "بوظة",
          "آيس كريم",
          "ايس كريم",
          "تيراميسو"
        ]
      },
      {
        category: "إضافات",
        keywords: ["إضافات", "اضافات", "إضافة", "اضافة", "صوص", "نوتيلا", "لوتس", "كراميل"]
      }
    ];

    const lower = name.toLowerCase();
    for (let i = 0; i < categoryRules.length; i++) {
      const rule = categoryRules[i];
      if (rule.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
        return rule.category;
      }
    }

    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const last = parts[parts.length - 1];
      if (last && !isPriceOrNumberOnly(last) && last.length >= 3) {
        return last;
      }
    }

    return "";
  }

  function getBarcodeForItem(rawName) {
    const name = cleanName(rawName);
    if (!name) return "";
    const map = readJson(BC_MAP_KEY, {});
    if (map[name]) return String(map[name]);
    const code = getNextSequentialBarcode();
    map[name] = code;
    writeJson(BC_MAP_KEY, map);
    return code;
  }

  function saveCurrentBarcodeNow() {
    const name = cleanName(((document.getElementById("lumeraEditName") || {}).value) || "");
    const bc = (((document.getElementById("lumeraEditBarcode") || {}).value) || "").trim();
    if (!name || !bc) return;
    const map = readJson(BC_MAP_KEY, {});
    map[name] = bc;
    writeJson(BC_MAP_KEY, map);
  }

  function syncCategoryField() {
    const nameInput = document.getElementById("lumeraEditName");
    const catInput = document.getElementById("lumeraEditCategory");
    if (!catInput) return;
    const inferred = inferCategory((nameInput && nameInput.value) || "", catInput.value);
    if (isPriceOrNumberOnly(catInput.value)) {
      catInput.value = inferred || "";
    }
  }

  function findProductIdByName(nameStr) {
    if (lastClickedRowEl) {
      const directId =
        lastClickedRowEl.getAttribute("data-id") ||
        lastClickedRowEl.getAttribute("data-item-id") ||
        lastClickedRowEl.getAttribute("data-product-id") ||
        (lastClickedRowEl.dataset && (lastClickedRowEl.dataset.id || lastClickedRowEl.dataset.itemId));
      if (directId) return String(directId);
    }

    const clean = cleanName(nameStr);
    const list = Array.isArray(window.__lumeraProducts) ? window.__lumeraProducts : [];
    const match = list.find((p) => {
      if (!p) return false;
      const pName = cleanName(p.name || p.title || "");
      return pName && (pName === clean || clean.startsWith(pName));
    });
    if (match && (match.id || match.product_id)) {
      return String(match.id || match.product_id);
    }
    if (lastClickedId) return lastClickedId;
    return clean ? `local_${clean}` : "";
  }

  function attachIdEverywhere(modal) {
    if (!modal) return;
    const nameVal = (((document.getElementById("lumeraEditName") || {}).value) || "");
    const pid = findProductIdByName(nameVal);
    if (!pid) return;

    modal.dataset.productId = pid;
    modal.dataset.itemId = pid;
    modal.dataset.id = pid;
    if (window.__lumeraEditingProduct && typeof window.__lumeraEditingProduct === "object") {
      if (!window.__lumeraEditingProduct.id) window.__lumeraEditingProduct.id = pid;
    }
  }

  function applySaveFallback(modal) {
    const name = cleanName(((document.getElementById("lumeraEditName") || {}).value) || "");
    if (!name) return;

    const barcode =
      (((document.getElementById("lumeraEditBarcode") || {}).value) || "").trim() ||
      getBarcodeForItem(name);
    const price = (((document.getElementById("lumeraEditPrice") || {}).value) || "").trim();
    const category = inferCategory(
      name,
      ((document.getElementById("lumeraEditCategory") || {}).value) || ""
    );
    const cost = (((document.getElementById("lumeraEditCost") || {}).value) || "").trim();
    const id = findProductIdByName(name);

    const bcMap = readJson(BC_MAP_KEY, {});
    bcMap[name] = barcode;
    writeJson(BC_MAP_KEY, bcMap);

    const overrides = readJson(ITEMS_OVERRIDE_KEY, {});
    overrides[name] = {
      id,
      name,
      barcode,
      price,
      category,
      cost,
      updatedAt: Date.now()
    };
    writeJson(ITEMS_OVERRIDE_KEY, overrides);

    if (Array.isArray(window.__lumeraProducts)) {
      window.__lumeraProducts.forEach((p) => {
        if (!p) return;
        const pName = cleanName(p.name || p.title || "");
        if (pName === name || (id && String(p.id) === String(id))) {
          p.name = name;
          p.barcode = barcode;
          if (price !== "") p.price = Number(price) || price;
          if (category) p.category = category;
          if (cost !== "") p.cost = Number(cost) || cost;
        }
      });
    }

    if (modal) {
      const errNode = Array.from(modal.querySelectorAll("div, p, span, small")).find((el) =>
        (el.textContent || "").includes("تعذر الحفظ")
      );
      if (errNode) {
        errNode.textContent = `تم حفظ التعديلات والباركود (${barcode})${
          category ? ` والقسم (${category})` : ""
        } محلياً.`;
        errNode.style.color = "#15803d";
      }
    }
  }

  function fixEditModal() {
    const modal = document.getElementById("lumeraEditProductModal");
    const nameInput = document.getElementById("lumeraEditName");
    if (!modal || !nameInput) return;

    attachIdEverywhere(modal);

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

      bcInput.addEventListener("input", saveCurrentBarcodeNow);
      bcInput.addEventListener("change", saveCurrentBarcodeNow);

      const genBtn = document.getElementById("lumeraGenSeqBtn");
      if (genBtn) {
        genBtn.addEventListener("click", () => {
          const nextCode = getNextSequentialBarcode();
          if (bcInput) bcInput.value = nextCode;
          saveCurrentBarcodeNow();
        });
      }
    }

    const itemName = cleanName(nameInput.value);
    if (itemName && bcInput && !bcInput.value.trim()) {
      bcInput.value = getBarcodeForItem(itemName);
    }

    syncCategoryField();

    const saveBtn = document.getElementById("lumeraEditSave");
    if (saveBtn && !saveBtn.dataset.bcBound) {
      saveBtn.dataset.bcBound = "1";
      saveBtn.addEventListener("click", () => {
        attachIdEverywhere(modal);
        applySaveFallback(modal);
        setTimeout(() => applySaveFallback(modal), 120);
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

      const code = getBarcodeForItem(txt);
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
    const row = e.target.closest("[data-id], [data-item-id], [data-product-id], tr, .row, .item-row, .card");
    if (row) {
      lastClickedRowEl = row;
      lastClickedId =
        row.getAttribute("data-id") ||
        row.getAttribute("data-item-id") ||
        row.getAttribute("data-product-id") ||
        lastClickedId;
    }
    setTimeout(runAll, 70);
    setTimeout(runAll, 320);
    setTimeout(syncCategoryField, 550);
  });

  document.addEventListener("focusin", (e) => {
    if (e.target && e.target.id === "lumeraEditCategory") {
      syncCategoryField();
    }
  });
})();
