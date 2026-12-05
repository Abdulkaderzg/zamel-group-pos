(function () {
  const SESSION_KEY = "zg_lumera_session_v1";
  const CART_DRAFT_KEY = "zg_lumera_cart_draft_v1";
  const SUPABASE_BASE = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const SUPABASE_HOST = "ltdyfuudhudgrxbiujea.supabase.co";
  const API_KEY = "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";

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
    } catch (_) {}
  }

  function saveCartDraftFromDOM() {
    try {
      const cartBox = document.getElementById("cartBox");
      if (!cartBox) return;
      const rows = Array.from(cartBox.querySelectorAll(".row"));
      if (!rows.length) {
        localStorage.removeItem(CART_DRAFT_KEY);
        return;
      }
      const items = rows.map((r) => (r.innerText || r.textContent || "").trim()).filter(Boolean);
      if (items.length) {
        localStorage.setItem(CART_DRAFT_KEY, JSON.stringify(items));
      }
    } catch (_) {}
  }

  function restoreCartDraftIfEmpty() {
    try {
      const cartBox = document.getElementById("cartBox");
      if (!cartBox) return;
      const currentText = (cartBox.textContent || "").trim();
      if (currentText && currentText !== "الفاتورة فارغة") return;

      const raw = localStorage.getItem(CART_DRAFT_KEY);
      if (!raw) return;
      const items = JSON.parse(raw);
      if (!Array.isArray(items) || !items.length) return;

      cartBox.innerHTML = items
        .map(
          (line) =>
            `<div class="row"><div><b>${line}</b><div style="font-size:11px; color:#64748b;">مسودة محفوظة</div></div></div>`
        )
        .join("");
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

    restoreCartDraftIfEmpty();
  }

  function bindEvents() {
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target && e.target.closest("button");
        if (!btn) return;
        const txt = (btn.textContent || "").trim();
        const onclickAttr = btn.getAttribute("onclick") || "";

        if (txt === "دخول" || /doLogin\s*\(/.test(onclickAttr)) {
          const emailVal = document.getElementById("email")?.value?.trim() || "";
          if (emailVal) writeSession({ email: emailVal, loggedIn: true });
        }

        if (txt === "خروج" || /location\.reload\s*\(/.test(onclickAttr)) {
          clearSession();
        }

        if (txt === "تفريغ" || txt === "✓ أكمل" || txt === "إتمام الفاتورة") {
          localStorage.removeItem(CART_DRAFT_KEY);
        }
      },
      true
    );

    document.addEventListener("click", () => {
      setTimeout(saveCartDraftFromDOM, 80);
    });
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
