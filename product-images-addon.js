(function () {
  const STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  const IMG_MAP_KEY = `zg_product_images_v3_${STORE_ID}`;
  const ALT_IDX_KEY = `zg_product_alt_idx_v3_${STORE_ID}`;

  let activePickerTarget = null;

  const PRESET_POOLS = {
    latte: [
      "https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=75"
    ],
    espresso: [
      "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=400&q=75"
    ],
    cappuccino: [
      "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=75"
    ],
    mocha: [
      "https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=75"
    ],
    waffle: [
      "https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=400&q=75"
    ],
    snacks: [
      "https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1581600140682-d4e68c8cde32?auto=format&fit=crop&w=400&q=75"
    ],
    drinks: [
      "https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1527153818091-1a9638521e2a?auto=format&fit=crop&w=400&q=75",
      "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?auto=format&fit=crop&w=400&q=75"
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

    const query = encodeURIComponent(`${name || category || "coffee dessert"} food drink`);
    return [
      `https://source.unsplash.com/400x300/?${query}&sig=1`,
      `https://source.unsplash.com/400x300/?${query}&sig=2`,
      `https://source.unsplash.com/400x300/?${query}&sig=3`
    ];
  }

  function getAutoUrl(key, name, category, stepOffset = 0) {
    const pool = detectPool(name, category);
    const idxMap = readAltIdxMap();
    const k = String(key || name || "default");
    const nextIdx = ((Number(idxMap[k] || 0) + stepOffset) % pool.length + pool.length) % pool.length;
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
      keys
