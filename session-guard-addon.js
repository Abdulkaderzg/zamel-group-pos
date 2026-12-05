(function () {
  const SESSION_KEY = "zg_lumera_session_v2";
  const STATE_KEY = "zg_lumera_full_state_v2";
  const CATALOG_KEY = "zg_lumera_catalog_v2";
  const SUPABASE_BASE = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const SUPABASE_HOST = "ltdyfuudhudgrxbiujea.supabase.co";
  const API_KEY = "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";

  const FIELD_IDS = [
    "pName", "pCat", "pPrice", "pStockMode", "pQty",
    "discountPct", "customTotal", "payMethod",
    "eTitle", "eAmount", "carryVal", "dFrom", "dTo"
  ];

  let cartItems = [];
  let activeCat = "الكل";
  let activeTab = "pos";
  let isDirtyWork = false;

  function money(n) {
    return `${Number(n || 0).toFixed(2)} ل.س`;
  }

  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && (d.access_token || d.loggedIn) ? d : null;
    } catch (_) {
      return null;
    }
  }

  function writeSession(partial = {}) {
    try {
      const prev = readSession() || {};
      const emailInput = document.getElementById("email")?.value?.trim() || "";
      const next = {
        access_token: partial.access_token || prev.access_token || "",
        refresh_token: partial.refresh_token || prev.refresh_token || "",
        user: partial.user || prev.user || null,
        email: (partial.user && partial.user.email) || partial.email || emailInput || prev.email || "",
        loggedIn: true,
        savedAt: Date.now()
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(STATE_KEY);
      cartItems = [];
      isDirtyWork = false;
    } catch (_) {}
  }

  function readStockMap() {
    try {
      return JSON.parse(localStorage.getItem(`zg_stock_${STORE_ID}`) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveCatalog(items) {
    try {
      if (Array.isArray(items) && items.length) {
        localStorage.setItem(CATALOG_KEY, JSON.stringify(items));
        window.__lumeraProducts = items;
      }
    } catch (_) {}
  }

  function readCatalog() {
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

  function collectFields() {
    const fields = {};
    FIELD_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) fields[id] = el.value;
    });
    return fields;
  }

  function persistState() {
    try {
      const fields = collectFields();
      const hasTyped = ["pName", "pPrice", "pQty", "eTitle", "eAmount", "discountPct", "customTotal"]
        .some((k) => String(fields[k] || "").trim() !== "");
      isDirtyWork = cartItems.length > 0 || hasTyped;

      localStorage.setItem(
        STATE_KEY,
        JSON.stringify({
          tab: activeTab,
          cat: activeCat,
          cart: cartItems,
          fields
        })
      );
    } catch (_) {}
  }

  function readState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function detectCurrentTab() {
    const sections = ["sec-pos", "sec-items", "sec-finance"];
    for (const secId of sections) {
      const el = document.getElementById(secId);
      if (el && !el.classList.contains("hidden")) {
        return secId.replace("sec-", "");
      }
    }
    const activeNav = document.querySelector(".nav button.active");
    if (activeNav && activeNav.id && activeNav.id.startsWith("t-")) {
      return activeNav.id.replace("t-", "");
    }
    return activeTab || "pos";
  }

  function applyTabView(tabName) {
    if (!tabName) return;
    activeTab = tabName;

    const btn = document.getElementById(`t-${tabName}`);
    if (btn && typeof btn.click === "function") {
      btn.click();
    } else {
      ["pos", "items", "finance"].forEach((id) => {
        const sec = document.getElementById(`sec-${id}`);
        const navBtn = document.getElementById(`t-${id}`);
        if (sec) sec.classList.toggle("hidden", id !== tabName);
        if (navBtn) navBtn.classList.toggle("active", id === tabName);
      });
    }
    persistState();
  }

  function renderCartUI() {
    const box = document.getElementById("cartBox");
    if (!box) return;

    if (!cartItems.length) {
      box.textContent = "الفاتورة فارغة";
    } else {
      box.innerHTML = cartItems
        .map(
          (item, idx) => `
          <div class="row">
            <div>
              <b>${item.name}</b>
              <div style="font-size:11px; color:#64748b;">${money(item.price)} × ${item.qty}</div>
            </div>
            <div style="display:flex; gap:5px;">
              <button type="button" class="sec sm" data-zg-step="${idx}" data-zg-d="-1">-</button>
              <button type="button" class="sec sm" data-zg-step="${idx}" data-zg-d="1">+</button>
            </div>
          </div>`
        )
        .join("");
    }

    const sub = cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
    const pctEl = document.getElementById("discountPct");
    const custEl = document.getElementById("customTotal");
    const pct = Math.min(100, Math.max(0, Number(pctEl?.value || 0)));
    const disc = (sub * pct) / 100;
    const autoTotal = Math.max(0, sub - disc);
    const custVal = custEl && custEl.value !== "" && !isNaN(Number(custEl.value))
      ? Math.max(0, Number(custEl.value))
      : null;
    const finalTotal = custVal !== null ? custVal : autoTotal;

    const subText = document.getElementById("subText");
    const discText = document.getElementById("discText");
    const totalText = document.getElementById("totalText");
    if (subText) subText.textContent = money(sub);
    if (discText) discText.textContent = `- ${money(disc)}`;
    if (totalText) totalText.textContent = money(finalTotal);
  }

  function renderCatalogUI(items) {
    const list = Array.isArray(items) && items.length ? items : readCatalog();
    if (!list.length) return;
    saveCatalog(list);

    const catsBar = document.getElementById("catsBar");
    if (catsBar) {
      const baseCats = ["الكل", "مشروبات", "وافل وكريب", "مواد جاهزة"];
      const extra = Array.from(new Set(list.map((p) => p.category).filter(Boolean)));
      const allCats = Array.from(new Set([...baseCats, ...extra]));
      catsBar.innerHTML = allCats
        .map(
          (c) => `<button type="button" class="chip ${activeCat === c ? "active" : ""}" data-zg-cat="${c}">${c}</button>`
        )
        .join("");
    }

    const grid = document.getElementById("itemsGrid");
    if (grid) {
      const filtered = list.filter((p) => activeCat === "الكل" || p.category === activeCat);
      grid.innerHTML = filtered.length
        ? filtered
            .map(
              (p) => `
              <div class="tile" data-zg-pid="${p.id}">
                <div style="font-weight:800; font-size:13px;">${p.name}</div>
                <div style="color:#ea580c; font-weight:800; font-size:12px; margin-top:4px;">${money(p.price)}</div>
                <div style="font-size:11px; color:#64748b; margin-top:4px;">${
                  p.countable ? `العدد: ${p.qty ?? 0}` : "عدد لا نهائي"
                }</div>
              </div>`
            )
            .join("")
        : `<div style="font-size:13px; color:#64748b;">لا توجد أصناف في هذا القسم.</div>`;
    }

    const listEl = document.getElementById("itemsList");
    if (listEl) {
      listEl.innerHTML = list
        .map(
          (p) => `
          <div class="row">
            <div>
              <b>${p.name}</b>
              <div style="font-size:11px; color:#64748b;">${p.category} • ${money(p.price)} • ${
            p.countable ? `متبقي: ${p.qty ?? 0}` : "عدد لا نهائي"
          }</div>
            </div>
          </div>`
        )
        .join("");
    }
  }

  function mapRowsToCatalog(rows) {
    const stockMap = readStockMap();
    return rows.map((r) => {
      const s = stockMap[r.id];
      const price =
        Array.isArray(r.sizes) && r.sizes[0]
          ? Number(r.sizes[0].price || 0)
          : Number(r.price || 0);
      return {
        id: r.id,
        name: r.name || "",
        category: r.category || "مشروبات",
        price,
        countable: s ? Boolean(s.countable) : false,
        qty: s && s.countable ? Math.max(0, Number(s.qty || 0)) : null
      };
    });
  }

  async function syncCatalogFromServer(sess) {
    renderCatalogUI(readCatalog());
    if (!sess?.access_token) return;

    try {
      const res = await fetch(
        `${SUPABASE_BASE}/rest/v1/products?store_id=eq.${encodeURIComponent(STORE_ID)}&order=created_at.desc`,
        {
          headers: {
            "Content-Type": "application/json",
            apikey: API_KEY,
            Authorization: `Bearer ${sess.access_token}`
          }
        }
      );
      if (!res.ok) return;
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length) {
        renderCatalogUI(mapRowsToCatalog(rows));
      }
    } catch (_) {}
  }

  function installFetchHook() {
    if (typeof window.fetch !== "function" || window.__zgStateFetchHooked) return;
    window.__zgStateFetchHooked = true;
    const origFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const nextInit = { ...init };
      const sess = readSession();

      if (url.includes(SUPABASE_HOST) && !url.includes("/auth/v1/token") && sess?.access_token) {
        const headers = new Headers(
          nextInit.headers || (typeof input !== "string" && input && input.headers) || {}
        );
        const auth = headers.get("Authorization") || "";
        if (!auth || auth.includes("sb_publishable_")) {
          headers.set("Authorization", `Bearer ${sess.access_token}`);
        }
        nextInit.headers = headers;
      }

      const res = await origFetch(input, nextInit);

      if (url.includes("/auth/v1/token") && res.ok) {
        try {
          const clone = res.clone();
          const body = await clone.json();
          if (body && body.access_token) {
            writeSession(body);
            setTimeout(() => syncCatalogFromServer(readSession()), 200);
          }
        } catch (_) {}
      }

      if (url.includes("/rest/v1/products") && res.ok && (!nextInit.method || nextInit.method === "GET")) {
        try {
          const clone = res.clone();
          const rows = await clone.json();
          if (Array.isArray(rows) && rows.length) {
            renderCatalogUI(mapRowsToCatalog(rows));
          }
        } catch (_) {}
      }

      return res;
    };
  }

  function restoreEverything(sess) {
    const loginView = document.getElementById("loginView");
    const appView = document.getElementById("appView");
    const userInfo = document.getElementById("userInfo");

    if (loginView) loginView.classList.add("hidden");
    if (appView) appView.classList.remove("hidden");
    if (userInfo && sess?.email) userInfo.textContent = sess.email;

    const st = readState();
    if (st) {
      if (st.cat) activeCat = st.cat;
      if (Array.isArray(st.cart)) cartItems = st.cart;
      if (st.fields) {
        FIELD_IDS.forEach((id) => {
          const el = document.getElementById(id);
          if (el && typeof st.fields[id] === "string") {
            el.value = st.fields[id];
          }
        });
        const stockBox = document.getElementById("stockBox");
        const modeEl = document.getElementById("pStockMode");
        if (stockBox && modeEl) {
          stockBox.classList.toggle("hidden", modeEl.value !== "qty");
        }
      }
      if (st.tab) {
        setTimeout(() => applyTabView(st.tab), 80);
      }
    }

    renderCatalogUI(readCatalog());
    renderCartUI();
    persistState();
    syncCatalogFromServer(sess);

    setTimeout(() => renderCatalogUI(readCatalog()), 500);
    setTimeout(() => renderCatalogUI(readCatalog()), 1400);
  }

  function bindAllEvents() {
    document.addEventListener("input", persistState, true);
    document.addEventListener("change", persistState, true);

    document.addEventListener(
      "click",
      (e) => {
        const catBtn = e.target && e.target.closest("[data-zg-cat]");
        if (catBtn) {
          activeCat = catBtn.getAttribute("data-zg-cat") || "الكل";
          renderCatalogUI(readCatalog());
          persistState();
          return;
        }

        const tile = e.target && e.target.closest("[data-zg-pid]");
        if (tile) {
          const pid = tile.getAttribute("data-zg-pid");
          const prod = readCatalog().find((x) => String(x.id) === String(pid));
          if (prod) {
            if (prod.countable && Number(prod.qty || 0) <= 0) return;
            const ex = cartItems.find((x) => String(x.id) === String(prod.id));
            const nextQty = (ex ? ex.qty : 0) + 1;
            if (prod.countable && nextQty > Number(prod.qty || 0)) return;
            if (ex) ex.qty = nextQty;
            else cartItems.push({ id: prod.id, name: prod.name, price: prod.price, qty: 1, countable: prod.countable });
            renderCartUI();
            persistState();
          }
          return;
        }

        const stepBtn = e.target && e.target.closest("[data-zg-step]");
        if (stepBtn) {
          const idx = Number(stepBtn.getAttribute("data-zg-step"));
          const delta = Number(stepBtn.getAttribute("data-zg-d"));
          const item = cartItems[idx];
          if (item) {
            const next = item.qty + delta;
            if (next <= 0) cartItems.splice(idx, 1);
            else item.qty = next;
            renderCartUI();
            persistState();
          }
          return;
        }

        const btn = e.target && e.target.closest("button");
        if (!btn) return;

        const txt = (btn.textContent || "").trim();
        const onclickAttr = btn.getAttribute("onclick") || "";

        if (btn.id && btn.id.startsWith("t-")) {
          activeTab = btn.id.replace("t-", "");
          setTimeout(() => {
            renderCatalogUI(readCatalog());
            persistState();
          }, 80);
        }

        if (txt === "دخول" || /doLogin\s*\(/.test(onclickAttr)) {
          const em = document.getElementById("email")?.value?.trim() || "";
          writeSession({ email: em, loggedIn: true });
        }

        if (txt === "خروج" || /location\.reload\s*\(/.test(onclickAttr)) {
          clearSession();
        }

        if (txt === "تفريغ" || txt === "✓ أكمل" || txt === "إتمام الفاتورة") {
          cartItems = [];
          renderCartUI();
          persistState();
        }

        if (txt === "حفظ الصنف") {
          ["pName", "pPrice", "pQty"].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.value = "";
          });
          setTimeout(() => {
            syncCatalogFromServer(readSession());
            persistState();
          }, 500);
        }

        if (txt === "حفظ المصروف") {
          ["eTitle", "eAmount"].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.value = "";
          });
          setTimeout(persistState, 300);
        }
      },
      true
    );

    window.addEventListener("beforeunload", (e) => {
      activeTab = detectCurrentTab();
      persistState();
      if (isDirtyWork && readSession()) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
  }

  function start() {
    installFetchHook();
    bindAllEvents();
    const sess = readSession();
    if (sess) {
      restoreEverything(sess);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
