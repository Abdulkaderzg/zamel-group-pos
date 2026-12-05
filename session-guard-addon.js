(function () {
  const SESSION_KEY = "zg_lumera_session_v1";
  const SUPABASE_HOST = "ltdyfuudhudgrxbiujea.supabase.co";

  function readSavedSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.access_token ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function writeSavedSession(data) {
    try {
      if (!data || !data.access_token) return;
      const prev = readSavedSession() || {};
      const emailVal =
        (data.user && data.user.email) ||
        document.getElementById("email")?.value?.trim() ||
        prev.email ||
        "";

      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          access_token: data.access_token,
          refresh_token: data.refresh_token || prev.refresh_token || "",
          user: data.user || prev.user || null,
          email: emailVal,
          updatedAt: Date.now()
        })
      );
    } catch (_) {}
  }

  function clearSavedSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function installFetchInterceptor() {
    if (typeof window.fetch !== "function" || window.__zgSessionGuardInstalled) return;
    window.__zgSessionGuardInstalled = true;
    const nativeFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const nextInit = { ...init };
      const sess = readSavedSession();

      if (url.includes(SUPABASE_HOST) && !url.includes("/auth/v1/token") && sess?.access_token) {
        const headers = new Headers(
          nextInit.headers || (typeof input !== "string" && input && input.headers) || {}
        );
        const currentAuth = headers.get("Authorization") || "";
        if (!currentAuth || currentAuth.includes("sb_publishable_")) {
          headers.set("Authorization", `Bearer ${sess.access_token}`);
        }
        nextInit.headers = headers;
      }

      const response = await nativeFetch(input, nextInit);

      if (url.includes("/auth/v1/token") && response.ok) {
        try {
          const clone = response.clone();
          const body = await clone.json();
          if (body && body.access_token) {
            writeSavedSession(body);
          }
        } catch (_) {}
      }

      return response;
    };
  }

  function showAppView(sess) {
    if (!sess || !sess.access_token) return;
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

    const carryVal = document.getElementById("carryVal");
    if (carryVal && carryVal.value === "") {
      const savedCarry = Number(localStorage.getItem("zg_carry_b03bec76-e9f4-42e1-bba8-09e2a7c8322c") || 0);
      carryVal.value = (isNaN(savedCarry) ? 0 : savedCarry).toFixed(2);
    }
  }

  function bindLogoutReset() {
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target && e.target.closest("button");
        if (!btn) return;
        const txt = (btn.textContent || "").trim();
        const onclickAttr = btn.getAttribute("onclick") || "";
        if (txt === "خروج" || /location\.reload\s*\(/.test(onclickAttr)) {
          clearSavedSession();
        }
      },
      true
    );
  }

  function initSessionGuard() {
    installFetchInterceptor();
    bindLogoutReset();
    const sess = readSavedSession();
    if (sess) {
      showAppView(sess);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSessionGuard);
  } else {
    initSessionGuard();
  }
})();
