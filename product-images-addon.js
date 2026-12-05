(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const IMG_MAP_KEY = `zg_product_images_${STORE_ID}`;
  const PENDING_IMG_KEY = `zg_pending_product_img_${STORE_ID}`;

  function readImageMap() {
    try {
      const raw = localStorage.getItem(IMG_MAP_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeImageMap(map) {
    try {
      localStorage.setItem(IMG_MAP_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function setProductImage(productId, dataUrl) {
    if (!productId || !dataUrl) return;
    const map = readImageMap();
    map[String(productId)] = dataUrl;
    writeImageMap(map);
  }

  function savePendingImage(dataUrl) {
    try {
      if (dataUrl) localStorage.setItem(PENDING_IMG_KEY, dataUrl);
      else localStorage.removeItem(PENDING_IMG_KEY);
    } catch (_) {}
  }

  function readPendingImage() {
    try {
      return localStorage.getItem(PENDING_IMG_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function compressImageFile(file, maxSize = 260, quality = 0.72) {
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

  function injectImageFieldInForm() {
    const secItems = document.getElementById("sec-items");
    const saveBtn = Array.from(secItems?.querySelectorAll("button") || []).find(
      (b) => (b.textContent || "").trim() === "حفظ الصنف"
    );
    if (!secItems || !saveBtn || document.getElementById("lumeraImgUploaderBox")) return;

    const box = document.createElement("div");
    box.id = "lumeraImgUploaderBox";
    box.style.cssText =
      "margin-top:10px; padding:10px; border:1px dashed #cbd5e1; border-radius:10px; background:#f8fafc;";
    box.innerHTML = `
      <label for="pImgFile" style="margin-top:0;">صورة الصنف (اختياري)</label>
      <input id="pImgFile" type="file" accept="image/*" style="padding:7px; background:#fff;" />
      <div id="pImgPreviewWrap" style="display:none; margin-top:8px; align-items:center; gap:10px;">
        <img id="pImgPreview" alt="معاينة الصورة"
          style="width:52px; height:52px; object-fit:cover; border-radius:8px; border:1px solid #cbd5e1;" />
        <button id="pImgClearBtn" type="button" class="sec sm">إزالة الصورة</button>
      </div>
    `;

    saveBtn.parentNode.insertBefore(box, saveBtn);

    const fileInput = document.getElementById("pImgFile");
    const previewWrap = document.getElementById("pImgPreviewWrap");
    const previewImg = document.getElementById("pImgPreview");
    const clearBtn = document.getElementById("pImgClearBtn");

    function updatePreview(src) {
      if (src) {
        previewImg.src = src;
        previewWrap.style.display = "flex";
      } else {
        previewImg.removeAttribute("src");
        previewWrap.style.display = "none";
      }
    }

    const existingPending = readPendingImage();
    if (existingPending) updatePreview(existingPending);

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const compressed = await compressImageFile(file);
      if (compressed) {
        savePendingImage(compressed);
        updatePreview(compressed);
      }
    });

    clearBtn.addEventListener("click", () => {
      fileInput.value = "";
      savePendingImage("");
      updatePreview("");
    });
  }

  function applyImagesToRenderedItems() {
    const map = readImageMap();

    // بطاقات الكاشير
    document.querySelectorAll("#itemsGrid .tile").forEach((tile) => {
      let pid = tile.getAttribute("data-zg-pid") || tile.getAttribute("data-pid") || "";
      if (!pid && typeof tile.getAttribute("onclick") === "string") {
        const m = tile.getAttribute("onclick").match(/addCart\(['"]([^'"]+)['"]\)/);
        if (m) pid = m[1];
      }

      // مطابقة بالاسم كاحتياط إذا لم يكن id متوفراً على العنصر
      let imgSrc = pid ? map[pid] : "";
      if (!imgSrc && Array.isArray(window.__lumeraProducts)) {
        const firstLine = (tile.innerText || "").split("\n")[0].trim();
        const found = window.__lumeraProducts.find((p) => (p.name || "").trim() === firstLine);
        if (found && map[found.id]) imgSrc = map[found.id];
      }

      let thumb = tile.querySelector(".lumera-tile-img");
      if (imgSrc) {
        if (!thumb) {
          thumb = document.createElement("img");
          thumb.className = "lumera-tile-img";
          thumb.alt = "";
          thumb.style.cssText =
            "width:100%; height:76px; object-fit:cover; border-radius:8px; margin-bottom:6px; display:block;";
          tile.insertBefore(thumb, tile.firstChild);
        }
        if (thumb.getAttribute("src") !== imgSrc) thumb.src = imgSrc;
      } else if (thumb) {
        thumb.remove();
      }
    });

    // قائمة الجرد
    document.querySelectorAll("#itemsList .row").forEach((row) => {
      const firstText = (row.querySelector("b")?.textContent || "").trim();
      let imgSrc = "";
      if (firstText && Array.isArray(window.__lumeraProducts)) {
        const found = window.__lumeraProducts.find((p) => (p.name || "").trim() === firstText);
        if (found && map[found.id]) imgSrc = map[found.id];
      }
      if (!imgSrc) {
        const matchEntry = Object.entries(map).find(([id]) => row.innerHTML.includes(id));
        if (matchEntry) imgSrc = matchEntry[1];
      }

      let avatar = row.querySelector(".lumera-list-img");
      if (imgSrc) {
        if (!avatar) {
          avatar = document.createElement("img");
          avatar.className = "lumera-list-img";
          avatar.alt = "";
          avatar.style.cssText =
            "width:42px; height:42px; object-fit:cover; border-radius:8px; flex-shrink:0; border:1px solid #cbd5e1;";
          row.insertBefore(avatar, row.firstChild);
        }
        if (avatar.getAttribute("src") !== imgSrc) avatar.src = imgSrc;
      } else if (avatar) {
        avatar.remove();
      }
    });
  }

  function hookProductCreationFetch() {
    if (typeof window.fetch !== "function" || window.__lumeraImgFetchHooked) return;
    window.__lumeraImgFetchHooked = true;
    const origFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const method = (init.method || (typeof input !== "string" && input && input.method) || "GET").toUpperCase();
      const res = await origFetch(input, init);

      if (url.includes("/rest/v1/products") && method === "POST" && res.ok) {
        const pending = readPendingImage();
        if (pending) {
          try {
            const clone = res.clone();
            const created = await clone.json();
            const row = Array.isArray(created) ? created[0] : created;
            if (row && row.id) {
              setProductImage(row.id, pending);
              savePendingImage("");
              const fileInput = document.getElementById("pImgFile");
              const previewWrap = document.getElementById("pImgPreviewWrap");
              const previewImg = document.getElementById("pImgPreview");
              if (fileInput) fileInput.value = "";
              if (previewImg) previewImg.removeAttribute("src");
              if (previewWrap) previewWrap.style.display = "none";
              setTimeout(applyImagesToRenderedItems, 120);
            }
          } catch (_) {}
        }
      }

      if (url.includes("/rest/v1/products") && method === "GET" && res.ok) {
        setTimeout(applyImagesToRenderedItems, 120);
      }

      return res;
    };
  }

  function observeDOM() {
    if (window.__lumeraImgObserver) return;
    window.__lumeraImgObserver = new MutationObserver(() => {
      injectImageFieldInForm();
      applyImagesToRenderedItems();
    });
    window.__lumeraImgObserver.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    injectImageFieldInForm();
    hookProductCreationFetch();
    observeDOM();
    applyImagesToRenderedItems();
    setTimeout(applyImagesToRenderedItems, 400);
    setTimeout(applyImagesToRenderedItems, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
