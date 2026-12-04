(function () {
  const DEFAULT_ICONS = {
    "مشروبات": "☕",
    "وافل وكريب": "🧇",
    "مواد جاهزة": "📦"
  };

  function isValidImageUrl(val) {
    if (typeof val !== "string") return false;
    const s = val.trim();
    return (
      s.startsWith("https://") ||
      s.startsWith("http://") ||
      s.startsWith("data:image/") ||
      s.startsWith("./") ||
      s.startsWith("/")
    );
  }

  function injectStyles() {
    if (document.getElementById("zg-media-style-v2")) return;
    const style = document.createElement("style");
    style.id = "zg-media-style-v2";
    style.textContent = `
      .zg-card-media-img {
        width: 64px;
        height: 64px;
        object-fit: cover;
        border-radius: 12px;
        margin: 0 auto 6px;
        display: block;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
      }
      .zg-card-media-ico {
        font-size: 30px;
        height: 64px;
        line-height: 64px;
        margin: 0 auto 6px;
        display: block;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  }

  function getSelectedCategory() {
    const activeChip = document.querySelector("#catsBar .chip.active, #catsBar button.active");
    const txt = activeChip ? activeChip.textContent.trim() : "";
    return txt && txt !== "الكل" ? txt : "مشروبات";
  }

  function extractTileTitle(tile) {
    const bold = tile.querySelector("b, strong, .title, .name");
    if (bold && bold.textContent.trim()) {
      return bold.textContent.trim();
    }
    const lines = (tile.innerText || tile.textContent || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    return lines[0] || "";
  }

  function ensureBasicMedia() {
    injectStyles();
    const grid = document.getElementById("itemsGrid");
    if (!grid) return;

    const cat = getSelectedCategory();
    const defaultIco = DEFAULT_ICONS[cat] || "☕";

    grid.querySelectorAll(".tile").forEach((tile) => {
      if (!tile.querySelector(".zg-media-node")) {
        const div = document.createElement("div");
        div.className = "zg-media-node zg-card-media-ico";
        div.textContent = defaultIco;
        tile.insertBefore(div, tile.firstChild);
      }
    });
  }

  async function syncProductMedia() {
    ensureBasicMedia();
    const grid = document.getElementById("itemsGrid");
    if (!grid) return;

    const storeId = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
    const baseUrl = (window.ZG_CORE && window.ZG_CORE.url) || "https://ltdyfuudhudgrxbiujea.supabase.co";
    const apiKey = (window.ZG_CORE && window.ZG_CORE.key) || "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
    const token = (window.ZG_CORE && window.ZG_CORE.token) || window.token || apiKey;

    try {
      const url = `${baseUrl}/rest/v1/products?store_id=eq.${encodeURIComponent(storeId)}&select=*`;
      const res = await fetch(url, {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${token}`
        }
      });
      if (!res.ok) return;
      const rows = await res.json();
      if (!Array.isArray(rows)) return;

      const productMap = new Map();
      rows.forEach((row) => {
        if (row && row.name) {
          productMap.set(String(row.name).trim().toLowerCase(), row);
        }
      });

      grid.querySelectorAll(".tile").forEach((tile) => {
        const currentNode = tile.querySelector(".zg-media-node");
        if (!currentNode) return;

        const title = extractTileTitle(tile);
        const match = productMap.get(title.toLowerCase());
        const cat = (match && match.category) || getSelectedCategory();
        const fallbackIcon = DEFAULT_ICONS[cat] || "☕";
        const imgUrl = match && (match.image_url || match.image || match.img_url || match.photo_url);

        if (isValidImageUrl(imgUrl)) {
          if (currentNode.tagName === "IMG" && currentNode.getAttribute("src") === imgUrl.trim()) {
            return;
          }
          const img = document.createElement("img");
          img.src = imgUrl.trim();
          img.alt = title;
          img.className = "zg-media-node zg-card-media-img";
          img.onerror = () => {
            const icoEl = document.createElement("div");
            icoEl.className = "zg-media-node zg-card-media-ico";
            icoEl.textContent = fallbackIcon;
            if (img.parentNode) img.replaceWith(icoEl);
          };
          currentNode.replaceWith(img);
        } else {
          if (currentNode.tagName !== "DIV" || currentNode.textContent !== fallbackIcon) {
            const icoEl = document.createElement("div");
            icoEl.className = "zg-media-node zg-card-media-ico";
            icoEl.textContent = fallbackIcon;
            currentNode.replaceWith(icoEl);
          }
        }
      });
    } catch (_) {}
  }

  function start() {
    ensureBasicMedia();
    syncProductMedia();

    const grid = document.getElementById("itemsGrid");
    if (grid) {
      new MutationObserver(() => {
        syncProductMedia();
      }).observe(grid, { childList: true, subtree: true });
    }

    setInterval(syncProductMedia, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
