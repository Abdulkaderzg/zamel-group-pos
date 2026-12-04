(function () {
  const STORE_ID = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";

  function stockKey() {
    return `zg_stock_${STORE_ID}`;
  }

  function getStockMap() {
    try {
      return JSON.parse(localStorage.getItem(stockKey()) || "{}");
    } catch (_) {
      return {};
    }
  }

  function formatStockLabel(isCountable, qty) {
    if (!isCountable) return "∞";
    const n = Math.max(0, Number(qty || 0));
    return `العدد: ${n}`;
  }

  function injectStyle() {
    if (document.getElementById("zg-stock-style")) return;
    const s = document.createElement("style");
    s.id = "zg-stock-style";
    s.textContent = `
      .zg-inf-sym {
        font-size: 20px;
        font-weight: 800;
        line-height: 1.2;
        color: #1d4ed8;
        display: inline-block;
      }
      .zg-qty-pill {
        font-size: 12px;
        font-weight: 800;
        color: #0f766e;
        display: inline-block;
      }
    `;
    document.head.appendChild(s);
  }

  function applyStockDisplay() {
    injectStyle();
    const map = getStockMap();
    const entriesByName = new Map();
    Object.values(map).forEach((v) => {
      if (v && typeof v === "object") {
        if (v.name) entriesByName.set(String(v.name).trim(), v);
      }
    });

    const grid = document.getElementById("itemsGrid");
    if (grid) {
      grid.querySelectorAll(".tile").forEach((tile) => {
        const divs = Array.from(tile.querySelectorAll("div"));
        const targetDiv = divs.find((d) => (d.textContent || "").includes("عدد لا نهائي") || (d.textContent || "").includes("العدد:"));
        if (!targetDiv) return;

        const txt = (tile.textContent || "").trim();
        let matched = null;
        for (const [n, v] of entriesByName.entries()) {
          if (n && txt.includes(n)) {
            matched = v;
            break;
          }
        }

        if (matched && matched.countable) {
          const q = Math.max(0, Number(matched.qty || 0));
          targetDiv.innerHTML = `<span class="zg-qty-pill">${formatStockLabel(true, q)}</span>`;
        } else if ((targetDiv.textContent || "").includes("عدد لا نهائي")) {
          targetDiv.innerHTML = `<span class="zg-inf-sym" title="عدد لا نهائي">∞</span>`;
        }
      });
    }

    const list = document.getElementById("itemsList");
    if (list) {
      list.querySelectorAll(".row").forEach((row) => {
        const subDiv = row.querySelector("div > div");
        if (!subDiv) return;
        const current = subDiv.textContent || "";
        if (current.includes("عدد لا نهائي")) {
          subDiv.textContent = current.replace(/عدد لا نهائي/g, "∞");
        }
      });
    }
  }

  function boot() {
    applyStockDisplay();
    const grid = document.getElementById("itemsGrid");
    const list = document.getElementById("itemsList");
    if (grid) new MutationObserver(applyStockDisplay).observe(grid, { childList: true, subtree: true });
    if (list) new MutationObserver(applyStockDisplay).observe(list, { childList: true, subtree: true });
    setInterval(applyStockDisplay, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
