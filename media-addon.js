(function () {
  const DEFAULT_ICONS = {
    "مشروبات": "☕",
    "وافل وكريب": "🧇",
    "مواد جاهزة": "📦"
  };

  function getIcon(cat) {
    return DEFAULT_ICONS[cat] || "☕";
  }

  function isImageUrl(val) {
    if (typeof val !== "string") return false;
    const s = val.trim();
    return s.startsWith("https://") || s.startsWith("http://") || s.startsWith("data:image/");
  }

  function injectStyle() {
    if (document.getElementById("zg-media-addon-style")) return;
    const st = document.createElement("style");
    st.id = "zg-media-addon-style";
    st.textContent = `
      .zg-m-img {
        width: 54px;
        height: 54px;
        object-fit: cover;
        border-radius: 10px;
        margin: 0 auto 6px;
        display: block;
        border: 1px solid #e2e8f0;
      }
      .zg-m-ico {
        font-size: 28px;
        height: 54px;
        line-height: 54px;
        margin: 0 auto 6px;
        display: block;
      }
    `;
    document.head.appendChild(st);
  }

  async function attachImagesToTiles() {
    const grid = document.getElementById("itemsGrid");
    if (!grid) return;

    const tiles = Array.from(grid.children).filter((el) => el.classList && el.classList.contains("tile"));
    if (!tiles.length) return;

    let dbRows = [];
    try {
      const storeId = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
      const baseUrl = (window.ZG_CORE && window.ZG_CORE.url) || "https://ltdyfuudhudgrxbiujea.supabase.co";
      const apiKey = (window.ZG_CORE && window.ZG_CORE.key) || "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
      const authToken = (window.ZG_CORE && window.ZG_CORE.token) || window.token || apiKey;

      const res = await fetch(
        `${baseUrl}/rest/v1/products?store_id=eq.${encodeURIComponent(storeId)}&select=name,category,image_url`,
        {
          headers: {
            apikey: apiKey,
            Authorization: `Bearer ${authToken}`
          }
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) dbRows = data;
      }
    } catch (_) {}

    const imgByName = new Map();
    const catByName = new Map();
    for (const row of dbRows) {
      if (row && row.name) {
        if (isImageUrl(row.image_url)) imgByName.set(row.name.trim(), row.image_url.trim());
        if (row.category) catByName.set(row.name.trim(), row.category.trim());
      }
    }

    tiles.forEach((tile) => {
      if (tile.querySelector("[data-zg-media='1']")) return;

      const boldEl = tile.querySelector("b") || tile.firstElementChild;
      const itemName = boldEl ? boldEl.textContent.trim() : "";
      const activeChip = document.querySelector("#catsBar .chip.active");
      const activeCat = activeChip ? activeChip.textContent.trim() : "مشروبات";
      const cat = catByName.get(itemName) || (activeCat !== "الكل" ? activeCat : "مشروبات");
      const ico = getIcon(cat);
      const url = imgByName.get(itemName);

      const wrap = document.createElement("div");
      wrap.setAttribute("data-zg-media", "1");

      if (url) {
        const img = document.createElement("img");
        img.src = url;
        img.alt = itemName;
        img.className = "zg-m-img";
        img.onerror = function () {
          const fallback = document.createElement("div");
          fallback.className = "zg-m-ico";
          fallback.setAttribute("data-zg-media", "1");
          fallback.textContent = ico;
          img.replaceWith(fallback);
        };
        tile.insertBefore(img, tile.firstChild);
      } else {
        wrap.className = "zg-m-ico";
        wrap.textContent = ico;
        tile.insertBefore(wrap, tile.firstChild);
      }
    });
  }

  function startObserver() {
    injectStyle();
    attachImagesToTiles();

    const grid = document.getElementById("itemsGrid");
    if (!grid) return;

    const obs = new MutationObserver(() => {
      attachImagesToTiles();
    });
    obs.observe(grid, { childList: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
