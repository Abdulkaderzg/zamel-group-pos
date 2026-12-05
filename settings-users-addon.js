(function () {
  const STORE_ID = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";

  const THEME_KEY = `zg_ui_theme_${STORE_ID}`;
  const USERS_KEY = `zg_staff_users_${STORE_ID}`;
  const ACTIVE_ROLE_KEY = `zg_active_role_${STORE_ID}`;

  const THEMES = {
    lumera: {
      name: "لوميرا الافتراضي",
      accent: "#ea580c",
      bg: "#f8fafc",
      card: "#ffffff",
      text: "#0f172a"
    },
    espresso: {
      name: "إسبريسو دافئ",
      accent: "#78350f",
      bg: "#fdf8f6",
      card: "#fffdfb",
      text: "#29150b"
    },
    emerald: {
      name: "زمردي حديث",
      accent: "#0f766e",
      bg: "#f0fdfa",
      card: "#ffffff",
      text: "#042f2e"
    },
    slate: {
      name: "رمادي داكن أنيق",
      accent: "#2563eb",
      bg: "#0f172a",
      card: "#1e293b",
      text: "#f8fafc"
    }
  };

  function getTheme() {
    try {
      const saved = JSON.parse(localStorage.getItem(THEME_KEY) || "null");
      return { ...THEMES.lumera, ...(saved || {}) };
    } catch (_) {
      return { ...THEMES.lumera };
    }
  }

  function saveTheme(t) {
    localStorage.setItem(THEME_KEY, JSON.stringify(t));
    applyTheme(t);
  }

  function applyTheme(t) {
    const cfg = t || getTheme();
    let styleEl = document.getElementById("zg-custom-theme-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "zg-custom-theme-style";
      document.head.appendChild(styleEl);
    }

    const isDark = cfg.bg.toLowerCase() === "#0f172a";
    styleEl.textContent = `
      :root {
        --zg-accent: ${cfg.accent};
        --zg-bg: ${cfg.bg};
        --zg-card: ${cfg.card};
        --zg-text: ${cfg.text};
      }
      body {
        background-color: var(--zg-bg) !important;
        color: var(--zg-text) !important;
      }
      .card, .tile, .row, .panel, .box {
        background-color: var(--zg-card) !important;
        color: var(--zg-text) !important;
      }
      button.main, .chip.active, .btn-primary {
        background-color: var(--zg-accent) !important;
        border-color: var(--zg-accent) !important;
        color: #ffffff !important;
      }
      .zg-role-locked {
        opacity: 0.35;
        pointer-events: none !important;
        filter: grayscale(0.7);
      }
      .zg-settings-card {
        background: var(--zg-card);
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        padding: 14px;
        margin-bottom: 12px;
      }
      .zg-user-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 10px;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        margin-top: 6px;
        font-size: 13px;
        ${isDark ? "border-color:#334155;" : ""}
      }
    `;
  }

  function getUsers() {
    try {
      const list = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function saveUsers(list) {
    localStorage.setItem(USERS_KEY, JSON.stringify(list));
  }

  function getActiveRole() {
    return localStorage.getItem(ACTIVE_ROLE_KEY) || "admin";
  }

  function setActiveRole(role) {
    localStorage.setItem(ACTIVE_ROLE_KEY, role === "staff" ? "staff" : "admin");
    applyRolePermissions();
    renderSettingsPanel();
  }

  function isStaffRestricted() {
    return getActiveRole() === "staff";
  }

  function applyRolePermissions() {
    const restricted = isStaffRestricted();

    // إخفاء أو قفل تبويبات وعناصر الإدارة والمالية والجرد للموظف/المحاسب
    const navButtons = Array.from(document.querySelectorAll("nav button, .tabs button, .bottom-nav button, footer button, button"));
    navButtons.forEach((btn) => {
      const txt = (btn.textContent || "").trim();
      if (
        txt.includes("الأصناف") ||
        txt.includes("الجرد") ||
        txt.includes("المالية") ||
        txt.includes("الإعدادات")
      ) {
        btn.classList.toggle("zg-role-locked", restricted);
      }
    });

    const secItems = document.getElementById("sec-items");
    const secFinance = document.getElementById("sec-finance");
    const secSettings = document.getElementById("zg-sec-settings");

    if (restricted) {
      if (secItems) secItems.style.display = "none";
      if (secFinance) secFinance.style.display = "none";
      if (secSettings) secSettings.style.display = "none";

      // التأكد من بقاء تبويب الكاشير متاحاً
      const posBtn = navButtons.find((b) => (b.textContent || "").includes("الكاشير"));
      if (posBtn && !secSettings?.contains(posBtn)) {
        // لا نكسر التنقل الأساسي، فقط نمنع فتح الأقسام المقيدة
      }
    } else {
      if (secItems) secItems.style.display = "";
      if (secFinance) secFinance.style.display = "";
    }
  }

  function showSettingsSection() {
    if (isStaffRestricted()) {
      alert("هذا القسم مخصص لحساب الأدمن فقط.");
      return;
    }

    // إخفاء الأقسام الأخرى إن وُجدت
    ["sec-pos", "sec-items", "sec-finance"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });

    let sec = document.getElementById("zg-sec-settings");
    if (!sec) {
      sec = document.createElement("section");
      sec.id = "zg-sec-settings";
      sec.style.padding = "12px";
      const anchor = document.getElementById("sec-finance") || document.body;
      if (anchor.parentNode) {
        anchor.parentNode.insertBefore(sec, anchor.nextSibling);
      } else {
        document.body.appendChild(sec);
      }
    }
    sec.style.display = "block";
    renderSettingsPanel();
  }

  function renderSettingsPanel() {
    const sec = document.getElementById("zg-sec-settings");
    if (!sec) return;

    const theme = getTheme();
    const users = getUsers();
    const role = getActiveRole();

    sec.innerHTML = `
      <div class="zg-settings-card">
        <h3 style="margin:0 0 10px;">⚙️ إعدادات الواجهة والألوان</h3>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
          ${Object.entries(THEMES)
            .map(
              ([key, t]) =>
                `<button type="button" class="sec sm" data-zg-preset="${key}">${t.name}</button>`
            )
            .join("")}
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:13px;">
          <label>اللون الرئيسي: <input id="zgAccentPicker" type="color" value="${theme.accent}" /></label>
          <label>لون الخلفية: <input id="zgBgPicker" type="color" value="${theme.bg}" /></label>
          <label>لون البطاقات: <input id="zgCardPicker" type="color" value="${theme.card}" /></label>
          <label>لون النص: <input id="zgTextPicker" type="color" value="${theme.text}" /></label>
        </div>
        <button id="zgSaveThemeBtn" type="button" class="main" style="margin-top:10px; width:100%;">حفظ مظهر الواجهة</button>
      </div>

      <div class="zg-settings-card">
        <h3 style="margin:0 0 8px;">👥 حسابات المحاسبين وصلاحيات الدخول</h3>
        <div style="font-size:12px; margin-bottom:8px;">
          الدور الحالي النشط: <b>${role === "admin" ? "أدمن (صلاحية كاملة)" : "محاسب / موظف (بيع ومصاريف فقط)"}</b>
        </div>
        <div style="display:flex; gap:6px; margin-bottom:10px;">
          <button id="zgSwitchAdmin" type="button" class="sec sm">دخول كأدمن</button>
          <button id="zgSwitchStaff" type="button" class="sec sm">تبديل لوضع محاسب/موظف</button>
        </div>

        <div style="display:grid; gap:6px; margin-bottom:8px;">
          <input id="zgStaffName" type="text" placeholder="اسم المحاسب أو الموظف" style="padding:8px; border:1px solid #cbd5e1; border-radius:8px;" />
          <input id="zgStaffUser" type="text" placeholder="اسم المستخدم أو البريد" style="padding:8px; border:1px solid #cbd5e1; border-radius:8px;" />
          <input id="zgStaffPin" type="password" placeholder="رمز دخول / كلمة مرور للموظف" style="padding:8px; border:1px solid #cbd5e1; border-radius:8px;" />
          <button id="zgAddStaffBtn" type="button" class="main">إضافة حساب محاسب/موظف</button>
        </div>

        <div id="zgStaffList">
          ${
            users.length
              ? users
                  .map(
                    (u, idx) => `
                <div class="zg-user-item">
                  <div>
                    <b>${u.name}</b> (${u.username}) — <span style="color:#0f766e;">بيع ومصاريف فقط</span>
                  </div>
                  <button type="button" class="sec sm" data-zg-del-user="${idx}">حذف</button>
                </div>
              `
                  )
                  .join("")
              : `<div style="font-size:12px; opacity:0.75;">لا يوجد حسابات محاسبين مضافة بعد.</div>`
          }
        </div>
      </div>
    `;

    sec.querySelectorAll("[data-zg-preset]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-zg-preset");
        if (THEMES[key]) saveTheme(THEMES[key]);
        renderSettingsPanel();
      };
    });

    const saveBtn = document.getElementById("zgSaveThemeBtn");
    if (saveBtn) {
      saveBtn.onclick = () => {
        saveTheme({
          name: "مخصص",
          accent: document.getElementById("zgAccentPicker").value,
          bg: document.getElementById("zgBgPicker").value,
          card: document.getElementById("zgCardPicker").value,
          text: document.getElementById("zgTextPicker").value
        });
        alert("تم حفظ ألوان ومظهر الواجهة.");
      };
    }

    const adminBtn = document.getElementById("zgSwitchAdmin");
    if (adminBtn) adminBtn.onclick = () => setActiveRole("admin");

    const staffBtn = document.getElementById("zgSwitchStaff");
    if (staffBtn) {
      staffBtn.onclick = () => {
        const list = getUsers();
        if (!list.length) {
          alert("أضف حساب محاسب/موظف أولاً أو فعّل وضع المحاسب للتجربة.");
        }
        setActiveRole("staff");
        alert("تم التفعيل إلى وضع المحاسب/الموظف: متاح البيع وإضافة المصاريف فقط.");
      };
    }

    const addStaffBtn = document.getElementById("zgAddStaffBtn");
    if (addStaffBtn) {
      addStaffBtn.onclick = () => {
        const name = (document.getElementById("zgStaffName").value || "").trim();
        const username = (document.getElementById("zgStaffUser").value || "").trim();
        const pin = (document.getElementById("zgStaffPin").value || "").trim();
        if (!name || !username || !pin) {
          alert("يرجى إدخال الاسم واسم المستخدم ورمز الدخول.");
          return;
        }
        const next = getUsers();
        next.push({ name, username, pin, role: "staff" });
        saveUsers(next);
        document.getElementById("zgStaffName").value = "";
        document.getElementById("zgStaffUser").value = "";
        document.getElementById("zgStaffPin").value = "";
        renderSettingsPanel();
      };
    }

    sec.querySelectorAll("[data-zg-del-user]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute("data-zg-del-user"));
        const next = getUsers().filter((_, i) => i !== idx);
        saveUsers(next);
        renderSettingsPanel();
      };
    });
  }

  function ensureSettingsTabButton() {
    if (document.getElementById("zgOpenSettingsBtn")) return;
    const nav = document.querySelector("nav, .tabs, .bottom-nav, footer");
    if (!nav) return;

    const btn = document.createElement("button");
    btn.id = "zgOpenSettingsBtn";
    btn.type = "button";
    btn.textContent = "الإعدادات";
    btn.onclick = () => showSettingsSection();
    nav.appendChild(btn);
  }

  function injectStaffLoginOption() {
    const loginContainer =
      document.getElementById("loginBox") ||
      document.getElementById("authBox") ||
      document.querySelector(".login-wrap, .auth-wrap");
    if (!loginContainer || document.getElementById("zgStaffQuickBox")) return;

    const box = document.createElement("div");
    box.id = "zgStaffQuickBox";
    box.style.cssText = "margin-top:12px; padding:10px; border:1px dashed #94a3b8; border-radius:10px; font-size:12px;";
    box.innerHTML = `
      <div style="font-weight:700; margin-bottom:6px;">دخول سريع لمحاسب / موظف (بيع ومصاريف فقط):</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <input id="zgQuickStaffUser" type="text" placeholder="اسم المستخدم أو البريد" style="flex:1; min-width:120px; padding:6px; border:1px solid #cbd5e1; border-radius:6px;" />
        <input id="zgQuickStaffPin" type="password" placeholder="رمز الدخول" style="width:110px; padding:6px; border:1px solid #cbd5e1; border-radius:6px;" />
        <button id="zgQuickStaffLoginBtn" type="button" class="sec sm">دخول محاسب</button>
      </div>
    `;
    loginContainer.appendChild(box);

    const btn = document.getElementById("zgQuickStaffLoginBtn");
    if (btn) {
      btn.onclick = () => {
        const u = (document.getElementById("zgQuickStaffUser").value || "").trim();
        const p = (document.getElementById("zgQuickStaffPin").value || "").trim();
        const users = getUsers();
        const found = users.find((x) => x.username === u && x.pin === p);
        if (!found) {
          alert("بيانات المحاسب غير صحيحة أو لم يُضف الحساب من لوحة الأدمن.");
          return;
        }
        setActiveRole("staff");
        loginContainer.style.display = "none";
        const appBox = document.getElementById("appBox") || document.getElementById("mainApp") || document.querySelector(".app-wrap, .pos-app");
        if (appBox) appBox.style.display = "";
        applyRolePermissions();
      };
    }
  }

  function boot() {
    applyTheme();
    ensureSettingsTabButton();
    injectStaffLoginOption();
    applyRolePermissions();

    document.addEventListener("click", (e) => {
      const target = e.target && e.target.closest("button");
      if (!target) return;
      if (target.id !== "zgOpenSettingsBtn") {
        const sec = document.getElementById("zg-sec-settings");
        if (sec) sec.style.display = "none";
      }
      setTimeout(applyRolePermissions, 150);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
