(function () {
  const ICONS = {
    "مشروبات": "☕",
    "وافل وكريب": "🧇",
    "مواد جاهزة": "📦"
  };

  function isImg(u) {
    if (typeof u !== "string") return false;
    const s = u.trim();
    return s.startsWith("https://") || s.startsWith("http://") || s.startsWith("data:image/");
  }

  function addStyle() {
    if (document.getElementById("zg-img-style")) return;
    const s = document.createElement("style");
    s.id = "zg-img-style";
    s.textContent = `
      .zg-thumb-img { width: 56px; height: 56px; object-fit: cover; border-radius: 10px; margin: 0 auto 6px; display: block; border: 1px solid #e2e8f0; }
      .zg-thumb-ico { font-size: 28px; height: 56px; line-height: 56px; margin: 0 auto 6px; display: block; }
    `;
    document.head.appendChild(s);
  }

  function getActiveCategory() {
    const active = document.querySelector("#catsBar .chip.active");
    const txt = active ? active.textContent.trim() : "";
    return txt && txt !== "الكل" ? txt : "مشروبات";
  }

  function ensurePlaceholders() {
    addStyle();
    const grid = document.getElementById("itemsGrid");
    if (!grid) return;
    const cat = getActiveCategory();
    const ico = ICONS[cat] || "☕";

    grid.querySelectorAll(".tile").forEach((tile) => {
      if (!tile.querySelector(".zg-media-slot")) {
        const slot = document.createElement("div");
        slot.className = "zg-media-slot zg-thumb-ico";
        slot.textContent = ico;
        tile.insertBefore(slot, tile.firstChild);
      }
    });
  }

  async function applyRealImages() {
    ensurePlaceholders();
    const grid = document.getElementById("itemsGrid");
    if (!grid) return;

    const storeId = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
    const baseUrl = (window.ZG_CORE && window.ZG_CORE.url) || "https://ltdyfuudhudgrxbiujea.supabase.co";
    const apiKey = (window.ZG_CORE && window.ZG_CORE.key) || "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
    const authToken = (window.ZG_CORE && window.ZG_CORE.token) || window.token || apiKey;

    try {
      const res = await fetch(
        `${baseUrl}/rest/v1/products?store_id=eq.${encodeURIComponent(storeId)}&select=name,category,image_url`,
        { headers: { apikey: apiKey, Authorization: `Bearer ${authToken}` } }
      );
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows)) return;

      const byName = new Map();
      rows.forEach((r) => {
        if (r && r.name) byName.set(r.name.trim(), r);
      });

      grid.querySelectorAll(".tile").forEach((tile) => {
        const slot = tile.querySelector(".zg-media-slot");
        if (!slot) return;
        const firstTextLine = (tile.textContent || "").trim().split("\n")[0].trim();
        const row = byName.get(firstTextLine);
        const cat = (row && row.category) || getActiveCategory();
        const ico = ICONS[cat] || "☕";

        if (row && isImg(row.image_url)) {
          const img = document.createElement("img");
          img.src = row.image_url.trim();
          img.alt = firstTextLine;
          img.className = "zg-media-slot zg-thumb-img";
          img.onerror = () => {
            const fallback = document.createElement("div");
            fallback.className = "zg-media-slot zg-thumb-ico";
            fallback.textContent = ico;
            img.replaceWith(fallback);
          };
          slot.replaceWith(img);
        } else {
          slot.className = "zg-media-slot zg-thumb-ico";
          slot.textContent = ico;
        }
      });
    } catch (_) {}
  }

  function boot() {
    ensurePlaceholders();
    applyRealImages();

    const grid = document.getElementById("itemsGrid");
    if (grid) {
      new MutationObserver(() => {
        applyRealImages();
      }).observe(grid, { childList: true, subtree: true });
    }

    setInterval(applyRealImages, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
