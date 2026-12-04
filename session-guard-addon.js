(function () {
  const STORAGE_KEY = "zg_lumera_session_v1";

  function saveCurrentSession() {
    try {
      const emailInput = document.querySelector('input[type="email"], #email, #loginEmail');
      const tokenVal = window.token || (window.ZG_CORE && window.ZG_CORE.token) || localStorage.getItem("sb_token") || localStorage.getItem("access_token") || "";
      const userEmail = (emailInput && emailInput.value && emailInput.value.trim()) || localStorage.getItem("zg_user_email") || "";

      const payload = {
        token: tokenVal,
        email: userEmail,
        savedAt: Date.now()
      };

      if (tokenVal || userEmail) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        if (userEmail) localStorage.setItem("zg_user_email", userEmail);
      }
    } catch (_) {}
  }

  function restoreSessionIfNeeded() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data) return;

      if (data.token && !window.token) {
        window.token = data.token;
      }

      const loginBox = document.getElementById("loginBox") || document.getElementById("authBox") || document.querySelector(".login-wrap, .auth-wrap");
      const appBox = document.getElementById("appBox") || document.getElementById("mainApp") || document.querySelector(".app-wrap, .pos-app");

      if (loginBox && appBox && (data.token || data.email)) {
        const isLoginVisible = getComputedStyle(loginBox).display !== "none";
        if (isLoginVisible) {
          loginBox.style.display = "none";
          appBox.style.display = "";
        }
      }
    } catch (_) {}
  }

  function boot() {
    restoreSessionIfNeeded();
    setInterval(saveCurrentSession, 1500);
    setTimeout(restoreSessionIfNeeded, 400);
    setTimeout(restoreSessionIfNeeded, 1200);

    document.addEventListener("click", () => {
      setTimeout(saveCurrentSession, 300);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
