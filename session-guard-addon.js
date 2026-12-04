(function () {
  const BACKUP_KEY = "zg_lumera_session_backup_v1";

  function saveSessionSnapshot() {
    try {
      const emailInput = document.querySelector(
        'input[type="email"], #email, #loginEmail, #user, input[placeholder*="بريد" i], input[placeholder*="email" i]'
      );
      const emailVal = emailInput && emailInput.value ? emailInput.value.trim() : "";

      const savedKeys = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k === BACKUP_KEY) continue;
        if (/auth|token|session|supa|sb-|user|login/i.test(k)) {
          savedKeys[k] = localStorage.getItem(k);
        }
      }

      if (window.token) {
        savedKeys["__zg_window_token"] = String(window.token);
      }

      if (emailVal || Object.keys(savedKeys).length > 0) {
        localStorage.setItem(
          BACKUP_KEY,
          JSON.stringify({
            email: emailVal,
            keys: savedKeys,
            updatedAt: Date.now()
          })
        );
      }
    } catch (_) {}
  }

  function restoreSessionSnapshot() {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data) return;

      if (data.keys && typeof data.keys === "object") {
        Object.entries(data.keys).forEach(([k, v]) => {
          if (k === "__zg_window_token") {
            if (v && !window.token) window.token = v;
            return;
          }
          if (v !== null && v !== undefined && !localStorage.getItem(k)) {
            localStorage.setItem(k, v);
          }
        });
      }

      const emailInput = document.querySelector(
        'input[type="email"], #email, #loginEmail, #user, input[placeholder*="بريد" i], input[placeholder*="email" i]'
      );
      if (emailInput && data.email && !emailInput.value) {
        emailInput.value = data.email;
        emailInput.dispatchEvent(new Event("input", { bubbles: true }));
        emailInput.dispatchEvent(new Event("change", { bubbles: true }));
      }
    } catch (_) {}
  }

  function startSessionGuard() {
    restoreSessionSnapshot();
    setTimeout(restoreSessionSnapshot, 300);
    setTimeout(restoreSessionSnapshot, 1000);

    setInterval(saveSessionSnapshot, 1200);
    document.addEventListener("input", saveSessionSnapshot, true);
    document.addEventListener("change", saveSessionSnapshot, true);
    document.addEventListener("submit", saveSessionSnapshot, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startSessionGuard);
  } else {
    startSessionGuard();
  }
})();
