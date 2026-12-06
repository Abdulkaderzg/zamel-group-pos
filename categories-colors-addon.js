(function () {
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

  function styleActiveChip(bar, activeBtn) {
    bar.querySelectorAll(".chip").forEach(btn => {
      btn.classList.remove("active");
      btn.style.removeProperty("background-color");
      btn.style.removeProperty("background");
      btn.style.removeProperty("color");
      btn.style.removeProperty("border-color");
    });

    if (activeBtn) {
      activeBtn.classList.add("active");
      activeBtn.style.setProperty("background", "#ea580c", "important");
      activeBtn.style.setProperty("background-color", "#ea580c", "important");
      activeBtn.style.setProperty("color", "#ffffff", "important");
      activeBtn.style.setProperty("border-color", "#ea580c", "important");
    }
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

    // منع الزر الإضافي من دفع قياسات الصفحة أو المربعات
    bar.style.setProperty("max-width", "100%", "important");
    bar.style.setProperty("overflow-x", "auto", "important");
    bar.style.setProperty("flex-wrap", "nowrap", "important");

    let iceBtn = Array.from(bar.querySelectorAll(".chip")).find(b => norm(b.textContent) === "آيس كريم");
    if (!iceBtn) {
      iceBtn = document.createElement("button");
      iceBtn.type = "button";
      iceBtn.className = "chip";
      iceBtn.textContent = "آيس كريم";
      iceBtn.setAttribute("data-cat", "آيس كريم");
      iceBtn.style.setProperty("flex", "0 0 auto", "important");

      const chips = Array.from(bar.querySelectorAll(".chip"));
      const readyChip = chips.find(b => norm(b.textContent) === "مواد جاهزة");
      if (readyChip) {
        bar.insertBefore(iceBtn, readyChip);
      } else {
        bar.appendChild(iceBtn);
      }
    }

    bar.querySelectorAll(".chip").forEach(btn => {
      if (btn.dataset.lumeraBound === "1") return;
      btn.dataset.lumeraBound = "1";

      btn.addEventListener("click", function (e) {
        e.preventDefault();
        const chosen = norm(btn.getAttribute("data-cat") || btn.textContent || "الكل");
        styleActiveChip(bar, btn);

        if (typeof window.setCat === "function") {
          window.setCat(chosen);
        }

        // إذا كان القسم "آيس كريم" ولا يملك دالة خاصة في الكود الأصلي، فلتر العناصر الظاهرة بدقة
        setTimeout(() => {
          const grid = document.getElementById("itemsGrid");
          if (grid && chosen === "آيس كريم") {
            const tiles = Array.from(grid.querySelectorAll(".tile"));
            const matching = tiles.filter(t => {
              const txt = norm(t.textContent);
              return txt.includes("آيس كريم") || txt.includes("ايس كريم") || txt.includes("بوظة") || txt.includes("جيلاتي");
            });
            if (matching.length > 0) {
              tiles.forEach(t => {
                t.style.display = matching.includes(t) ? "" : "none";
              });
            } else {
              tiles.forEach(t => {
                t.style.display = "none";
              });
            }
          } else if (grid) {
            grid.querySelectorAll(".tile").forEach(t => {
              t.style.display = "";
            });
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
      if (!grid) return;

      const activeChip = document.querySelector("#catsBar .chip.active");
      const activeCat = norm(activeChip ? activeChip.textContent : "الكل");

      grid.querySelectorAll(".tile").forEach(tile => {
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
