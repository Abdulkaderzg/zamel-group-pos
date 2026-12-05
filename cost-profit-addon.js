(function () {
  const STORE_ID = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BASE_URL = (window.ZG_CORE && window.ZG_CORE.url) || "https://ltdyfuudhudgrxbiujea.supabase.co";
  const API_KEY = (window.ZG_CORE && window.ZG_CORE.key) || "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";

  let cachedDbProducts = [];
  let isFetchingProds = false;
  let isRenderingBadges = false;

  function costMapKey() {
    return `zg_item_costs_${STORE_ID}`;
  }

  function getCostMap() {
    try {
      return JSON.parse(localStorage.getItem(costMapKey()) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveCostMap(map) {
    localStorage.setItem(costMapKey(), JSON.stringify(map));
  }

  function fmt(n) {
    return `${Number(n || 0).toFixed(2)} ل.س`;
  }

  function getAuthToken() {
    return (window.ZG_CORE && window.ZG_CORE.token) || window.token || API_KEY;
  }

  async function fetchDbProducts(force = false) {
    if (!force && cachedDbProducts.length > 0) return cachedDbProducts;
    if (isFetchingProds) return cachedDbProducts;
    isFetchingProds = true;
    try {
      const res = await fetch(
        `${BASE_URL}/rest/v1/products?store_id=eq.${encodeURIComponent(STORE_ID)}&select=id,name,sizes`,
        {
          headers: {
            apikey: API_KEY,
            Authorization: `Bearer ${getAuthToken()}`
          }
        }
      );
      if (!res.ok) return cachedDbProducts;
      const rows = await res.json();
      if (Array.isArray(rows)) cachedDbProducts = rows;
      return cachedDbProducts;
    } catch (_) {
      return cachedDbProducts;
    } finally {
      isFetchingProds = false;
    }
  }

  async function fetchDbSales() {
    const fromEl = document.getElementById("dFrom") || document.getElementById("dateFrom");
    const toEl = document.getElementById("dTo") || document.getElementById("dateTo");
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const dFrom = (fromEl && fromEl.value) || today;
    const dTo = (toEl && toEl.value) || today;

    const sIso = encodeURIComponent(new Date(`${dFrom}T00:00:00`).toISOString());
    const eIso = encodeURIComponent(new Date(`${dTo}T23:59:59.999`).toISOString());

    try {
      const res = await fetch(
        `${BASE_URL}/rest/v1/sales?store_id=eq.${encodeURIComponent(STORE_ID)}&created_at=gte.${sIso}&created_at=lte.${eIso}`,
        {
          headers: {
            apikey: API_KEY,
            Authorization: `Bearer ${getAuthToken()}`
          }
        }
      );
      if (!res.ok) return [];
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    } catch (_) {
      return [];
    }
  }

  function injectCostInputInItems() {
    const addBtn = document.querySelector("#sec-items button.main, #sec-items #addProdBtn");
    if (!addBtn || document.getElementById("zgCostBox")) return;

    const wrap = document.createElement("div");
    wrap.id = "zgCostBox";
    wrap.style.marginTop = "8px";
    wrap.innerHTML = `
      <label for="pCost" style="display:block; font-size:13px; font-weight:700; margin:8px 0 4px;">كلفة الصنف (ل.س)</label>
      <input id="pCost" type="number" min="0" step="0.01" placeholder="مثال: 90 (كلفة كاسة القهوة)" style="width:100%; box-sizing:border-box; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;" />
    `;
    addBtn.parentNode.insertBefore(wrap, addBtn);

    addBtn.addEventListener("click", async () => {
      const nameInput = document.getElementById("pName");
      const costInput = document.getElementById("pCost");
      const itemName = nameInput ? nameInput.value.trim() : "";
      const costVal = costInput ? Number(costInput.value) : NaN;

      if (!itemName || isNaN(costVal) || costVal < 0) return;

      const map = getCostMap();
      map[`name:${itemName}`] = costVal;
      saveCostMap(map);

      if (costInput) costInput.value = "";

      setTimeout(async () => {
        const dbProds = await fetchDbProducts(true);
        const latestMap = getCostMap();
        dbProds.forEach((p) => {
          if (p.name && latestMap[`name:${p.name.trim()}`] !== undefined) {
            latestMap[`id:${p.id}`] = latestMap[`name:${p.name.trim()}`];
          }
        });
        saveCostMap(latestMap);
        renderCostBadgesInItemsList(dbProds);
        refreshProfitCard();
      }, 900);
    });
  }

  async function renderCostBadgesInItemsList(prefetchedRows) {
    if (isRenderingBadges) return;
    const listBox = document.getElementById("itemsList");
    if (!listBox) return;

    isRenderingBadges = true;
    try {
      const rows = prefetchedRows || (await fetchDbProducts(false));
      const map = getCostMap();
      const idByName = new Map();
      rows.forEach((r) => {
        if (r.name) idByName.set(r.name.trim(), r.id);
      });

      const rowEls = Array.from(listBox.querySelectorAll(".row"));
      rowEls.forEach((rowEl) => {
        const titleEl = rowEl.querySelector("b");
        if (!titleEl) return;
        const nameText = (titleEl.textContent || "").split("•")[0].trim();
        const prodId = idByName.get(nameText);
        const currentCost = prodId && map[`id:${prodId}`] !== undefined
          ? Number(map[`id:${prodId}`])
          : (map[`name:${nameText}`] !== undefined ? Number(map[`name:${nameText}`]) : 0);

        let badge = rowEl.querySelector("[data-zg-cost-badge='1']");
        if (!badge) {
          badge = document.createElement("div");
          badge.setAttribute("data-zg-cost-badge", "1");
          badge.style.fontSize = "11px";
          badge.style.color = "#0f766e";
          badge.style.fontWeight = "700";
          badge.style.marginTop = "2px";
          titleEl.parentNode.appendChild(badge);
        }
        badge.textContent = `الكلفة: ${fmt(currentCost)}`;

        let btn = rowEl.querySelector("[data-zg-cost-btn='1']");
        if (!btn) {
          btn = document.createElement("button");
          btn.type = "button";
          btn.className = "sec sm";
          btn.setAttribute("data-zg-cost-btn", "1");
          btn.textContent = "الكلفة";
          btn.onclick = (ev) => {
            ev.stopPropagation();
            const input = prompt(`أدخل كلفة "${nameText}" (ل.س):`, String(currentCost));
            if (input === null) return;
            const val = Number(input);
            if (isNaN(val) || val < 0) return;
            const nextMap = getCostMap();
            nextMap[`name:${nameText}`] = val;
            if (prodId) nextMap[`id:${prodId}`] = val;
            saveCostMap(nextMap);
            renderCostBadgesInItemsList(rows);
            refreshProfitCard();
          };
          const actionGroup = rowEl.querySelector("div:last-child");
          if (actionGroup && actionGroup !== titleEl.parentNode) {
            actionGroup.appendChild(btn);
          } else {
            rowEl.appendChild(btn);
          }
        }
      });
    } finally {
      isRenderingBadges = false;
    }
  }

  function ensureProfitBoxInFinance() {
    const finSec = document.getElementById("sec-finance");
    if (!finSec || document.getElementById("zgProfitBox")) return;

    const statsEl = finSec.querySelector(".stats");
    const box = document.createElement("div");
    box.id = "zgProfitBox";
    box.style.cssText = "background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:12px; margin:10px 0;";
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
        <span>كلفة المواد المباعة:</span>
        <b id="zgCogsVal" style="color:#0f766e;">0.00 ل.س</b>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:16px; font-weight:800; padding-top:6px; border-top:1px dashed #86efac;">
        <span>صافي الربح:</span>
        <span id="zgNetProfitVal" style="color:#15803d;">0.00 ل.س</span>
      </div>
    `;

    if (statsEl && statsEl.nextSibling) {
      finSec.insertBefore(box, statsEl.nextSibling);
    } else {
      finSec.prepend(box);
    }
  }

  function parseNumberFromEl(id) {
    const el = document.getElementById(id);
    if (!el) return 0;
    const num = parseFloat(String(el.textContent || "").replace(/[^\d.-]/g, ""));
    return isNaN(num) ? 0 : num;
  }

  async function refreshProfitCard() {
    ensureProfitBoxInFinance();
    const map = getCostMap();
    const salesRows = await fetchDbSales();

    let totalCogs = 0;
    salesRows.forEach((sale) => {
      const items = Array.isArray(sale.items) ? sale.items : [];
      items.forEach((it) => {
        const qty = Number(it.qty || 1);
        const pid = it.id || it.product_id || "";
        const pname = (it.name || "").trim();
        const unitCost = pid && map[`id:${pid}`] !== undefined
          ? Number(map[`id:${pid}`])
          : (map[`name:${pname}`] !== undefined ? Number(map[`name:${pname}`]) : 0);
        totalCogs += Math.max(0, unitCost) * Math.max(0, qty);
      });
    });

    const salesTotal = parseNumberFromEl("fSales") || parseNumberFromEl("sumSales") ||
      salesRows.reduce((s, r) => s + Number(r.total_amount || 0), 0);
    const expTotal = parseNumberFromEl("fExp") || parseNumberFromEl("sumExp");

    const netProfit = salesTotal - totalCogs - expTotal;

    const cogsEl = document.getElementById("zgCogsVal");
    const profitEl = document.getElementById("zgNetProfitVal");
    if (cogsEl) cogsEl.textContent = fmt(totalCogs);
    if (profitEl) {
      profitEl.textContent = fmt(netProfit);
      profitEl.style.color = netProfit >= 0 ? "#15803d" : "#dc2626";
    }
  }

  function init() {
    injectCostInputInItems();
    renderCostBadgesInItemsList();
    ensureProfitBoxInFinance();
    refreshProfitCard();

    const itemsList = document.getElementById("itemsList");
    if (itemsList) {
      let badgeTimer = null;
      new MutationObserver(() => {
        if (isRenderingBadges) return;
        clearTimeout(badgeTimer);
        badgeTimer = setTimeout(() => renderCostBadgesInItemsList(), 150);
      }).observe(itemsList, { childList: true });
    }

    const finSec = document.getElementById("sec-finance");
    if (finSec) {
      finSec.addEventListener("click", (e) => {
        if (e.target && e.target.tagName === "BUTTON") {
          setTimeout(refreshProfitCard, 500);
        }
      });
    }

    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest("button");
      if (!btn) return;
      const txt = (btn.textContent || "").trim();
      if (txt.includes("المالية") || txt.includes("الأصناف") || txt.includes("إتمام الفاتورة")) {
        setTimeout(() => {
          injectCostInputInItems();
          renderCostBadgesInItemsList();
          refreshProfitCard();
        }, 450);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
