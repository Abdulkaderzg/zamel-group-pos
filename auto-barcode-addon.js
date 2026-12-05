(function () {
  var STORE_ID = "b03bec76-e9f4-42e1-bba8-09e2a7c8322c";
  var BC_MAP_KEY = "zg_auto_barcodes_" + STORE_ID;
  var BC_SEQ_KEY = "zg_auto_barcode_seq_" + STORE_ID;
  var START_CODE = 202100000;

  function toEnDigits(val) {
    return String(val || "")
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 1776); })
      .trim();
  }

  function cleanNumInputs() {
    ["pPrice", "pQty", "pCost"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.value) {
        var fixed = toEnDigits(el.value);
        if (fixed !== el.value) el.value = fixed;
      }
    });
  }

  function readMap() {
    try { return JSON.parse(localStorage.getItem(BC_MAP_KEY) || "{}"); } catch (_) { return {}; }
  }

  function writeMap(m) {
    try { localStorage.setItem(BC_MAP_KEY, JSON.stringify(m)); } catch (_) {}
  }

  function is2021(c) {
    var s = String(c || "").trim();
    var n = Number(s);
    return s.indexOf("2021") === 0 && isFinite(n) && n >= START_CODE;
  }

  function next2021() {
    var m = readMap();
    var seq = Number(localStorage.getItem(BC_SEQ_KEY));
    if (!isFinite(seq) || seq < START_CODE) seq = START_CODE;
    Object.keys(m).forEach(function (k) {
      var n = Number(m[k]);
      if (is2021(m[k]) && n >= seq) seq = n + 1;
    });
    localStorage.setItem(BC_SEQ_KEY, String(seq + 1));
    return String(seq);
  }

  function syncForm() {
    cleanNumInputs();
    var labels = document.querySelectorAll("label");
    for (var i = 0; i < labels.length; i++) {
      if ((labels[i].textContent || "").indexOf("باركود الصنف") !== -1 && labels[i].parentElement) {
        var inp = labels[i].parentElement.querySelector("input");
        var nm = document.getElementById("pName");
        var key = nm ? (nm.value || "").trim() : "";
        if (inp && !is2021(inp.value)) {
          var map = readMap();
          if (key && is2021(map[key])) {
            inp.value = map[key];
          } else {
            var code = next2021();
            inp.value = code;
            if (key) { map[key] = code; writeMap(map); }
          }
        }
        break;
      }
    }
  }

  document.addEventListener("input", cleanNumInputs, true);
  setInterval(syncForm, 1200);
})();
