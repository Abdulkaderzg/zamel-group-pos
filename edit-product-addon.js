(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const SUPABASE_URL = "https://ltdyfuudhudgrxbiujea.supabase.co";
  const MAIN_CATEGORIES = ["مشروبات", "وافل وكريب", "مواد جاهزة"];

  let capturedHeaders = {};
  let currentEditingProduct = null;
  let currentRowSwapBtn = null;
  let injectTimer = null;
  let listObserver = null;
  let isApplying = false;

  function harvestHeadersFromInit(init) {
    if (!init || !init.headers) return;
    const h = init.headers;
    if (typeof h.forEach === "function") {
      h.forEach((v, k) => {
        if (k && v) capturedHeaders[k.toLowerCase()] = String(v);
      });
    } else if (Array.isArray(h)) {
      h.forEach(([k, v]) => {
        if (k && v) capturedHeaders[String(k).toLowerCase()] = String(v);
      });
    } else if (typeof h === "object") {
      Object.keys(h).forEach((k) => {
        if (h[k]) capturedHeaders[k.toLowerCase()] = String(h[k]);
      });
    }
  }

  function hookFetchForAuth() {
    if (typeof window.fetch !== "function" || window.__lumeraEditAuthHooked) return;
    window.__lumeraEditAuthHooked = true;
    const origFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (url.includes("supabase.co")) {
        harvestHeadersFromInit(init);
        if (input && input.headers) harvestHeadersFromInit({ headers: input.headers });
      }
      return origFetch(input, init);
    };
  }

  function getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json",
      Prefer: "return=representation"
    };
    if (capturedHeaders["apikey"]) headers["apikey"] = capturedHeaders["apikey"];
    if (capturedHeaders["authorization"]) headers["authorization"] = capturedHeaders["authorization"];

    if (!headers["apikey"] || !headers["authorization"]) {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const val = localStorage.getItem(key) || "";
        if (val.includes("access_token")) {
          try {
            const parsed = JSON.parse(val);
            const token =
              parsed?.access_token ||
              parsed?.currentSession?.access_token ||
              parsed?.session?.access_token ||
              "";
            if (token && !headers["authorization"]) {
              headers["authorization"] = `Bearer ${token}`;
            }
          } catch (_) {}
        }
      }
    }
    return headers;
  }

  function inferCategory(rawName, currentCat) {
    const cat = String(currentCat || "").trim();
    if (MAIN_CATEGORIES.includes(cat)) return cat;

    const text = `${String(rawName || "")} ${cat}`.toLowerCase();
    if (["وافل", "كريب", "waffle", "crepe", "بانكيك", "pancake"].some((k) => text.includes(k))) {
      return "وافل وكريب";
    }
    if (
      [
        "مشروبات",
        "مشروب",
        "عصير",
        "موهيتو",
        "ميلك شيك",
        "فرابتشينو",
        "لاتيه",
        "كابتشينو",
        "إسبريسو",
        "اسبريسو",
        "موكا",
        "قهوة",
        "شاي",
        "هوت شوكولا",
        "سلاش",
        "آيس",
        "ايس"
      ].some((k) => text.includes(k))
    ) {
      return "مشروبات";
    }
    return "مواد جاهزة";
  }

  function findProductRecord(rowEl) {
    const nameEl = rowEl.querySelector("b, strong");
    const rowName = (nameEl ? nameEl.textContent : "").split("•")[0].trim();
    const list = Array.isArray(window.__lumeraProducts) ? window.__lumeraProducts : [];

    let matched = list.find((p) => String(p.name || "").trim() === rowName);
    if (!matched && rowName) {
      matched = list.find((p) => rowName.startsWith(String(p.name || "").trim()));
    }

    const rowId =
      rowEl.getAttribute("data-zg-pid") ||
      rowEl.getAttribute("data-id") ||
      rowEl.getAttribute("data-item-id") ||
      (matched && (matched.id || matched.product_id)) ||
      "";

    if (matched) {
      return {
        ...matched,
        id: rowId || matched.id || "",
        category: inferCategory(matched.name || rowName, matched.category || "")
      };
    }

    const parts = (rowEl.innerText || "").split("•").map((s) => s.trim());
    const priceMatch = (rowEl.innerText || "").match(/([0-9]+(?:\.[0-9]+)?)/);
    const name = rowName || parts[0] || "";
    return {
      id: rowId,
      name,
      category: inferCategory(name, parts[1] || ""),
      price: priceMatch ? Number(priceMatch[1]) : 0,
      cost: "",
      barcode: ""
    };
  }

  function buildEditModal() {
    if (document.getElementById("lumeraEditProductModal")) return;

    const modal = document.createElement("div");
    modal.id = "lumeraEditProductModal";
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
      <div style="background:#fff;color:#0f172a;width:100%;max-width:390px;border-radius:14px;padding:16px;box-shadow:0 18px 36px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <b style="font-size:15px;">تعديل بيانات الصنف</b>
          <button id="lumeraEditCloseBtn" type="button" class="sec sm">إغلاق</button>
        </div>

        <label for="lumeraEditName">اسم الصنف</label>
        <input id="lumeraEditName" type="text" />

        <label for="lumeraEditPrice" style="margin-top:10px;">سعر البيع</label>
        <input id="lumeraEditPrice" type="number" step="0.01" />

        <label for="lumeraEditCategory" style="margin-top:10px;">القسم / الفئة</label>
        <input id="lumeraEditCategory" type="text" />

        <label for="lumeraEditCost" style="margin-top:10px;">كلفة الصنف (اختياري)</label>
        <input id="lumeraEditCost" type="number" step="0.01" />

        <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:12px;color:#475569;">صورة الصنف</span>
          <button id="lumeraEditSwapImgBtn" type="button" class="sec sm">🖼️ تبديل الصورة</button>
        </div>

        <div id="lumeraEditStatus" style="margin-top:8px;font-size:12px;min-height:18px;color:#475569;"></div>

        <button id="lumeraEditSaveBtn" type="button" class="main" style="margin-top:10px;">حفظ التعديلات</button>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("lumeraEditCloseBtn").onclick = () => {
      modal.style.display = "none";
      currentEditingProduct = null;
      currentRowSwapBtn = null;
    };

    document.getElementById("lumeraEditSwapImgBtn").onclick = () => {
      modal.style.display = "none";
      const swapModal = document.getElementById("lumeraImgSwapModal");
      if (swapModal) {
        swapModal.style.display = "flex";
      } else if (currentRowSwapBtn) {
        currentRowSwapBtn.style.setProperty("display", "inline-flex", "important");
        currentRowSwapBtn.click();
        setTimeout(() => {
          if (currentRowSwapBtn) {
            currentRowSwapBtn.style.setProperty("display", "none", "important");
          }
        }, 120);
      }
    };

    document.getElementById("lumeraEditSaveBtn").onclick = async () => {
      if (!currentEditingProduct) return;
      const statusEl = document.getElementById("lumeraEditStatus");
      const saveBtn = document.getElementById("lumeraEditSaveBtn");

      const newName = (document.getElementById("lumeraEditName").value || "").trim();
      const newPrice = Number(document.getElementById("lumeraEditPrice").value);
      const newCategory = inferCategory(
        newName,
        document.getElementById("lumeraEditCategory").value || ""
      );
      const rawCost = document.getElementById("lumeraEditCost").value;
      const newCost = rawCost === "" ? undefined : Number(rawCost);
      const bcEl = document.getElementById("lumeraEditBarcode");
      const newBarcode = (bcEl ? bcEl.value : currentEditingProduct.barcode || "").trim();

      document.getElementById("lumeraEditCategory").value = newCategory;

      if (!newName || Number.isNaN(newPrice)) {
        statusEl.style.color = "#b91c1c";
        statusEl.textContent = "يرجى إدخال اسم صحيح وسعر صالح.";
        return;
      }

      const payload = {
        name: newName,
        price: newPrice,
        category: newCategory
      };
      if (newBarcode) payload.barcode = newBarcode;
      if (newCost !== undefined && !Number.isNaN(newCost)) payload.cost = newCost;

      saveBtn.disabled = true;
      statusEl.style.color = "#475569";
      statusEl.textContent = "جاري حفظ التعديل...";

      try {
        const pid = currentEditingProduct.id;
        if (!pid) {
          throw new Error("معرف الصنف غير متوفر في الذاكرة الحالية.");
        }

        const endpoint = `${SUPABASE_URL}/rest/v1/products?id=eq.${encodeURIComponent(pid)}&store_id=eq.${encodeURIComponent(STORE_ID)}`;
        const res = await fetch(endpoint, {
          method: "PATCH",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(errText || `فشل التحديث (${res.status})`);
        }

        if (Array.isArray(window.__lumeraProducts)) {
          window.__lumeraProducts = window.__lumeraProducts.map((item) =>
            String(item.id) === String(pid) ? { ...item, ...payload } : item
          );
        }

        if (typeof window.loadProducts === "function") {
          await window.loadProducts();
        } else if (typeof window.renderAll === "function") {
          window.renderAll();
        }

        statusEl.style.color = "#15803d";
        statusEl.textContent = "تم حفظ التعديل بنجاح.";
        setTimeout(() => {
          modal.style.display = "none";
          currentEditingProduct = null;
          currentRowSwapBtn = null;
          statusEl.textContent = "";
          scheduleInject();
        }, 450);
      } catch (err) {
        statusEl.style.color = "#b91c1c";
        statusEl.textContent = `تعذر الحفظ: ${err.message || "خطأ غير معروف"}`;
      } finally {
        saveBtn.disabled = false;
      }
    };
  }

  function openEditModal(product, swapBtn) {
    buildEditModal();
    currentEditingProduct = product;
    currentRowSwapBtn = swapBtn || null;
    document.getElementById("lumeraEditName").value = product.name || "";
    document.getElementById("lumeraEditPrice").value = product.price ?? "";
    document.getElementById("lumeraEditCategory").value = inferCategory(
      product.name || "",
      product.category || ""
    );
    document.getElementById("lumeraEditCost").value = product.cost ?? "";
    const bcEl = document.getElementById("lumeraEditBarcode");
    if (bcEl && product.barcode) bcEl.value = product.barcode;
    document.getElementById("lumeraEditStatus").textContent = "";
    const swapModal = document.getElementById("lumeraImgSwapModal");
    if (swapModal) swapModal.style.display = "none";
    document.getElementById("lumeraEditProductModal").style.display = "flex";
  }

  function injectEditButtons() {
    if (isApplying) return;
    const container = document.getElementById("itemsList");
    if (!container) return;

    isApplying = true;
    try {
      const rows = container.querySelectorAll(".row");
      rows.forEach((row) => {
        if (!(row instanceof HTMLElement)) return;
        if (!(row.textContent || "").trim()) return;

        const swapBtn = row.querySelector(".lumera-swap-btn");
        if (swapBtn && swapBtn.style.display !== "none") {
          swapBtn.style.setProperty("display", "none", "important");
        }

        if (row.querySelector(".lumera-edit-item-btn")) return;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sec sm lumera-edit-item-btn";
        btn.textContent = "✏️ تعديل";
        btn.style.flexShrink = "0";
        btn.onclick = (e) => {
          e.stopPropagation();
          const record = findProductRecord(row);
          openEditModal(record, swapBtn);
        };

        if (swapBtn && swapBtn.parentNode === row) {
          row.insertBefore(btn, swapBtn);
        } else {
          row.appendChild(btn);
        }
      });
    } finally {
      isApplying = false;
    }
  }

  function scheduleInject() {
    clearTimeout(injectTimer);
    injectTimer = setTimeout(injectEditButtons, 200);
  }

  function observeItemsList() {
    const container = document.getElementById("itemsList");
    if (!container || listObserver) return;
    listObserver = new MutationObserver(() => {
      if (!isApplying) scheduleInject();
    });
    listObserver.observe(container, { childList: true, subtree: true });
    injectEditButtons();
  }

  function start() {
    hookFetchForAuth();
    buildEditModal();
    observeItemsList();

    const rootObs = new MutationObserver(() => {
      if (document.getElementById("itemsList") && !listObserver) {
        observeItemsList();
      }
    });
    rootObs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
