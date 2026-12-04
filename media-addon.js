(function () {
  function showDiag(msg) {
    console.log("[ZG-DIAG]:", msg);
  }

  async function check() {
    const grid = document.getElementById("itemsGrid");
    const tiles = grid ? grid.querySelectorAll(".tile").length : 0;
    showDiag(`tiles count = ${tiles}, window.token = ${Boolean(window.token)}`);

    const storeId = (window.ZG_CORE && window.ZG_CORE.storeId) || "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
    const baseUrl = (window.ZG_CORE && window.ZG_CORE.url) || "https://ltdyfuudhudgrxbiujea.supabase.co";
    const apiKey = (window.ZG_CORE && window.ZG_CORE.key) || "sb_publishable_l8yjN_5i7sd7od3obD2e1Q_HWV8ckl3";
    const token = (window.ZG_CORE && window.ZG_CORE.token) || window.token || apiKey;

    try {
      const res = await fetch(
        `${baseUrl}/rest/v1/products?store_id=eq.${encodeURIComponent(storeId)}&select=*`,
        { headers: { apikey: apiKey, Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      showDiag(`status=${res.status}, rows=${Array.isArray(data) ? data.length : 0}`);
      if (Array.isArray(data) && data[0]) {
        showDiag("sample keys: " + Object.keys(data[0]).join(", "));
      }
    } catch (e) {
      showDiag("fetch error: " + e.message);
    }
  }

  setTimeout(check, 1500);
})();
