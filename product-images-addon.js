(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const IMG_MAP_KEY = `zg_product_images_v5_${STORE_ID}`;
  const ALT_IDX_KEY = `zg_product_alt_idx_v5_${STORE_ID}`;

  let activePickerTarget = null;

  const PHOTO_POOLS = {
    latte: [
      "https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1551030173-122aabc4489c?auto=format&fit=crop&w=450&q=80"
    ],
    espresso: [
      "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=450&q=80"
    ],
    cappuccino: [
      "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=450&q=80"
    ],
    mocha: [
      "https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=450&q=80"
    ],
    waffle: [
      "https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=450&q=80"
    ],
    snacks: [
      "https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1581600140682-d4e68c8cde32?auto=format&fit=crop&w=450&q=80"
    ],
    drinks: [
      "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1527153818091-1a9638521e2a?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?auto=format&fit=crop&w=450&q=80",
      "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=450&q=80"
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
    if (n.includes("كلاسيك") || n.includes("classic")) return PHOTO_POOLS.latte.slice(1).concat(PHOTO_POOLS.latte[0]);
    if (n.includes("لاتيه") || n.includes("latte")) return PHOTO_POOLS.latte;
    if (n.includes("إسبريسو") || n.includes("اسبريسو") || n.includes("espresso") || n.includes("قهوة")) {
      return PHOTO_POOLS.espresso;
    }
    if (n.includes("كابتشينو") || n.includes("cappuccino")) return PHOTO_POOLS.cappuccino;
    if (n.includes("موكا") || n.includes("هوت شوكولا") || n.includes("شوكولا") || n.includes("mocha") || n.includes("chocolate")) {
      return PHOTO_POOLS.mocha;
    }
    if (n.includes("وافل") || n.includes("كريب") || n.includes("بانكيك") || n.includes("waffle") || n.includes("crepe")) {
      return PHOTO_POOLS.waffle;
    }
    if (n.includes("شيبس") || n.includes("بسكوت") || n.includes("كيك") || n.includes("chips") || n.includes("biscuit")) {
      return PHOTO_POOLS.snacks;
    }
    if (n.includes("بيبسي") || n.includes("كولا") || n.includes("عصير") || n.includes("مشروب")) {
      return PHOTO_POOLS.drinks;
    }
    return [
      ...PHOTO_POOLS.latte.slice(0, 1),
      ...PHOTO_POOLS.waffle.slice(0, 1),
      ...PHOTO_POOLS.mocha.slice(0, 1),
      ...PHOTO_POOLS.drinks.slice(0, 1)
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

  function compressFile(file, maxSize = 320, quality = 0.75) {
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
          <img id="lumeraSwapPreview" alt="" style="width:150px;height:105px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;" />
        </div>

        <button id="lumeraSwapAutoBtn" type="button" class="main" style="margin-top:0;">🌐 تبديل بصورة أخرى من النت</button>

        <label for="lumeraSwapUrlInput" style="margin-top:10px;">أو ضع رابط صورة مباشرة:</label>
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
          img.loading = "lazy";
          img.style.cssText =
            "width:100%;aspect-ratio:4/3;max-height:92px;object-fit:cover;border-radius:10px;margin-bottom:7px;display:block;background:#f1f5f9;";
          img.onerror = () => {
            const alt = getAutoUrl(meta.pid || meta.name, meta.name, meta.category, 1);
            if (alt && img.src !== alt) {
              saveCustomImage(meta.pid, meta.name, alt);
              img.src = alt;
            }
          };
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
          avatar.loading = "lazy";
          avatar.style.cssText =
            "width:44px;height:44px;object-fit:cover;border-radius:10px;flex-shrink:0;border:1px solid #cbd5e1;background:#f1f5f9;";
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
