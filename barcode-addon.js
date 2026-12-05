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
      transform:translate(-50%, -50%) scale(0.95);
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
