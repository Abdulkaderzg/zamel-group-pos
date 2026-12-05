(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const IMG_MAP_KEY = `zg_product_images_v4_${STORE_ID}`;
  const ALT_IDX_KEY = `zg_product_alt_idx_v4_${STORE_ID}`;

  let activePickerTarget = null;

  function makeSvgDataUrl(label, bg1, bg2, badge) {
    const safeLabel = String(label || "LUMERA").slice(0, 14).replace(/[<>&"]/g, "");
    const safeBadge = String(badge || "☕").replace(/[<>&"]/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="18" fill="url(#g)"/>
      <circle cx="160" cy="76" r="38" fill="rgba(255,255,255,0.22)"/>
      <text x="160" y="90" text-anchor="middle" font-size="38">${safeBadge}</text>
      <rect x="26" y="132" width="268" height="42" rx="12" fill="rgba(15,23,42,0.45)"/>
      <text x="160" y="159" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="19" font-weight="bold">${safeLabel}</text>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  const PRESET_POOLS = {
    latte: [
      makeSvgDataUrl("Latte", "#9a5b32", "#5c3317", "🥛"),
      makeSvgDataUrl("Creamy Latte", "#b47446", "#6b3e1e", "☕"),
      makeSvgDataUrl("Hot Latte", "#854b27", "#4a2711", "🤎")
    ],
    espresso: [
      makeSvgDataUrl("Espresso", "#3b2314", "#1c0f08", "⚡"),
      makeSvgDataUrl("Double Shot", "#4e2e19", "#24140a", "☕"),
      makeSvgDataUrl("Crema Shot", "#663d22", "#2d190d", "🫘")
    ],
    cappuccino: [
      makeSvgDataUrl("Cappuccino", "#a8683b", "#583218", "🫧"),
      makeSvgDataUrl("Foam Cap", "#c27d4b", "#6e3f1e", "☕"),
      makeSvgDataUrl("Classic Cap", "#8f552e", "#472712", "🤎")
    ],
    mocha: [
      makeSvgDataUrl("Mocha", "#6d3b27", "#36190e", "🍫"),
      makeSvgDataUrl("Choco Mocha", "#844830", "#421f12", "🤎"),
      makeSvgDataUrl("Dark Mocha", "#522a1b", "#26120a", "☕")
    ],
    waffle: [
      makeSvgDataUrl("Waffle", "#d97706", "#92400e", "🧇"),
      makeSvgDataUrl("Nutella Waffle", "#b45309", "#5c2606", "🍫"),
      makeSvgDataUrl("Sweet Waffle", "#ea580c", "#7c2d12", "🍯")
    ],
    snacks: [
      makeSvgDataUrl("Snack", "#ca8a04", "#713f12", "🥨"),
      makeSvgDataUrl("Crunch", "#eab308", "#854d0e", "🍪"),
      makeSvgDataUrl("Treat", "#d97706", "#78350f", "🍿")
    ],
    drinks: [
      makeSvgDataUrl("Drink", "#0284c7", "#0c4a6e", "🥤"),
      makeSvgDataUrl("Cold Drink", "#0ea5e9", "#075985", "🧊"),
      makeSvgDataUrl("Refresh", "#0369a1", "#082f49", "🍹")
    ]
  };

  function readMap() {
    try {
      const d = JSON.parse(localStorage.getItem(IMG_MAP_KEY) || "{}");
      return d && typeof d === "object" ? d : {};
    } catch (_) {
      return {};
    }
  }

  function writeMap(map) {
    try {
      localStorage.setItem(IMG_MAP_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function readAltIdxMap() {
    try {
      const d = JSON.parse(localStorage.getItem(ALT_IDX_KEY) || "{}");
      return d && typeof d === "object" ? d : {};
    } catch (_) {
      return {};
    }
  }

  function writeAltIdxMap(map) {
    try {
      localStorage.setItem(ALT_IDX_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function detectPool(name = "", category = "") {
    const n = `${name} ${category}`.toLowerCase();
    if (n.includes("لاتيه") || n.includes("latte")) return PRESET_POOLS.latte;
    if (n.includes("اسبريسو") || n.includes("إسبريسو") || n.includes("espresso") || n.includes("قهوة")) {
      return PRESET_POOLS.espresso;
    }
    if (n.includes("كابتشينو") || n.includes("cappuccino")) return PRESET_POOLS.cappuccino;
    if (n.includes("موكا") || n.includes("شوكولا") || n.includes("mocha") || n.includes("chocolate")) {
      return PRESET_POOLS.mocha;
    }
    if (n.includes("وافل") || n.includes("كريب") || n.includes("waffle") || n.includes("crepe")) {
      return PRESET_POOLS.waffle;
    }
    if (n.includes("شيبس") || n.includes("بسكوت") || n.includes("chips") || n.includes("biscuit")) {
      return PRESET_POOLS.snacks;
    }
    if (n.includes("بيبسي") || n.includes("كولا") || n.includes("عصير") || n.includes("مشروب")) {
      return PRESET_POOLS.drinks;
    }
    return [
      makeSvgDataUrl(name || "Item", "#ea580c", "#7c2d12", "✨"),
      makeSvgDataUrl(name || "Item", "#b45309", "#451a03", "☕"),
      makeSvgDataUrl(name || "Item", "#0284c7", "#1e3a8a", "🍽️")
    ];
  }

  function getAutoUrl(key, name, category, stepOffset = 0) {
    const pool = detectPool(name, category);
    const idxMap = readAltIdxMap();
    const k = String(key || name || "default");
    const nextIdx = (((Number(idxMap[k] || 0) + stepOffset) % pool.length) + pool.length) % pool.length;
    idxMap[k] = nextIdx;
    writeAltIdxMap(idxMap);
    return pool[nextIdx];
  }

  function resolveProductImage(pid, name, category) {
    const map = readMap();
    const keys = [String(pid || "").trim(), String(name || "").trim()].filter(Boolean);
    for (const k of keys) {
      if (map[k]) return map[k];
    }
    const autoUrl = getAutoUrl(pid || name, name, category, 0);
    if (autoUrl) {
      keys.forEach((k) => {
        map[k] = autoUrl;
      });
      writeMap(map);
    }
    return autoUrl;
  }

  function saveCustomImage(pid, name, src) {
    if (!src) return;
    const map = readMap();
    if (pid) map[String(pid).trim()] = src;
    if (name) map[String(name).trim()] = src;
    writeMap(map);
    renderAllImages();
  }

  function compressFile(file, maxSize = 260, quality = 0.72) {
    return new Promise((resolve) => {
      if (!file || !file.type.startsWith("image/")) return resolve("");
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", quality));
            return;
          }
          resolve(String(reader.result || ""));
        };
        img.onerror = () => resolve("");
        img.src = String(reader.result || "");
      };
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  }

  function buildSwapModal() {
    if (document.getElementById("lumeraImgSwapModal")) return;

    const modal = document.createElement("div");
    modal.id = "lumeraImgSwapModal";
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "background:rgba(15,23,42,0.72)",
      "z-index:2147483647",
      "align-items:center",
      "justify-content:center",
      "padding:14px"
    ].join(";");

    modal.innerHTML = `
      <div style="background:#fff;color:#0f172a;width:100%;max-width:380px;border-radius:14px;padding:15px;box-shadow:0 16px 32px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <b id="lumeraSwapTitle" style="font-size:14px;">تبديل صورة الصنف</b>
          <button id="lumeraSwapClose" type="button" class="sec sm">إغلاق</button>
        </div>

        <div style="text-align:center;margin-bottom:10px;">
          <img id="lumeraSwapPreview" alt="" style="width:140px;height:90px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;" />
        </div>

        <button id="lumeraSwapAutoBtn" type="button" class="main" style="margin-top:0;">🔄 تبديل إلى شكل بديل</button>

        <label for="lumeraSwapUrlInput" style="margin-top:10px;">أو ضع رابط صورة من الإنترنت:</label>
        <div style="display:flex;gap:6px;">
          <input id="lumeraSwapUrlInput" type="url" placeholder="https://..." />
          <button id="lumeraSwapUrlSave" type="button" class="sec sm">حفظ الرابط</button>
        </div>

        <label for="lumeraSwapFileInput" style="margin-top:10px;">أو اختر صورة من جهازك:</label>
        <input id="lumeraSwapFileInput" type="file" accept="image/*" style="padding:6px;" />
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("lumeraSwapClose").onclick = () => {
      modal.style.display = "none";
      activePickerTarget = null;
    };

    document.getElementById("lumeraSwapAutoBtn").onclick = () => {
      if (!activePickerTarget) return;
      const { pid, name, category } = activePickerTarget;
      const nextUrl = getAutoUrl(pid || name, name, category, 1);
      saveCustomImage(pid, name, nextUrl);
      document.getElementById("lumeraSwapPreview").src = nextUrl;
    };

    document.getElementById("lumeraSwapUrlSave").onclick = () => {
      if (!activePickerTarget) return;
      const urlVal = (document.getElementById("lumeraSwapUrlInput").value || "").trim();
      if (!urlVal) return;
      const { pid, name } = activePickerTarget;
      saveCustomImage(pid, name, urlVal);
      document.getElementById("lumeraSwapPreview").src = urlVal;
      modal.style.display = "none";
      activePickerTarget = null;
    };

    document.getElementById("lumeraSwapFileInput").addEventListener("change", async (e) => {
      if (!activePickerTarget) return;
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const compressed = await compressFile(file);
      e.target.value = "";
      if (!compressed) return;
      const { pid, name } = activePickerTarget;
      saveCustomImage(pid, name, compressed);
      modal.style.display = "none";
      activePickerTarget = null;
    });
  }

  function openSwapForItem(pid, name, category) {
    buildSwapModal();
    activePickerTarget = { pid, name, category };
    const currentSrc = resolveProductImage(pid, name, category);
    document.getElementById("lumeraSwapTitle").textContent = `تبديل صورة: ${name || "الصنف"}`;
    document.getElementById("lumeraSwapPreview").src = currentSrc || "";
    document.getElementById("lumeraSwapUrlInput").value = "";
    document.getElementById("lumeraImgSwapModal").style.display = "flex";
  }

  function findMetaByNameOrId(pid, name) {
    if (Array.isArray(window.__lumeraProducts)) {
      const found = window.__lumeraProducts.find(
        (p) =>
          (pid && String(p.id) === String(pid)) ||
          (name && String(p.name || "").trim() === String(name || "").trim())
      );
      if (found) {
        return {
          pid: found.id || pid || "",
          name: found.name || name || "",
          category: found.category || ""
        };
      }
    }
    return { pid: pid || "", name: name || "", category: "" };
  }

  function renderAllImages() {
    document.querySelectorAll("#itemsGrid .tile").forEach((tile) => {
      let pid = tile.getAttribute("data-zg-pid") || tile.getAttribute("data-pid") || "";
      if (!pid && typeof tile.getAttribute("onclick") === "string") {
        const m = tile.getAttribute("onclick").match(/addCart\(['"]([^'"]+)['"]\)/);
        if (m) pid = m[1];
      }
      const firstDiv = tile.querySelector("div:not(.lumera-tile-img-wrap)");
      const rawName = (firstDiv ? firstDiv.textContent : (tile.innerText || "").split("\n")[0] || "").trim();
      const meta = findMetaByNameOrId(pid, rawName);
      const src = resolveProductImage(meta.pid, meta.name, meta.category);

      let img = tile.querySelector(".lumera-tile-img");
      if (src) {
        if (!img) {
          img = document.createElement("img");
          img.className = "lumera-tile-img";
          img.alt = meta.name;
          img.style.cssText =
            "width:100%;height:74px;object-fit:cover;border-radius:8px;margin-bottom:6px;display:block;";
          tile.insertBefore(img, tile.firstChild);
        }
        if (img.getAttribute("src") !== src) img.src = src;
      }
    });

    document.querySelectorAll("#itemsList .row").forEach((row) => {
      const nameEl = row.querySelector("b");
      const rawName = (nameEl ? nameEl.textContent : "").trim();
      const meta = findMetaByNameOrId("", rawName);
      const src = resolveProductImage(meta.pid, meta.name, meta.category);

      let avatar = row.querySelector(".lumera-list-img");
      if (src) {
        if (!avatar) {
          avatar = document.createElement("img");
          avatar.className = "lumera-list-img";
          avatar.alt = meta.name;
          avatar.style.cssText =
            "width:42px;height:42px;object-fit:cover;border-radius:8px;flex-shrink:0;border:1px solid #cbd5e1;";
          row.insertBefore(avatar, row.firstChild);
        }
        if (avatar.getAttribute("src") !== src) avatar.src = src;
      }

      if (!row.querySelector(".lumera-swap-btn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sec sm lumera-swap-btn";
        btn.textContent = "🔄 تبديل";
        btn.style.flexShrink = "0";
        btn.onclick = (e) => {
          e.stopPropagation();
          openSwapForItem(meta.pid, meta.name, meta.category);
        };
        row.appendChild(btn);
      }
    });
  }

  function hookFetch() {
    if (typeof window.fetch !== "function" || window.__lumeraAutoImgHooked) return;
    window.__lumeraAutoImgHooked = true;
    const origFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const method = (init.method || (typeof input !== "string" && input && input.method) || "GET").toUpperCase();
      const res = await origFetch(input, init);

      if (url.includes("/rest/v1/products") && method === "POST" && res.ok) {
        try {
          const clone = res.clone();
          const created = await clone.json();
          const row = Array.isArray(created) ? created[0] : created;
          if (row) {
            resolveProductImage(row.id, row.name, row.category);
            setTimeout(renderAllImages, 120);
          }
        } catch (_) {}
      }

      if (url.includes("/rest/v1/products") && method === "GET" && res.ok) {
        setTimeout(renderAllImages, 120);
      }

      return res;
    };
  }

  function start() {
    buildSwapModal();
    hookFetch();
    renderAllImages();

    const obs = new MutationObserver(() => renderAllImages());
    obs.observe(document.body, { childList: true, subtree: true });

    setTimeout(renderAllImages, 500);
    setTimeout(renderAllImages, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
