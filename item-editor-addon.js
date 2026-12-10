(function () {
  const SUPABASE_BASE = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const API_KEY = "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const SESSION_KEY = "zg_lumera_session_v2";
  const CATALOG_KEY = "zg_lumera_catalog_v2";
  const STATE_KEY = "zg_lumera_full_state_v2";
  const LOGOUT_FLAG = "zg_lumera_logged_out_v1";

  const DEFAULT_CATS = ["مشروبات", "وافل وكريب", "آيس كريم", "مواد جاهزة"];
  let currentEditingItem = null;
  let currentActiveCat = "الكل";
  let salesCache = [];
  let isUpdatingSelect = false;
  let listObserver = null;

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

  function isUserLoggedOut() {
    try {
      return localStorage.getItem(LOGOUT_FLAG) === "1";
    } catch (_) {
      return false;
    }
  }

  function setUserLoggedOut(val) {
    try {
      if (val) {
        localStorage.setItem(LOGOUT_FLAG, "1");
        localStorage.removeItem(SESSION_KEY);
      } else {
        localStorage.removeItem(LOGOUT_FLAG);
      }
    } catch (_) {}
  }

  function performLogout() {
    setUserLoggedOut(true);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
    const loginView = document.getElementById("loginView");
    const appView = document.getElementById("appView");
    if (appView) appView.classList.add("hidden");
    if (loginView) loginView.classList.remove("hidden");
  }

  function keepLoggedInSession() {
    if (isUserLoggedOut()) {
      const loginView = document.getElementById("loginView");
      const appView = document.getElementById("appView");
      if (appView) appView.classList.add("hidden");
      if (loginView) loginView.classList.remove("hidden");
      return null;
    }

    try {
      const raw = localStorage.getItem(SESSION_KEY);
      let sess = raw ? JSON.parse(raw) : null;
      if (!sess) {
        const emailText =
          norm(document.getElementById("userInfo")?.textContent) ||
          norm(document.getElementById("email")?.value) ||
          "";
        sess = { loggedIn: true, email: emailText, savedAt: Date.now() };
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      } else if (!sess.loggedIn) {
        sess.loggedIn = true;
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      }

      const loginView = document.getElementById("loginView");
      const appView = document.getElementById("appView");
      if (loginView && appView && (sess.loggedIn || sess.access_token || localStorage.getItem(CATALOG_KEY))) {
        loginView.classList.add("hidden");
        appView.classList.remove("hidden");
      }
      return sess;
    } catch (_) {
      return null;
    }
  }

  function getCustomCats() {
    try {
      const arr = JSON.parse(localStorage.getItem(`zg_custom_cats_${STORE_ID}`) || "[]");
      return Array.isArray(arr) ? arr.map(norm).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function getCatalog() {
    try {
      const raw = localStorage.getItem(CATALOG_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) {
          window.__lumeraProducts = arr;
          return arr;
        }
      }
      if (Array.isArray(window.__lumeraProducts) && window.__lumeraProducts.length) {
        return window.__lumeraProducts;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  function setCatalog(list) {
    try {
      const cleanList = Array.isArray(list) ? list : [];
      window.__lumeraProducts = cleanList;
      localStorage.setItem(CATALOG_KEY, JSON.stringify(cleanList));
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
      localStorage.setItem(`zg_costs_${STORE_ID}`, JSON.stringify(map || {}));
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
      localStorage.setItem(`zg_stock_${STORE_ID}`, JSON.stringify(map || {}));
    } catch (_) {}
  }

  function persistStateCat(catName) {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      const prev = raw ? JSON.parse(raw) : {};
      localStorage.setItem(
        STATE_KEY,
        JSON.stringify({
          ...prev,
          cat: catName || currentActiveCat || "الكل"
        })
      );
    } catch (_) {}
  }

  function filterCashierByCategory(catName) {
    const clean = norm(catName) || "الكل";
    currentActiveCat = clean;
    persistStateCat(clean);

    const bar = document.getElementById("catsBar");
    if (bar) {
      bar.querySelectorAll(".chip").forEach((chip) => {
        const isMatch = norm(chip.textContent) === clean;
        chip.classList.toggle("active", isMatch);
        chip.classList.toggle("lumera-active", isMatch);
      });
    }

    const grid = document.getElementById("itemsGrid");
    if (!grid) return;
    const list = getCatalog();

    if (!list.length) {
      grid.innerHTML = `<div style="font-size:13px; color:#64748b;">لا توجد أصناف بعد. أضف صنفاً أو اضغط زر الإضافة الجاهزة.</div>`;
      return;
    }

    const filtered =
      clean === "الكل"
        ? list
        : list.filter((p) => {
            const pCat = norm(p.category);
            const pName = norm(p.name);
            return pCat === clean || pCat.includes(clean) || pName.includes(clean);
          });

    grid.innerHTML = filtered.length
      ? filtered
          .map(
            (p) => `
            <div class="tile" data-zg-pid="${p.id}" data-cat="${p.category || ""}">
              <div style="font-weight:800; font-size:13px;">${p.name}</div>
              <div style="color:#ea580c; font-weight:800; font-size:12px; margin-top:4px;">${Number(p.price || 0).toFixed(2)} ل.س</div>
              <div style="font-size:11px; color:#64748b; margin-top:4px;">${
                p.countable ? `العدد: ${p.qty ?? 0}` : "عدد لا نهائي"
              }</div>
            </div>`
          )
          .join("")
      : `<div style="font-size:13px; color:#64748b;">لا توجد أصناف في هذا القسم.</div>`;
  }

  function ensureCategoryChipInBar(catName) {
    const clean = norm(catName);
    if (!clean || clean === "الكل" || clean === "__add_cat__") return;
    const bar = document.getElementById("catsBar");
    if (!bar) return;

    let btn = Array.from(bar.querySelectorAll(".chip")).find(
      (b) => norm(b.textContent) === clean
    );
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = clean;
      btn.setAttribute("data-cat", clean);
      btn.setAttribute("data-zg-cat", clean);
      bar.appendChild(btn);
    }
    if (norm(btn.textContent) === currentActiveCat) {
      btn.classList.add("active", "lumera-active");
    }
  }

  function syncAllCategoryChips() {
    const fromCatalog = getCatalog().map((p) => norm(p.category)).filter(Boolean);
    const all = Array.from(new Set([...DEFAULT_CATS, ...getCustomCats(), ...fromCatalog]));
    all.forEach(ensureCategoryChipInBar);
  }

  function saveCustomCat(catName) {
    const clean = norm(catName);
    if (!clean || clean === "الكل" || clean === "__add_cat__") return;
    const list = Array.from(new Set([...getCustomCats(), clean]));
    try {
      localStorage.setItem(`zg_custom_cats_${STORE_ID}`, JSON.stringify(list));
    } catch (_) {}
    syncAllCategoryChips();
  }

  function populateCategorySelect(selectEl, selectedValue) {
    if (!selectEl || isUpdatingSelect) return;
    isUpdatingSelect = true;
    try {
      const desired = norm(selectedValue);
      const customList = getCustomCats().slice();
      if (
        desired &&
        desired !== "__add_cat__" &&
        !DEFAULT_CATS.includes(desired) &&
        !customList.includes(desired)
      ) {
        customList.push(desired);
        try {
          localStorage.setItem(
            `zg_custom_cats_${STORE_ID}`,
            JSON.stringify(customList)
          );
        } catch (_) {}
      }

      const allCats = Array.from(new Set([...DEFAULT_CATS, ...customList]));
      const nextHtml =
        `<option value="__add_cat__">+ إضافة قسم</option>` +
        allCats.map((c) => `<option value="${c}">${c}</option>`).join("");

      if (selectEl.innerHTML !== nextHtml) {
        selectEl.innerHTML = nextHtml;
      }

      if (desired && desired !== "__add_cat__") {
        selectEl.value = desired;
      } else if (!selectEl.value || selectEl.value === "__add_cat__") {
        selectEl.value = "آيس كريم";
      }
      syncAllCategoryChips();
    } finally {
      isUpdatingSelect = false;
    }
  }

  function bindAddCatOptionOnSelect(selectEl, customInputEl) {
    if (!selectEl || selectEl.dataset.lumeraCatBound) return;
    selectEl.dataset.lumeraCatBound = "1";
    selectEl.addEventListener("change", function () {
      if (isUpdatingSelect) return;
      if (selectEl.value === "__add_cat__") {
        if (customInputEl) {
          customInputEl.style.display = "block";
          customInputEl.focus();
        }
      } else if (customInputEl) {
        customInputEl.style.display = "none";
      }
    });
  }

  async function fetchSalesIfNeeded() {
    const sess = keepLoggedInSession();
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

    const localKeys = Object.keys(localStorage).filter(
      (k) => k.includes("sale") || k.includes("order") || k.includes("invoice") || k.includes("pos")
    );
    for (const k of localKeys) {
      if (
        k === CATALOG_KEY ||
        k === STATE_KEY ||
        k === SESSION_KEY ||
        k === LOGOUT_FLAG ||
        k.startsWith("zg_costs_") ||
        k.startsWith("zg_custom_cats_")
      ) {
        continue;
      }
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

  function stripLegacyButtonsInItemsList() {
    const itemsList = document.getElementById("itemsList");
    if (!itemsList) return;
    itemsList.querySelectorAll("button").forEach((btn) => {
      btn.remove();
    });
    itemsList.querySelectorAll(".row").forEach((row) => {
      row.style.cursor = "pointer";
      row.querySelectorAll("div").forEach((div) => {
        if (!div.hasAttribute("data-lumera-line") && !div.querySelector("b")) {
          const txt = norm(div.textContent);
          if (txt.includes("تحديد عدد") || txt === "الكلفة" || txt.startsWith("الكلفة:")) {
            div.remove();
          }
        }
      });
    });
  }

  function observeItemsList() {
    const itemsList = document.getElementById("itemsList");
    if (!itemsList) return;
    stripLegacyButtonsInItemsList();
    if (listObserver) return;
    listObserver = new MutationObserver(() => {
      stripLegacyButtonsInItemsList();
    });
    listObserver.observe(itemsList, { childList: true, subtree: true });
  }

  function injectCleanStyles() {
    let style = document.getElementById("lumera-item-modal-css");
    if (!style) {
      style = document.createElement("style");
      style.id = "lumera-item-modal-css";
      document.head.appendChild(style);
    }
    style.textContent = `
      #itemsList .row button,
      #itemsList button,
      #itemsList .row > button,
      #itemsList .row > div > button {
        display: none !important;
      }
      #itemsList .row {
        cursor: pointer !important;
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
        max-width: 440px;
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
        gap: 10px;
        margin-top: 14px;
      }
      .lumera-btn {
        border: none;
        border-radius: 10px;
        padding: 11px 12px;
        font-weight: 800;
        font-size: 14px;
        cursor: pointer;
      }
      .lumera-btn-save {
        background: #ea580c;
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
            <select id="mItemCat"></select>
            <input type="text" id="mNewCatInput" placeholder="اكتب اسم القسم الجديد" style="display:none; margin-top:6px;" />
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
          <button type="button" class="lumera-btn lumera-btn-save" id="mSaveEditBtn">حفظ</button>
          <button type="button" class="lumera-btn lumera-btn-del" id="mDeleteItemBtn">حذف</button>
        </div>

        <div id="lumeraModalMsg"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    document.getElementById("lumeraCloseModal").onclick = closeModal;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });

    const catSelect = document.getElementById("mItemCat");
    const newCatInput = document.getElementById("mNewCatInput");
    bindAddCatOptionOnSelect(catSelect, newCatInput);

    newCatInput.addEventListener("change", function () {
      const val = norm(newCatInput.value);
      if (val) {
        saveCustomCat(val);
        populateCategorySelect(catSelect, val);
        newCatInput.value = "";
        newCatInput.style.display = "none";
      }
    });

    document.getElementById("mItemStockMode").onchange = function () {
      document.getElementById("mQtyWrap").style.display = this.value === "qty" ? "block" : "none";
    };

    document.getElementById("mSaveEditBtn").onclick = handleSave;
    document.getElementById("mDeleteItemBtn").onclick = handleDeleteItem;
  }

  function openModalForItem(item) {
    buildModal();
    currentEditingItem = item;

    const costs = getCostMap();
    const stocks = getStockMap();
    const s = item && item.id ? stocks[item.id] : null;
    const rawCost = item && item.id ? costs[item.id] : undefined;

    document.getElementById("lumeraModalHeading").textContent = `تعديل: ${item.name}`;
    document.getElementById("mItemName").value = item.name || "";

    const catSelect = document.getElementById("mItemCat");
    const newCatInput = document.getElementById("mNewCatInput");
    newCatInput.value = "";
    newCatInput.style.display = "none";
    populateCategorySelect(catSelect, item.category || "مشروبات");

    document.getElementById("mItemPrice").value = Number(item.price || 0);
    document.getElementById("mItemCost").value =
      rawCost !== undefined && rawCost !== "" ? Number(rawCost) : Number(item.cost || 0);

    const isCountable = Boolean(s && s.countable) || Boolean(item.countable);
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

  async function patchProductRemote(id, name, category, price) {
    const sess = keepLoggedInSession();
    if (!id || String(id).startsWith("local_")) return true;

    const headers = {
      "Content-Type": "application/json",
      apikey: API_KEY,
      Prefer: "return=representation"
    };
    if (sess?.access_token) {
      headers.Authorization = `Bearer ${sess.access_token}`;
    }

    const endpoint = `${SUPABASE_BASE}/rest/v1/products?id=eq.${encodeURIComponent(id)}`;

    let res = await fetch(endpoint, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        name,
        category,
        price,
        sizes: [{ name: "قياسي", price }]
      })
    });

    if (!res.ok) {
      res = await fetch(endpoint, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          name,
          category,
          sizes: [{ name: "قياسي", price }]
        })
      });
    }

    return res.ok;
  }

  async function deleteProductRemote(id) {
    if (!id || String(id).startsWith("local_")) return true;
    const sess = keepLoggedInSession();
    const headers = { apikey: API_KEY };
    if (sess?.access_token) {
      headers.Authorization = `Bearer ${sess.access_token}`;
    }
    const res = await fetch(
      `${SUPABASE_BASE}/rest/v1/products?id=eq.${encodeURIComponent(id)}`,
      { method: "DELETE", headers }
    );
    return res.ok;
  }

  function renderItemsListAndGrid(list, costs) {
    const costMap = costs || getCostMap();
    const itemsList = document.getElementById("itemsList");
    if (itemsList && Array.isArray(list) && list.length) {
      itemsList.innerHTML = list
        .map((p) => {
          const itemCost = Number(costMap[p.id] ?? p.cost ?? 0).toFixed(2);
          return `
          <div class="row" data-lumera-pid="${p.id}">
            <div>
              <b>${p.name}</b>
              <div data-lumera-line="1" style="font-size:11px; color:#64748b;">${p.category} • ${Number(p.price || 0).toFixed(2)} ل.س • ${
            p.countable ? `متبقي: ${p.qty ?? 0}` : "عدد لا نهائي"
          }</div>
              <div data-lumera-line="2" style="font-size:11px; color:#15803d;">الكلفة: ${itemCost} ل.س</div>
            </div>
          </div>`;
        })
        .join("");
    }

    stripLegacyButtonsInItemsList();
    syncAllCategoryChips();
    filterCashierByCategory(currentActiveCat);
  }

  function syncLocalItem(updatedObj) {
    const list = getCatalog().slice();
    const idx = list.findIndex((x) => String(x.id) === String(updatedObj.id));
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...updatedObj };
    } else {
      list.unshift(updatedObj);
    }
    setCatalog(list);

    const costs = getCostMap();
    costs[updatedObj.id] = Number(updatedObj.cost ?? 0);
    saveCostMap(costs);

    const stocks = getStockMap();
    stocks[updatedObj.id] = {
      countable: Boolean(updatedObj.countable),
      qty: updatedObj.countable ? Number(updatedObj.qty ?? 0) : 0,
      sold: stocks[updatedObj.id]?.sold || 0
    };
    saveStockMap(stocks);

    saveCustomCat(updatedObj.category);
    keepLoggedInSession();
    renderItemsListAndGrid(list, costs);
  }

  async function handleSave() {
    if (!currentEditingItem) return;

    const name = norm(document.getElementById("mItemName")?.value);
    const catSelect = document.getElementById("mItemCat");
    const newCatInput = document.getElementById("mNewCatInput");

    let category = norm(catSelect?.value);
    if (category === "__add_cat__") {
      category = norm(newCatInput?.value) || "آيس كريم";
    }
    if (category) {
      saveCustomCat(category);
    }

    const price = Number(document.getElementById("mItemPrice")?.value);
    const costRaw = document.getElementById("mItemCost")?.value;
    const cost = costRaw === "" || isNaN(Number(costRaw)) ? 0 : Number(costRaw);
    const mode = document.getElementById("mItemStockMode")?.value || "inf";
    const qty = mode === "qty" ? Math.max(0, Number(document.getElementById("mItemQty")?.value || 0)) : null;

    if (!name || isNaN(price) || price <= 0) {
      showModalMsg("اكتب اسم الصنف وسعر صحيح أكبر من صفر.", true);
      return;
    }

    const remoteOk = await patchProductRemote(currentEditingItem.id, name, category, price);
    syncLocalItem({
      id: currentEditingItem.id,
      name,
      category,
      price,
      cost,
      countable: mode === "qty",
      qty
    });

    showModalMsg(
      remoteOk ? "تم حفظ التعديل بنجاح." : "تم حفظ التعديل وتحديث القائمة.",
      false
    );
    setTimeout(closeModal, 450);
  }

  async function handleDeleteItem() {
    if (!currentEditingItem) return;
    await fetchSalesIfNeeded();

    if (hasItemSalesOrStockActivity(currentEditingItem)) {
      showModalMsg("لا يمكن حذف الصنف لأنه تم البيع منه سابقاً أو لديه حركة في سجلات البيع.", true);
      return;
    }

    const stocks = getStockMap();
    const currentQty = Number(stocks[currentEditingItem.id]?.qty ?? currentEditingItem.qty ?? 0);
    if (currentEditingItem.countable && currentQty > 0) {
      showModalMsg("لا يمكن حذف الصنف لأن رصيد الجرد الحالي ليس صفراً.", true);
      return;
    }

    await deleteProductRemote(currentEditingItem.id);
    const filtered = getCatalog().filter((x) => String(x.id) !== String(currentEditingItem.id));
    setCatalog(filtered);
    keepLoggedInSession();
    renderItemsListAndGrid(filtered, getCostMap());
    showModalMsg("تم حذف الصنف بنجاح.", false);
    setTimeout(closeModal, 450);
  }

  function enhanceMainAddFormCategory() {
    const pCat = document.getElementById("pCat");
    if (!pCat) return;
    let customInp = document.getElementById("lumeraMainNewCat");
    if (!customInp && pCat.parentElement) {
      customInp = document.createElement("input");
      customInp.type = "text";
      customInp.id = "lumeraMainNewCat";
      customInp.placeholder = "اكتب اسم القسم الجديد";
      customInp.style.cssText =
        "display:none; margin-top:6px; width:100%; padding:8px; border-radius:8px; border:1px solid #cbd5e1;";
      pCat.parentElement.appendChild(customInp);

      customInp.addEventListener("change", function () {
        const val = norm(customInp.value);
        if (val) {
          saveCustomCat(val);
          populateCategorySelect(pCat, val);
          customInp.value = "";
          customInp.style.display = "none";
        }
      });
    }
    populateCategorySelect(pCat, pCat.value || "آيس كريم");
    bindAddCatOptionOnSelect(pCat, customInp);
  }

  function bindCatBarClicks() {
    const bar = document.getElementById("catsBar");
    if (!bar || bar.dataset.lumeraBarBound) return;
    bar.dataset.lumeraBarBound = "1";

    bar.addEventListener(
      "click",
      function (e) {
        const chip = e.target.closest(".chip");
        if (!chip) return;
        const catName = norm(chip.textContent) || "الكل";
        filterCashierByCategory(catName);
      },
      true
    );
  }

  function bindLogoutAndLoginButtons() {
    document.addEventListener(
      "click",
      function (e) {
        const btn = e.target && e.target.closest("button");
        if (!btn) return;
        const txt = norm(btn.textContent);
        const onclickAttr = btn.getAttribute("onclick") || "";
        if (txt === "خروج" || txt === "تسجيل الخروج" || /logout/i.test(onclickAttr)) {
          performLogout();
        } else if (txt === "دخول" || txt === "تسجيل الدخول" || /doLogin\s*\(/.test(onclickAttr)) {
          setUserLoggedOut(false);
        }
      },
      true
    );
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
      const pidAttr = row.getAttribute("data-lumera-pid");
      const rowText = norm(row.textContent);

      const matched =
        (pidAttr && catalog.find((p) => String(p.id) === String(pidAttr))) ||
        catalog.find((p) => p.name && rowText.startsWith(norm(p.name))) ||
        catalog[idx] ||
        null;

      if (matched) {
        openModalForItem(matched);
      }
    });
  }

  function init() {
    const sess = keepLoggedInSession();
    if (!sess && isUserLoggedOut()) return;

    try {
      const st = JSON.parse(localStorage.getItem(STATE_KEY) || "{}");
      if (st && st.cat) currentActiveCat = norm(st.cat) || "الكل";
    } catch (_) {}

    injectCleanStyles();
    buildModal();
    observeItemsList();
    bindCatBarClicks();
    bindLogoutAndLoginButtons();
    enhanceMainAddFormCategory();
    bindListClicks();

    const list = getCatalog();
    syncAllCategoryChips();
    if (list.length) {
      renderItemsListAndGrid(list, getCostMap());
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  setTimeout(init, 600);
  setTimeout(init, 1600);
  setTimeout(init, 3000);
})();
