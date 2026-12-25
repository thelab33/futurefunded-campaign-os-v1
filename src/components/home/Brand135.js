const GUARD_KEY = "__ffBrand135Initialized";

function initBrandLayer() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window[GUARD_KEY]) return;
  window[GUARD_KEY] = true;

  const root = document.querySelector("[data-signature-home]");
  if (!root) return;

  root.dataset.ffBrand135 = "ready";
}

initBrandLayer();

