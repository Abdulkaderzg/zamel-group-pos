(function () {
  const SESSION_KEY = "zg_lumera_session_v1";
  const CART_DRAFT_KEY = "zg_lumera_cart_draft_v1";
  const CATALOG_CACHE_KEY = "zg_lumera_catalog_cache_v1";
  const SUPABASE_BASE = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const SUPABASE_HOST = "ltdyfuudhudgrxbiujea.supabase.co";
  const API_KEY = "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";

  let restoredCart = [];
  let activeCat = "الكل";

  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && (data.access_token || data.loggedIn) ? data : null;
    } catch (_) {
      return null;
    }
  }

  function writeSession(partial) {
    try {
      const prev = readSession() || {};
      const emailInput = document.getElementById("email")?.value?.trim() || "";
      const next = {
        access_token: partial.access_token || prev.access_token || "",
        refresh_token: partial.refresh_token || prev.refresh_token || "",
        user: partial.user || prev.user || null,
        email: (partial.user && partial.user.email) || partial.email || emailInput || prev.email || "",
        loggedIn: true,
        updatedAt: Date.now()
      };
      if (next.access_token || next.loggedIn) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      }
    } catch (_) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(CART_DRAFT_KEY);
      restoredCart = [];
    } catch (_) {}
  }

  function readStockMap() {
    try {
      return JSON.parse(localStorage.getItem(`zg_stock_${STORE_ID}`) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveCatalogCache(items) {
    try {
      if (Array.isArray(items) && items.length) {
        localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(items));
      }
    } catch (_) {}
  }

  function readCatalogCache() {
    try {
      const raw = localStorage.getItem(CATALOG_CACHE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function money(n) {
    return `${Number(n || 0).toFixed(2)} ل.س`;
  }

  function saveCartDraft() {
    try {
      if (!restoredCart.length) {
        localStorage.removeItem(CART_DRAFT_KEY);
        return;
      }
      localStorage.setItem(CART_DRAFT_KEY, JSON.stringify(restoredCart));
    } catch (_) {}
  }

  function loadCartDraft() {
    try {
      const raw = localStorage.getItem(CART_DRAFT_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function renderFallbackCart() {
    const cartBox = document.getElementById("cartBox");
    if (!cartBox) return;

    if (!restoredCart.length) {
      cartBox.textContent = "الفاتورة فارغة";
      const subEl = document.getElementById("subText");
      const discEl = document.getElementById("discText");
      const totEl = document.getElementById("totalText");
      if (subEl) subEl.textContent = money(0);
      if (discEl) discEl.textContent = `- ${money(0)}`;
      if (totEl) totEl.textContent = money(0);
      return;
    }

    cartBox.innerHTML = restoredCart
      .map(
        (item, idx) => `
        <div class="row">
          <div>
            <b>${item.name}</b>
            <div style="font-size:11px; color:#64748b;">${money(item.price)} × ${item.qty}</div>
          </div>
          <div style="display:flex; gap:5px;">
            <button type="button" class="sec sm" data-cart-step="${idx}" data-delta="-1">-</button>
            <button type="button" class="sec sm" data-cart-step="${idx}" data-delta="1">+</button>
          </div>
        </div>`
      )
      .join("");

    const sub = restoredCart.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0);
    const pct = Math.min(100, Math.max(0, Number(document.getElementById("discountPct")?.value || 0)));
    const disc = (sub * pct) / 100;
    const total = Math.max(0, sub - disc);

    const subEl = document.getElementById("subText");
    const discEl = document.getElementById("discText");
    const totEl = document.getElementById("totalText");
    if (subEl) subEl.textContent = money(sub);
    if (discEl) discEl.textContent = `- ${money(disc)}`;
    if (totEl) totEl.textContent = money(total);
  }

  function renderFallbackCats(items) {
    const catsBar = document.getElementById("catsBar");
    if (!catsBar) return;
    const baseCats = ["الكل", "مشروبات", "وافل وكريب", "مواد جاهزة"];
    const extraCats = Array.from(new Set((items || []).map((p) => p.category).filter(Boolean)));
    const allCats = Array.from(new Set([...baseCats, ...extraCats]));

    catsBar.innerHTML = allCats
      .map(
        (c) =>
          `<button type="button" class="chip ${activeCat === c ? "active" : ""}" data-zg-cat="${c}">${c}</button>`
      )
      .join("");
  }

  function renderFallbackCatalog(items) {
    const listSource = Array.isArray(items) && items.length ? items : readCatalogCache();
    if (!listSource.length) return;

    window.__lumeraProducts = listSource;
    saveCatalogCache(listSource);
    renderFallbackCats(listSource);

    const grid = document.getElementById("itemsGrid");
    if (grid) {
      const filtered = listSource.filter((p) => activeCat === "الكل" || p.category === activeCat);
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
      listEl.innerHTML = listSource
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

  async function fetchAndRenderProducts(sess) {
    // ارسم الكاش المخزون فوراً حتى لا يظهر فراغ أثناء التحميل
    const cached = readCatalogCache();
    if (cached.length) {
      renderFallbackCatalog(cached);
    }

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
      if (!Array.isArray(rows) || !rows.length) return;

      const stockMap = readStockMap();
      const items = rows.map((r) => {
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

      renderFallbackCatalog(items);
    } catch (_) {}
  }

  function installFetchHook() {
    if (typeof window.fetch !== "function" || window.__zgSessionHooked) return;
    window.__zgSessionHooked = true;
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
            setTimeout(() => fetchAndRenderProducts(readSession()), 200);
          }
        } catch (_) {}
      }

      if (url.includes("/rest/v1/products") && res.ok && (!nextInit.method || nextInit.method === "GET")) {
        try {
          const clone = res.clone();
          const rows = await clone.json();
          if (Array.isArray(rows) && rows.length) {
            const stockMap = readStockMap();
            const items = rows.map((r) => {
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
            saveCatalogCache(items);
          }
        } catch (_) {}
      }

      return res;
    };
  }

  function applyAppState(sess) {
    if (!sess) return;
    const loginView = document.getElementById("loginView");
    const appView = document.getElementById("appView");
    const userInfo = document.getElementById("userInfo");

    if (loginView) loginView.classList.add("hidden");
    if (appView) appView.classList.remove("hidden");
    if (userInfo && sess.email) {
      userInfo.textContent = sess.email;
    }

    const dFrom = document.getElementById("dFrom");
    const dTo = document.getElementById("dTo");
    if (dFrom && dTo && !dFrom.value && !dTo.value) {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
      ).padStart(2, "0")}`;
      dFrom.value = today;
      dTo.value = today;
    }

    restoredCart = loadCartDraft();
    if (restoredCart.length) {
      renderFallbackCart();
    }

    fetchAndRenderProducts(sess);
    setTimeout(() => renderFallbackCatalog(window.__lumeraProducts || readCatalogCache()), 700);
    setTimeout(() => renderFallbackCatalog(window.__lumeraProducts || readCatalogCache()), 1600);
  }

  function bindEvents() {
    document.addEventListener(
      "click",
      (e) => {
        const catBtn = e.target && e.target.closest("[data-zg-cat]");
        if (catBtn) {
          activeCat = catBtn.getAttribute("data-zg-cat") || "الكل";
          renderFallbackCatalog(window.__lumeraProducts || readCatalogCache());
          return;
        }

        const tile = e.target && e.target.closest("[data-zg-pid]");
        if (tile) {
          const pid = tile.getAttribute("data-zg-pid");
          const list = window.__lumeraProducts || readCatalogCache();
          const prod = list.find((x) => String(x.id) === String(pid));
          if (prod) {
            if (prod.countable && Number(prod.qty || 0) <= 0) return;
            const existing = restoredCart.find((x) => String(x.id) === String(prod.id));
            const nextQty = (existing ? existing.qty : 0) + 1;
            if (prod.countable && nextQty > Number(prod.qty || 0)) return;
            if (existing) {
              existing.qty = nextQty;
            } else {
              restoredCart.push({
                id: prod.id,
                name: prod.name,
                price: prod.price,
                qty: 1,
                countable: prod.countable
              });
            }
            saveCartDraft();
            renderFallbackCart();
          }
          return;
        }

        const stepBtn = e.target && e.target.closest("[data-cart-step]");
        if (stepBtn) {
          const idx = Number(stepBtn.getAttribute("data-cart-step"));
          const delta = Number(stepBtn.getAttribute("data-delta"));
          const item = restoredCart[idx];
          if (item) {
            const next = item.qty + delta;
            if (next <= 0) restoredCart.splice(idx, 1);
            else item.qty = next;
            saveCartDraft();
            renderFallbackCart();
          }
          return;
        }

        const btn = e.target && e.target.closest("button");
        if (!btn) return;
        const txt = (btn.textContent || "").trim();
        const onclickAttr = btn.getAttribute("onclick") || "";

        if (btn.id === "t-pos" || txt === "الكاشير" || btn.id === "t-items" || txt === "الأصناف والجرد") {
          setTimeout(() => {
            renderFallbackCatalog(window.__lumeraProducts || readCatalogCache());
          }, 120);
        }

        if (txt === "دخول" || /doLogin\s*\(/.test(onclickAttr)) {
          const emailVal = document.getElementById("email")?.value?.trim() || "";
          if (emailVal) writeSession({ email: emailVal, loggedIn: true });
        }

        if (txt === "خروج" || /location\.reload\s*\(/.test(onclickAttr)) {
          clearSession();
        }

        if (txt === "تفريغ" || txt === "✓ أكمل" || txt === "إتمام الفاتورة") {
          restoredCart = [];
          localStorage.removeItem(CART_DRAFT_KEY);
          renderFallbackCart();
        }
      },
      true
    );
  }

  function boot() {
    installFetchHook();
    bindEvents();
    const sess = readSession();
    if (sess) {
      applyAppState(sess);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
