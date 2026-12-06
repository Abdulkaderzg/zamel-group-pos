(function () {
  const CATS = ["الكل", "مشروبات", "وافل وكريب", "آيس كريم", "مواد جاهزة"];
  const COLORS = {
    "مشروبات": { bg: "#e0f2fe", border: "#0284c7" },
    "وافل وكريب": { bg: "#fef3c7", border: "#d97706" },
    "آيس كريم": { bg: "#fce7f3", border: "#db2777" },
    "مواد جاهزة": { bg: "#dcfce7", border: "#16a34a" }
  };

  function norm(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  }

  function addIceCreamSelect() {
    const sel = document.getElementById("pCat");
    if (sel && !Array.from(sel.options).some(o => norm(o.value) === "آيس كريم")) {
      const opt = document.createElement("option");
      opt.value = "آيس كريم";
      opt.textContent = "آيس كريم";
      sel.appendChild(opt);
    }
  }

  function renderCats() {
    const bar = document.getElementById("catsBar");
    if (!bar) return;
    const activeChip = bar.querySelector(".chip.active");
    const current = norm(activeChip ? activeChip.textContent : "الكل");

    bar.innerHTML = CATS.map(c =>
      `<button type="button" class="chip ${norm(c) === current ? "active" : ""}" data-cat="${c}">${c}</button>`
    ).join("");

    bar.querySelectorAll(".chip").forEach(btn => {
      btn.onclick = function () {
        const chosen = norm(btn.getAttribute("data-cat") || "الكل");
        bar.querySelectorAll(".chip").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (typeof window.setCat === "function") {
          window.setCat(chosen);
        }
        applyColors();
      };
    });
  }

  function detectCategory(tile, activeCat) {
    if (activeCat && activeCat !== "الكل" && COLORS[activeCat]) {
      return activeCat;
    }
    const txt = norm(tile.textContent);
    if (txt.includes("وافل") || txt.includes("كريب")) return "وافل وكريب";
    if (txt.includes("آيس كريم") || txt.includes("ايس كريم") || txt.includes("بوظة") || txt.includes("جيلاتي")) return "آيس كريم";
    if (txt.includes("بسكوت") || txt.includes("شيبس") || txt.includes("بيبسي") || txt.includes("كولا") || txt.includes("مياه")) return "مواد جاهزة";
    return "مشروبات";
  }

  function applyColors() {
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
  }

  function syncAll() {
    addIceCreamSelect();
    renderCats();
    applyColors();
  }

  const grid = document.getElementById("itemsGrid");
  if (grid) {
    new MutationObserver(() => {
      renderCats();
      applyColors();
    }).observe(grid, { childList: true, subtree: true });
  }

  setInterval(syncAll, 700);
  syncAll();
})();
