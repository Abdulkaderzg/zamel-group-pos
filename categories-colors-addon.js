(function () {
  const COLORS = {
    "مشروبات": { bg: "#e0f2fe", border: "#0284c7" },
    "وافل وكريب": { bg: "#fef3c7", border: "#d97706" },
    "آيس كريم": { bg: "#fce7f3", border: "#db2777" },
    "مواد جاهزة": { bg: "#dcfce7", border: "#16a34a" }
  };

  function norm(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  }

  function injectFixStyles() {
    let style = document.getElementById("lumera-cat-fix-css");
    if (!style) {
      style = document.createElement("style");
      style.id = "lumera-cat-fix-css";
      document.head.appendChild(style);
    }

    style.textContent = `
      html, body {
        width: 100% !important;
        margin: 0 auto !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      #catsBar {
        display: flex !important;
        flex-wrap: wrap !important;
        justify-content: flex-start !important;
        gap: 8px !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      #catsBar .chip {
        flex: 0 0 auto !important;
        white-space: nowrap !important;
      }
      #catsBar .chip.active,
      #catsBar .chip.lumera-active {
        background: #ea580c !important;
        background-color: #ea580c !important;
        color: #ffffff !important;
        border-color: #ea580c !important;
      }
      #catsBar .chip[data-cat="آيس كريم"].active,
      #catsBar .chip[data-cat="آيس كريم"].lumera-active {
        background: #db2777 !important;
        background-color: #db2777 !important;
        color: #ffffff !important;
        border-color: #db2777 !important;
      }
      #itemsGrid {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      @media (min-width: 768px) {
        #itemsGrid {
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        }
      }
      #itemsGrid .tile {
        min-width: 0 !important;
        box-sizing: border-box !important;
      }
    `;
  }

  function addIceCreamOption() {
    const sel = document.getElementById("pCat");
    if (!sel) return;
    if (!Array.from(sel.options).some(o => norm(o.value) === "آيس كريم")) {
      const opt = document.createElement("option");
      opt.value = "آيس كريم";
      opt.textContent = "آيس كريم";
      sel.appendChild(opt);
    }
  }

  function detectCategory(tile, activeCat) {
    const txt = norm(tile.textContent);
    if (txt.includes("وافل") || txt.includes("كريب")) return "وافل وكريب";
    if (txt.includes("آيس كريم") || txt.includes("ايس كريم") || txt.includes("بوظة") || txt.includes("جيلاتي")) return "آيس كريم";
    if (txt.includes("بسكوت") || txt.includes("شيبس") || txt.includes("بيبسي") || txt.includes("كولا") || txt.includes("مياه")) return "مواد جاهزة";
    if (
      txt.includes("لاتيه") || txt.includes("اسبريسو") || txt.includes("إسبريسو") ||
      txt.includes("كابتشينو") || txt.includes("موكا") || txt.includes("هوت شوكولا") ||
      txt.includes("شوكولا") || txt.includes("سموذي") || txt.includes("شاي") ||
      txt.includes("عصير") || txt.includes("قهوة")
    ) {
      return "مشروبات";
    }
    if (activeCat && activeCat !== "الكل" && COLORS[activeCat]) return activeCat;
    return "مشروبات";
  }

  function paintTiles() {
    const grid = document.getElementById("itemsGrid");
    if (!grid) return;
    const activeChip = document.querySelector("#catsBar .chip.active, #catsBar .chip.lumera-active");
    const activeCat = norm(activeChip ? activeChip.textContent : "الكل");

    grid.querySelectorAll(".tile").forEach(tile => {
      const cat = detectCategory(tile, activeCat);
      const pal = COLORS[cat] || { bg: "#ffffff", border: "#cbd5e1" };
      tile.style.setProperty("background-color", pal.bg, "important");
      tile.style.setProperty("border-color", pal.border, "important");
    });
  }

  function setupIceCreamChip() {
    const bar = document.getElementById("catsBar");
    if (!bar) return;

    let iceBtn = Array.from(bar.querySelectorAll(".chip")).find(b => norm(b.textContent) === "آيس كريم");
    if (!iceBtn) {
      iceBtn = document.createElement("button");
      iceBtn.type = "button";
      iceBtn.className = "chip";
      iceBtn.textContent = "آيس كريم";
      iceBtn.setAttribute("data-cat", "آيس كريم");

      const readyChip = Array.from(bar.querySelectorAll(".chip")).find(b => norm(b.textContent) === "مواد جاهزة");
      if (readyChip) {
        bar.insertBefore(iceBtn, readyChip);
      } else {
        bar.appendChild(iceBtn);
      }
    } else {
      iceBtn.setAttribute("data-cat", "آيس كريم");
    }

    if (!bar.dataset.lumeraDelegated) {
      bar.dataset.lumeraDelegated = "1";
      bar.addEventListener("click", function (e) {
        const btn = e.target.closest(".chip");
        if (!btn) return;

        const chosen = norm(btn.textContent);
        bar.querySelectorAll(".chip").forEach(c => {
          c.classList.remove("active", "lumera-active");
        });
        btn.classList.add("active", "lumera-active");

        if (chosen === "آيس كريم") {
          if (typeof window.setCat === "function") {
            window.setCat("الكل");
          }
          setTimeout(() => {
            const grid = document.getElementById("itemsGrid");
            if (!grid) return;
            grid.querySelectorAll(".tile").forEach(t => {
              const txt = norm(t.textContent);
              const isIce = txt.includes("آيس كريم") || txt.includes("ايس كريم") || txt.includes("بوظة") || txt.includes("جيلاتي");
              t.style.display = isIce ? "" : "none";
            });
            paintTiles();
          }, 30);
        } else {
          if (typeof window.setCat === "function") {
            window.setCat(chosen);
          }
          setTimeout(() => {
            const grid = document.getElementById("itemsGrid");
            if (grid) {
              grid.querySelectorAll(".tile").forEach(t => {
                t.style.display = "";
              });
            }
            paintTiles();
          }, 30);
        }
      });
    }
  }

  function init() {
    injectFixStyles();
    addIceCreamOption();
    setupIceCreamChip();
    paintTiles();
  }

  const observer = new MutationObserver(() => {
    setupIceCreamChip();
    paintTiles();
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      observer.observe(document.body, { childList: true, subtree: true });
      init();
    });
  }

  init();
  setTimeout(init, 600);
})();
