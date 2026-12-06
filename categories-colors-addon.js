(function () {
  const CATS = ["الكل", "مشروبات", "وافل وكريب", "آيس كريم", "مواد جاهزة"];
  const COLORS = {
    "مشروبات": { bg: "#e0f2fe", border: "#0284c7" },
    "وافل وكريب": { bg: "#fef3c7", border: "#d97706" },
    "آيس كريم": { bg: "#fce7f3", border: "#db2777" },
    "مواد جاهزة": { bg: "#dcfce7", border: "#16a34a" }
  };

  let isUpdating = false;

  function norm(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  }

  function addIceCreamSelect() {
    const sel = document.getElementById("pCat");
    if (!sel) return;
    const exists = Array.from(sel.options).some(o => norm(o.value) === "آيس كريم");
    if (!exists) {
      const opt = document.createElement("option");
      opt.value = "آيس كريم";
      opt.textContent = "آيس كريم";
      sel.appendChild(opt);
    }
  }

  function ensureIceCreamChip() {
    const bar = document.getElementById("catsBar");
    if (!bar) return;

    const existingChips = Array.from(bar.querySelectorAll(".chip"));
    const hasIceCream = existingChips.some(btn => norm(btn.textContent) === "آيس كريم");

    if (!hasIceCream) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = "آيس كريم";
      btn.setAttribute("data-cat", "آيس كريم");

      const readyChip = existingChips.find(b => norm(b.textContent) === "مواد جاهزة");
      if (readyChip) {
        bar.insertBefore(btn, readyChip);
      } else {
        bar.appendChild(btn);
      }
    }

    bar.querySelectorAll(".chip").forEach(btn => {
      if (btn.dataset.lumeraBound === "1") return;
      btn.dataset.lumeraBound = "1";

      btn.addEventListener("click", function () {
        const chosen = norm(btn.getAttribute("data-cat") || btn.textContent || "الكل");
        bar.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
        btn.classList.add("active");

        if (typeof window.setCat === "function") {
          window.setCat(chosen);
        }

        setTimeout(() => {
          const grid = document.getElementById("itemsGrid");
          if (chosen === "الكل" && grid && grid.children.length === 0 && typeof window.renderGrid === "function") {
            window.renderGrid();
          }
          applyColors();
        }, 40);
      });
    });
  }

  function detectCategory(tile, activeCat) {
    const txt = norm(tile.textContent);

    if (txt.includes("وافل") || txt.includes("كريب")) return "وافل وكريب";
    if (txt.includes("آيس كريم") || txt.includes("ايس كريم") || txt.includes("بوظة") || txt.includes("جيلاتي")) return "آيس كريم";
    if (txt.includes("بسكوت") || txt.includes("شيبس") || txt.includes("بيبسي") || txt.includes("كولا") || txt.includes("مياه")) return "مواد جاهزة";
    if (
      txt.includes("لاتيه") ||
      txt.includes("اسبريسو") ||
      txt.includes("إسبريسو") ||
      txt.includes("كابتشينو") ||
      txt.includes("موكا") ||
      txt.includes("هوت شوكولا") ||
      txt.includes("شوكولا") ||
      txt.includes("سموذي") ||
      txt.includes("شاي") ||
      txt.includes("عصير") ||
      txt.includes("قهوة")
    ) {
      return "مشروبات";
    }

    if (activeCat && activeCat !== "الكل" && COLORS[activeCat]) {
      return activeCat;
    }

    return "مشروبات";
  }

  function applyColors() {
    if (isUpdating) return;
    isUpdating = true;

    try {
      const grid = document.getElementById("itemsGrid");
      const catsBar = document.getElementById("catsBar");
      if (!grid) return;

      if (catsBar) {
        catsBar.style.setProperty("max-width", "100%", "important");
      }
      grid.style.setProperty("width", "100%", "important");
      grid.style.setProperty("max-width", "100%", "important");

      const activeChip = document.querySelector("#catsBar .chip.active");
      const activeCat = norm(activeChip ? activeChip.textContent : "الكل");

      grid.querySelectorAll(".tile").forEach(tile => {
        tile.style.setProperty("box-sizing", "border-box", "important");
        tile.style.setProperty("min-width", "0", "important");

        const catName = detectCategory(tile, activeCat);
        const pal = COLORS[catName] || { bg: "#ffffff", border: "#cbd5e1" };
        tile.style.setProperty("background-color", pal.bg, "important");
        tile.style.setProperty("border-color", pal.border, "important");
      });
    } finally {
      isUpdating = false;
    }
  }

  function runSync() {
    addIceCreamSelect();
    ensureIceCreamChip();
    applyColors();
  }

  const grid = document.getElementById("itemsGrid");
  if (grid) {
    new MutationObserver(() => {
      if (!isUpdating) {
        ensureIceCreamChip();
        applyColors();
      }
    }).observe(grid, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runSync);
  } else {
    runSync();
  }

  setTimeout(runSync, 500);
})();
