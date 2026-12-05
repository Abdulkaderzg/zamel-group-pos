(function () {
  const STORE_ID = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const BARCODE_MAP_KEY = `zg_item_barcodes_${STORE_ID}`;

  let activeStream = null;
  let scanInterval = null;
  let scanCallback = null;

  function flashGreenCheck() {
    let badge = document.getElementById("zgQuickCheckFlash");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "zgQuickCheckFlash";
      badge.textContent = "✓";
      badge.style.cssText = `
        position:fixed;
        top:50%;
        left:50%;
        transform:translate(-50%, -50%) scale(0.92);
        width:64px;
        height:64px;
        border-radius:50%;
        background:#16a34a;
        color:#ffffff;
        font-size:36px;
        font-weight:900;
        display:flex;
        align-items:center;
        justify-content:center;
        z-index:100000;
        pointer-events:none;
        box-shadow:0 10px 25px rgba(22,163,74,0.4);
        opacity:0;
        transition:opacity 0.12s ease, transform 0.12s ease;
      `;
      document.body.appendChild(badge);
    }

    badge.style.opacity = "1";
    badge.style.transform = "translate(-50%, -50%) scale(1)";

    clearTimeout(badge._hideTimer);
    badge._hideTimer = setTimeout(() => {
      badge.style.opacity = "0";
      badge.style.transform = "translate(-50%, -50%) scale(0.9)";
    }, 500);
  }

  function getBarcodeMap() {
    try {
      return JSON.parse(localStorage.getItem(BARCODE_MAP_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveBarcodeMap(map) {
    localStorage.setItem(BARCODE_MAP_KEY, JSON.stringify(map));
  }

  function generateBarcodeForName(name) {
    const clean = String(name || "ITEM").replace(/\s+/g, "");
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash * 31 + clean.charCodeAt(i)) % 100000000;
    }
    const suffix = String(Math.abs(hash)).padStart(8, "0");
    return `200${suffix}`;
  }

  function ensureBarcodeForItem(itemName, existingCode) {
    const map = getBarcodeMap();
    const key = String(itemName || "").trim();
    if (!key) return "";
    if (existingCode && String(existingCode).trim()) {
      map[key] = String(existingCode).trim();
      saveBarcodeMap(map);
      return map[key];
    }
    if (!map[key]) {
      map[key] = generateBarcodeForName(key);
      saveBarcodeMap(map);
    }
    return map[key];
  }

  function ensureScannerModal() {
    if (document.getElementById("zgBarcodeModal")) return;
    const modal = document.createElement("div");
    modal.id = "zgBarcodeModal";
    modal.style.cssText =
      "display:none; position:fixed; inset:0; background:rgba(0,0,0,0.78); z-index:9999; align-items:center; justify-content:center; padding:14px;";
    modal.innerHTML = `
      <div style="background:#ffffff; color:#0f172a; width:100%; max-width:420px; border-radius:14px; padding:14px; box-shadow:0 12px 30px rgba(0,0,0,0.35);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <b id="zgScanTitle">📷 مسح الباركود بالكاميرا</b>
          <button id="zgCloseScanBtn" type="button" class="sec sm">إغلاق</button>
        </div>
        <video id="zgScanVideo" playsinline autoplay muted style="width:100%; max-height:260px; background:#000; border-radius:10px; object-fit:cover;"></video>
        <div id="zgScanStatus" style="font-size:12px; color:#475569; margin:8px 0;">الكاميرا أو الإدخال اليدوي:</div>
        <div style="display:flex; gap:6px;">
          <input id="zgManualBarcodeInput" type="text" placeholder="أدخل أو الصق رقم الباركود" style="flex:1; padding:8px; border:1px solid #cbd5e1; border-radius:8px;" />
          <button id="zgConfirmManualBarcodeBtn" type="button" class="main">تأكيد</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("zgCloseScanBtn").onclick = closeScannerModal;
    document.getElementById("zgConfirmManualBarcodeBtn").onclick = () => {
      const code = (document.getElementById("zgManualBarcodeInput").value || "").trim();
      if (!code) return;
      const cb = scanCallback;
      closeScannerModal();
      flashGreenCheck();
      if (typeof cb === "function") cb(code);
    };
  }

  function closeScannerModal() {
    if (scanInterval) {
      clearInterval(scanInterval);
      scanInterval = null;
    }
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
    const modal = document.getElementById("zgBarcodeModal");
    if (modal) modal.style.display = "none";
  }

  async function openScannerModal(titleText, onDetected) {
    ensureScannerModal();
    scanCallback = onDetected;
    const modal = document.getElementById("zgBarcodeModal");
    const titleEl = document.getElementById("zgScanTitle");
    const statusEl = document.getElementById("zgScanStatus");
    const videoEl = document.getElementById("zgScanVideo");
    const manualInput = document.getElementById("zgManualBarcodeInput");

    if (titleEl) titleEl.textContent = titleText || "📷 مسح الباركود بالكاميرا";
    if (manualInput) manualInput.value = "";
    if (statusEl) statusEl.textContent = "جاري تشغيل الكاميرا...";
    modal.style.display = "flex";

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (statusEl) statusEl.textContent = "الإدخال اليدوي متاح بالأسفل.";
      return;
    }

    try {
      activeStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } }
      });
      videoEl.srcObject = activeStream;

      if ("BarcodeDetector" in window) {
        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "qr_code"]
        });
        if (statusEl) statusEl.textContent = "وجّه الكاميرا نحو الباركود.";
        scanInterval = setInterval(async () => {
          if (!videoEl || videoEl.readyState < 2) return;
          try {
            const codes = await detector.detect(videoEl);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              const foundCode = String(codes[0].rawValue).trim();
              const cb = scanCallback;
              closeScannerModal();
              flashGreenCheck();
              if (typeof cb === "function") cb(foundCode);
            }
          } catch (_) {}
        }, 450);
      } else {
        if (statusEl) statusEl.textContent = "الكاميرا جاهزة.";
      }
    } catch (_) {
      if (statusEl) statusEl.textContent = "يمكنك إدخال الباركود يدوياً بالأسفل.";
    }
  }

  function printThermalBarcode(itemName, barcode, priceText) {
    const win = window.open("", "_blank", "width=340,height=260");
    if (!win) {
      flashGreenCheck();
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8" />
        <title>طباعة باركود - ${itemName}</title>
        <style>
          @page { size: 58mm 35mm; margin: 2mm; }
          body { font-family: Arial, sans-serif; text-align: center; margin: 0; padding: 4px; color: #000; }
          .name { font-size: 12px; font-weight: 700; margin-bottom: 2px; }
          .price { font-size: 11px; margin-bottom: 4px; }
          .bars { font-family: monospace; font-size: 24px; letter-spacing: 3px; border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 4px 2px; margin: 4px auto; max-width: 220px; }
          .code { font-size: 11px; font-weight: 700; letter-spacing: 1px; }
        </style>
      </head>
      <body>
        <div class="name">${itemName}</div>
        ${priceText ? `<div class="price">${priceText}</div>` : ""}
        <div class="bars">||||| |||| |||||</div>
        <div class="code">${barcode}</div>
        <script>
          window.onload = function () {
            window.print();
            setTimeout(function () { window.close(); }, 500);
          };
        <\/script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function injectAddItemBarcodeControls() {
    const addBtn = document.querySelector("#sec-items button.main, #sec-items #addProdBtn");
    if (!addBtn || document.getElementById("zgAddBarcodeBox")) return;

    const box = document.createElement("div");
    box.id = "zgAddBarcodeBox";
    box.style.cssText = "margin-top:8px; padding:8px; border:1px solid #e2e8f0; border-radius:8px;";
    box.innerHTML = `
      <label for="zgNewItemBarcode" style="display:block; font-size:12px; font-weight:700; margin-bottom:4px;">باركود الصنف</label>
      <div style="display:flex; gap:6px;">
        <input id="zgNewItemBarcode" type="text" placeholder="رقم الباركود" style="flex:1; padding:8px; border:1px solid #cbd5e1; border-radius:8px;" />
        <button id="zgScanForNewItemBtn" type="button" class="sec sm">📷 مسح</button>
        <button id="zgGenBarcodeBtn" type="button" class="sec sm">توليد</button>
      </div>
    `;
    addBtn.parentNode.insertBefore(box, addBtn);

    document.getElementById("zgScanForNewItemBtn").onclick = () => {
      openScannerModal("📷 قراءة باركود الصنف الجديد", (code) => {
        const inp = document.getElementById("zgNewItemBarcode");
        if (inp) inp.value = code;
      });
    };

    document.getElementById("zgGenBarcodeBtn").onclick = () => {
      const nameVal = (document.getElementById("pName")?.value || "").trim();
      const inp = document.getElementById("zgNewItemBarcode");
      if (inp) inp.value = generateBarcodeForName(nameVal || `LMR-${Date.now().toString().slice(-5)}`);
      flashGreenCheck();
    };

    addBtn.addEventListener("click", () => {
      const nameVal = (document.getElementById("pName")?.value || "").trim();
      const codeInput = document.getElementById("zgNewItemBarcode");
      const codeVal = (codeInput?.value || "").trim();
      if (!nameVal) return;

      ensureBarcodeForItem(nameVal, codeVal || generateBarcodeForName(nameVal));
      if (codeInput) codeInput.value = "";
      setTimeout(enhanceItemsListBarcodes, 800);
    });
  }

  function enhanceItemsListBarcodes() {
    const list = document.getElementById("itemsList");
    if (!list) return;

    list.querySelectorAll(".row").forEach((row) => {
      const titleEl = row.querySelector("b");
      if (!titleEl) return;
      const itemName = titleEl.textContent.trim();
      if (!itemName) return;

      const code = ensureBarcodeForItem(itemName);
      let badge = row.querySelector("[data-zg-bc-badge='1']");
      if (!badge) {
        badge = document.createElement("div");
        badge.setAttribute("data-zg-bc-badge", "1");
        badge.style.cssText = "font-size:11px; color:#334155; margin-top:2px;";
        titleEl.parentNode.appendChild(badge);
      }
      badge.textContent = `باركود: ${code}`;

      if (!row.querySelector("[data-zg-print-bc='1']")) {
        const printBtn = document.createElement("button");
        printBtn.type = "button";
        printBtn.className = "sec sm";
        printBtn.setAttribute("data-zg-print-bc", "1");
        printBtn.textContent = "🖨️ باركود";
        printBtn.onclick = (ev) => {
          ev.stopPropagation();
          const priceMatch = (row.textContent || "").match(/(\d+(?:\.\d+)?)\s*ل\.س/);
          const priceTxt = priceMatch ? `${priceMatch[1]} ل.س` : "";
          printThermalBarcode(itemName, code, priceTxt);
        };
        const actionBox = row.querySelector("div:last-child");
        if (actionBox && actionBox !== titleEl.parentNode) {
          actionBox.appendChild(printBtn);
        } else {
          row.appendChild(printBtn);
        }
      }
    });
  }

  function injectPosSellScanButton() {
    const posSec = document.getElementById("sec-pos") || document.getElementById("itemsGrid")?.parentElement;
    if (!posSec || document.getElementById("zgPosScanBtn")) return;

    const btn = document.createElement("button");
    btn.id = "zgPosScanBtn";
    btn.type = "button";
    btn.className = "sec sm";
    btn.style.marginBottom = "8px";
    btn.textContent = "📷 مسح باركود للبيع";
    btn.onclick = () => {
      openScannerModal("📷 مسح باركود الصنف للبيع", (scannedCode) => {
        const map = getBarcodeMap();
        const foundEntry = Object.entries(map).find(([, code]) => String(code).trim() === scannedCode.trim());
        const targetName = foundEntry ? foundEntry[0] : scannedCode;

        const grid = document.getElementById("itemsGrid");
        if (grid) {
          const tiles = Array.from(grid.querySelectorAll(".tile"));
          const matchedTile = tiles.find((t) =>
            (t.textContent || "").toLowerCase().includes(targetName.toLowerCase())
          );
          if (matchedTile) {
            matchedTile.click();
          }
        }
      });
    };

    const grid = document.getElementById("itemsGrid");
    if (grid && grid.parentNode) {
      grid.parentNode.insertBefore(btn, grid);
    } else {
      posSec.prepend(btn);
    }
  }

  function boot() {
    injectAddItemBarcodeControls();
    enhanceItemsListBarcodes();
    injectPosSellScanButton();

    const list = document.getElementById("itemsList");
    const grid = document.getElementById("itemsGrid");
    if (list) new MutationObserver(enhanceItemsListBarcodes).observe(list, { childList: true, subtree: true });
    if (grid) new MutationObserver(injectPosSellScanButton).observe(grid, { childList: true, subtree: true });

    document.addEventListener("click", () => {
      setTimeout(() => {
        injectAddItemBarcodeControls();
        enhanceItemsListBarcodes();
        injectPosSellScanButton();
      }, 300);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
