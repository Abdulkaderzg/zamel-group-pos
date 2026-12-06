(function () {
  const SUPABASE_BASE = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const SUPABASE_HOST = "ltdyfuudhudgrxbiujea.supabase.co";
  const API_KEY = "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const SESSION_KEY = "zg_lumera_session_v2";
  const CATALOG_KEY = "zg_lumera_catalog_v2";

  const CATS = ["مشروبات", "وافل وكريب", "آيس كريم", "مواد جاهزة"];
  let currentEditingItem = null;
  let salesCache = [];

  // إسكات نوافذ alert و prompt المزعجة أثناء العمل
  const origAlert = window.alert ? window.alert.bind(window) : null;
  window.alert = function (msg) {
    const s = String(msg || "");
    if (s.includes("اكتب اسم الصنف والسعر")) {
      showModalMsg("يرجى إدخال اسم الصنف وسعر صحيح.", true);
      return;
    }
    if (origAlert) origAlert(msg);
  };

  function norm(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && d.access_token ? d : null;
    } catch (_) {
      return null;
    }
  }

  function getCatalog() {
    try {
      if (Array.isArray(window.__lumeraProducts) && window.__lumeraProducts.length) {
        return window.__lumeraProducts;
      }
      const raw = localStorage.getItem(CATALOG_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function setCatalog(list) {
    try {
      window.__lumeraProducts = list;
      localStorage.setItem(CATALOG_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function getCostMap() {
    try {
      return JSON.parse(localStorage.getItem(`zg_costs_${STORE_ID}`) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveCostMap(map) {
    try {
      localStorage.setItem(`zg_costs_${STORE_ID}`, JSON.stringify(map));
    } catch (_) {}
  }

  function getStockMap() {
    try {
      return JSON.parse(localStorage.getItem(`zg_stock_${STORE_ID}`) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveStockMap(map) {
    try {
      localStorage.setItem(`zg_stock_${STORE_ID}`, JSON.stringify(map));
    } catch (_) {}
  }

  async function fetchSalesIfNeeded() {
    const sess = getSession();
    if (!sess?.access_token) return salesCache;
    try {
      const res = await fetch(
        `${SUPABASE_BASE}/rest/v1/sales?store_id=eq.${encodeURIComponent(STORE_ID)}&select=*`,
        {
          headers: {
            apikey: API_KEY,
            Authorization: `Bearer ${sess.access_token}`
          }
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) salesCache = rows;
      }
    } catch (_) {}
    return salesCache;
  }

  function hasItemSalesOrStockActivity(item) {
    if (!item) return true;
    const targetId = String(item.id || "");
    const targetName = norm(item.name);

    // فحص سجل المبيعات المخزن محلياً أو من السيرفر
    const localKeys = Object.keys(localStorage).filter(k =>
      k.includes("sale") || k.includes("order") || k.includes("invoice") || k.includes("pos")
    );
    for (const k of localKeys) {
      try {
        const val = localStorage.getItem(k);
        if (!val) continue;
        if (targetId && val.includes(targetId)) return true;
        if (targetName && val.includes(targetName)) return true;
      } catch (_) {}
    }

    for (const sale of salesCache) {
      const itemsArr = Array.isArray(sale.items)
        ? sale.items
        : Array.isArray(sale.cart)
          ? sale.cart
          : [];
      for (const sItem of itemsArr) {
        const sameId = targetId && String(sItem.id || sItem.product_id || "") === targetId;
        const sameName = targetName && norm(sItem.name) === targetName;
        const qtySold = Number(sItem.qty || sItem.quantity || 0);
        if ((sameId || sameName) && qtySold > 0) return true;
      }
    }

    const stockMap = getStockMap();
    const sEntry = targetId ? stockMap[targetId] : null;
    if (sEntry && Number(sEntry.sold || 0) > 0) return true;

    return false;
  }

  function injectCleanStyles() {
    if (document.getElementById("lumera-item-modal-css")) return;
    const style = document.createElement("style");
    style.id = "lumera-item-modal-css";
    style.textContent = `
      /* إخفاء أزرار تحديد عدد والكلفة القديمة لتوحيدها داخل النافذة */
      #itemsList button {
        display: none !important;
      }
      #itemsList .row {
        cursor: pointer !important;
        transition: background-color 0.15s ease;
      }
      #itemsList .row:hover {
        background-color: #fff7ed !important;
      }
      #lumeraEditModalBackdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        z-index: 99999;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 14px;
        box-sizing: border-box;
      }
      #lumeraEditModalBackdrop.open {
        display: flex;
      }
      #lumeraEditModal {
        width: 100%;
        max-width: 460px;
        max-height: 90vh;
        overflow-y: auto;
        background: #ffffff;
        color: #0f172a;
        border-radius: 16px;
        padding: 18px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
        box-sizing: border-box;
        direction: rtl;
        font-family: inherit;
      }
      .lumera-m-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 10px;
        margin-bottom: 14px;
      }
      .lumera-m-title {
        font-weight: 800;
        font-size: 16px;
        margin: 0;
      }
      .lumera-m-close {
        background: #f1f5f9;
        color: #334155;
        border: none;
        border-radius: 8px;
        padding: 6px 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .lumera-m-field {
        margin-bottom: 11px;
      }
      .lumera-m-field label {
        display: block;
        font-size: 12px;
        font-weight: 700;
        margin-bottom: 5px;
        color: #334155;
      }
      .lumera-m-field input,
      .lumera-m-field select {
        width: 100%;
        padding: 9px 11px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-size: 14px;
        box-sizing: border-box;
        background: #fff;
        color: #0f172a;
      }
      .lumera-m-grid2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .lumera-m-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 14px;
      }
      .lumera-btn {
        border: none;
        border-radius: 10px;
        padding: 10px 12px;
        font-weight: 800;
        font-size: 13px;
        cursor: pointer;
      }
      .lumera-btn-save {
        background: #ea580c;
        color: #fff;
      }
      .lumera-btn-add {
        background: #0284c7;
        color: #fff;
      }
      .lumera-btn-swap {
        background: #7c3aed;
        color: #fff;
      }
      .lumera-btn-del {
        background: #dc2626;
        color: #fff;
      }
      #lumeraModalMsg {
        margin-top: 10px;
        padding: 9px 11px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: 700;
        display: none;
      }
      #lumeraModalMsg.show {
        display: block;
      }
      #lumeraModalMsg.err {
        background: #fee2e2;
        color: #991b1b;
      }
      #lumeraModalMsg.ok {
        background: #dcfce7;
        color: #166534;
      }
    `;
    document.head.appendChild(style);
  }

  function showModalMsg(text, isError) {
    const box = document.getElementById("lumeraModalMsg");
    if (!box) return;
    box.textContent = text;
    box.className = "show " + (isError ? "err" : "ok");
  }

  function buildModal() {
    if (document.getElementById("lumeraEditModalBackdrop")) return;
    const backdrop = document.createElement("div");
    backdrop.id = "lumeraEditModalBackdrop";
    backdrop.innerHTML = `
      <div id="lumeraEditModal" role="dialog" aria-modal="true">
        <div class="lumera-m-head">
          <h3 class="lumera-m-title" id="lumeraModalHeading">تعديل الصنف</h3>
          <button type="button" class="lumera-m-close" id="lumeraCloseModal">إغلاق</button>
        </div>

        <div class="lumera-m-field">
          <label>اسم الصنف</label>
          <input type="text" id="mItemName" placeholder="مثال: بوري آيس كريم" />
        </div>

        <div class="lumera-m-grid2">
          <div class="lumera-m-field">
            <label>القسم</label>
            <select id="mItemCat">
              ${CATS.map(c => `<option value="${c}">${c}</option>`).join("")}
            </select>
          </div>
          <div class="lumera-m-field">
            <label>السعر (ل.س)</label>
            <input type="number" step="0.01" id="mItemPrice" placeholder="0.00" />
          </div>
        </div>

        <div class="lumera-m-grid2">
          <div class="lumera-m-field">
            <label>الكلفة (ل.س)</label>
            <input type="number" step="0.01" id="mItemCost" placeholder="0.00" />
          </div>
          <div class="lumera-m-field">
            <label>نظام العدد</label>
            <select id="mItemStockMode">
              <option value="inf">عدد لا نهائي</option>
              <option value="qty">عدد محدد</option>
            </select>
          </div>
        </div>

        <div class="lumera-m-field" id="mQtyWrap" style="display:none;">
          <label>العدد المتوفر في الجرد</label>
          <input type="number" id="mItemQty" placeholder="0" />
        </div>

        <div class="lumera-m-actions">
          <button type="button" class="lumera-btn lumera-btn-save" id="mSaveEditBtn">حفظ التعديل</button>
          <button type="button" class="lumera-btn lumera-btn-add" id="mAddNewBtn">إضافة كصنف جديد</button>
          <button type="button" class="lumera-btn lumera-btn-swap" id="mSwapItemBtn">تبديل الصنف</button>
          <button type="button" class="lumera-btn lumera-btn-del" id="mDeleteItemBtn">حذف الصنف</button>
        </div>

        <div id="lumeraModalMsg"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    document.getElementById("lumeraCloseModal").onclick = closeModal;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });

    document.getElementById("mItemStockMode").onchange = function () {
      document.getElementById("mQtyWrap").style.display = this.value === "qty" ? "block" : "none";
    };

    document.getElementById("mSaveEditBtn").onclick = () => handleSaveOrSwap(false);
    document.getElementById("mSwapItemBtn").onclick = () => handleSaveOrSwap(true);
    document.getElementById("mAddNewBtn").onclick = handleAddAsNew;
    document.getElementById("mDeleteItemBtn").onclick = handleDeleteItem;
  }

  function openModalForItem(item) {
    buildModal();
    fetchSalesIfNeeded();
    currentEditingItem = item;

    const costs = getCostMap();
    const stocks = getStockMap();
    const s = item && item.id ? stocks[item.id] : null;
    const cVal = item && item.id ? costs[item.id] : "";

    document.getElementById("lumeraModalHeading").textContent = item
      ? `تعديل: ${item.name}`
      : "إضافة صنف جديد";

    document.getElementById("mItemName").value = item ? item.name || "" : "";
    const catSelect = document.getElementById("mItemCat");
    const itemCat = norm(item ? item.category : "آيس كريم");
    if (!Array.from(catSelect.options).some(o => norm(o.value) === itemCat)) {
      const opt = document.createElement("option");
      opt.value = itemCat;
      opt.textContent = itemCat;
      catSelect.appendChild(opt);
    }
    catSelect.value = itemCat || "آيس كريم";

    document.getElementById("mItemPrice").value = item ? Number(item.price || 0) : "";
    document.getElementById("mItemCost").value = cVal !== undefined && cVal !== "" ? cVal : "";

    const isCountable = Boolean(s && s.countable) || Boolean(item && item.countable);
    const modeSel = document.getElementById("mItemStockMode");
    modeSel.value = isCountable ? "qty" : "inf";
    document.getElementById("mQtyWrap").style.display = isCountable ? "block" : "none";
    document.getElementById("mItemQty").value = isCountable ? Number((s && s.qty) ?? item.qty ?? 0) : 0;

    const msg = document.getElementById("lumeraModalMsg");
    if (msg) {
      msg.className = "";
      msg.textContent = "";
    }

    document.getElementById("lumeraEditModalBackdrop").classList.add("open");
  }

  function closeModal() {
    const bd = document.getElementById("lumeraEditModalBackdrop");
    if (bd) bd.classList.remove("open");
    currentEditingItem = null;
  }

  async function patchOrPostProduct(method, payload, id) {
    const sess = getSession();
    const url =
      method === "PATCH"
        ? `${SUPABASE_BASE}/rest/v1/products?id=eq.${encodeURIComponent(id)}&store_id=eq.${encodeURIComponent(STORE_ID)}`
        : `${SUPABASE_BASE}/rest/v1/products`;

    const headers = {
      "Content-Type": "application/json",
      apikey: API_KEY,
      Prefer: "return=representation"
    };
    if (sess?.access_token) {
      headers.Authorization = `Bearer ${sess.access_token}`;
    }

    const res = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  }

  async function deleteProductRemote(id) {
    const sess = getSession();
    const headers = {
      apikey: API_KEY
    };
    if (sess?.access_token) {
      headers.Authorization = `Bearer ${sess.access_token}`;
    }
    const res = await fetch(
      `${SUPABASE_BASE}/rest/v1/products?id=eq.${encodeURIComponent(id)}&store_id=eq.${encodeURIComponent(STORE_ID)}`,
      { method: "DELETE", headers }
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
  }

  function readFormValues() {
    const name = norm(document.getElementById("mItemName")?.value);
    const category = norm(document.getElementById("mItemCat")?.value || "آيس كريم");
    const price = Number(document.getElementById("mItemPrice")?.value);
    const cost = Number(document.getElementById("mItemCost")?.value || 0);
    const mode = document.getElementById("mItemStockMode")?.value || "inf";
    const qty = mode === "qty" ? Math.max(0, Number(document.getElementById("mItemQty")?.value || 0)) : null;

    if (!name || isNaN(price) || price <= 0) {
      showModalMsg("اكتب اسم الصنف وسعر صحيح أكبر من صفر.", true);
      return null;
    }
    return { name, category, price, cost, countable: mode === "qty", qty };
  }

  function syncLocalItem(updatedObj, oldIdToRemove) {
    let list = getCatalog().slice();
    if (oldIdToRemove) {
      list = list.filter(x => String(x.id) !== String(oldIdToRemove));
    }
    const idx = list.findIndex(x => String(x.id) === String(updatedObj.id));
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...updatedObj };
    } else {
      list.unshift(updatedObj);
    }
    setCatalog(list);

    const costs = getCostMap();
    costs[updatedObj.id] = updatedObj.cost || 0;
    saveCostMap(costs);

    const stocks = getStockMap();
    stocks[updatedObj.id] = {
      countable: updatedObj.countable,
      qty: updatedObj.countable ? updatedObj.qty : 0,
      sold: stocks[updatedObj.id]?.sold || 0
    };
    saveStockMap(stocks);

    if (typeof window.loadProducts === "function") {
      window.loadProducts();
    }
  }

  async function handleSaveOrSwap(isSwap) {
    if (!currentEditingItem) return;
    const vals = readFormValues();
    if (!vals) return;

    try {
      const body = {
        name: vals.name,
        category: vals.category,
        price: vals.price,
        sizes: [{ name: "قياسي", price: vals.price }]
      };

      await patchOrPostProduct("PATCH", body, currentEditingItem.id);
      syncLocalItem(
        {
          id: currentEditingItem.id,
          name: vals.name,
          category: vals.category,
          price: vals.price,
          cost: vals.cost,
          countable: vals.countable,
          qty: vals.qty
        },
        null
      );

      showModalMsg(isSwap ? "تم تبديل بيانات الصنف بنجاح." : "تم حفظ تعديلات الصنف بنجاح.", false);
      setTimeout(closeModal, 600);
    } catch (err) {
      showModalMsg("تعذر حفظ التعديل على السيرفر، تحقق من الاتصال.", true);
    }
  }

  async function handleAddAsNew() {
    const vals = readFormValues();
    if (!vals) return;

    try {
      const createdRows = await patchOrPostProduct("POST", {
        store_id: STORE_ID,
        name: vals.name,
        category: vals.category,
        price: vals.price,
        sizes: [{ name: "قياسي", price: vals.price }]
      });
      const created = Array.isArray(createdRows) && createdRows[0] ? createdRows[0] : null;
      const newId = created?.id || `local_${Date.now()}`;

      syncLocalItem(
        {
          id: newId,
          name: vals.name,
          category: vals.category,
          price: vals.price,
          cost: vals.cost,
          countable: vals.countable,
          qty: vals.qty
        },
        null
      );

      showModalMsg("تمت إضافة الصنف الجديد بنجاح.", false);
      setTimeout(closeModal, 600);
    } catch (_) {
      showModalMsg("تعذر إضافة الصنف الجديد.", true);
    }
  }

  async function handleDeleteItem() {
    if (!currentEditingItem) return;
    await fetchSalesIfNeeded();

    if (hasItemSalesOrStockActivity(currentEditingItem)) {
      showModalMsg(
        "لا يمكن حذف الصنف لأنه تم البيع منه سابقاً أو لديه حركة في سجلات البيع.",
        true
      );
      return;
    }

    const stocks = getStockMap();
    const currentQty = Number(stocks[currentEditingItem.id]?.qty ?? currentEditingItem.qty ?? 0);
    if (currentEditingItem.countable && currentQty > 0) {
      showModalMsg(
        "لا يمكن حذف الصنف لأن رصيد الجرد الحالي ليس صفراً.",
        true
      );
      return;
    }

    try {
      await deleteProductRemote(currentEditingItem.id);
      const filtered = getCatalog().filter(x => String(x.id) !== String(currentEditingItem.id));
      setCatalog(filtered);
      if (typeof window.loadProducts === "function") {
        window.loadProducts();
      }
      showModalMsg("تم حذف الصنف بنجاح.", false);
      setTimeout(closeModal, 550);
    } catch (_) {
      showModalMsg("تعذر حذف الصنف من قاعدة البيانات.", true);
    }
  }

  function bindListClicks() {
    const itemsList = document.getElementById("itemsList");
    if (!itemsList || itemsList.dataset.lumeraEditBound) return;
    itemsList.dataset.lumeraEditBound = "1";

    itemsList.addEventListener("click", function (e) {
      const row = e.target.closest(".row");
      if (!row) return;
      const rows = Array.from(itemsList.querySelectorAll(".row"));
      const idx = rows.indexOf(row);
      const catalog = getCatalog();

      // مطابقة الصنف عبر الاسم الظاهر في السطر أو الفهرس
      const rowText = norm(row.textContent);
      const matched =
        catalog.find(p => p.name && rowText.startsWith(norm(p.name))) ||
        catalog[idx] ||
        null;

      if (matched) {
        openModalForItem(matched);
      }
    });
  }

  function init() {
    injectCleanStyles();
    buildModal();
    bindListClicks();
    fetchSalesIfNeeded();
  }

  const obs = new MutationObserver(() => {
    bindListClicks();
  });

  if (document.body) {
    obs.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      obs.observe(document.body, { childList: true, subtree: true });
      init();
    });
  }

  init();
})();
