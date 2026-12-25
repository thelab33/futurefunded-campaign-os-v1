export const key = "ff-r2-inline";

export const palettes = Object.freeze({
  Uplift: Object.freeze(["#293b85", "#354db0", "#f5f6fc", "#20243b"]),
  Iris: Object.freeze(["#4c347e", "#67499e", "#f7f5fc", "#29203e"]),
  Midnight: Object.freeze(["#20243b", "#32466e", "#f1f5fb", "#182339"])
});

export const fonts = Object.freeze(["Manrope", "Inter", "System"]);

export const base = Object.freeze([
  ...palettes.Uplift,
  "Manrope",
  "Inter",
  9,
  20
]);

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const HEX_COLOR_RE = /^#[a-f0-9]{6}$/i;

export function valid(v) {
  return (
    Array.isArray(v) &&
    v.length === 8 &&
    v.slice(0, 4).every(x => typeof x === "string" && HEX_COLOR_RE.test(x)) &&
    fonts.includes(v[4]) &&
    fonts.includes(v[5]) &&
    Number.isInteger(v[6]) &&
    v[6] >= 0 &&
    v[6] <= 22 &&
    [18, 20, 22].includes(v[7])
  );
}

function lum(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map(x => parseInt(x, 16) / 255)
    .map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));

  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
}

export function score(v) {
  if (!valid(v)) return 0;

  const [p, a, s, t] = v.slice(0, 4).map(lum);

  return Math.min(
    ...[p, a, t].flatMap(x => [s, 1.05].map(y => Math.max(x, y) / Math.min(x, y)))
  );
}

export function read() {
  if (typeof window === "undefined") return [...base];

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [...base];
    const parsed = JSON.parse(raw);
    if (score(parsed) >= 4.5) return parsed;
  } catch {
    // Ignore malformed or restricted storage
  }

  return [...base];
}

export function mount() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!LOCAL_HOSTS.has(window.location.hostname)) return;

  const root = document.querySelector("[data-signature-home]");
  if (!root || new URLSearchParams(window.location.search).has("theme")) return;

  const formatFont = f =>
    f === "System" ? "system-ui" : `"${f} Variable","${f}",sans-serif`;

  function apply(v) {
    if (score(v) < 4.5) return;

    const [p, a, s, t, h, b, k, u] = v;
    const vars = {
      p,
      a,
      s,
      t,
      h: formatFont(h),
      b: formatFont(b),
      k: `${k}px`,
      u: `${u}px`
    };

    for (const [name, value] of Object.entries(vars)) {
      root.style.setProperty(`--ff2-${name}`, value);
    }

    root.setAttribute("data-r2-live", "");
  }

  const peer = window.parent === window ? window.opener : window.parent;

  const onMessage = event => {
    if (
      peer &&
      event.source === peer &&
      event.origin === window.location.origin &&
      event.data?.draft
    ) {
      apply(event.data.draft);
    }
  };

  const sync = () => apply(read());

  sync();

  window.addEventListener("message", onMessage);
  window.addEventListener("storage", sync);

  if (peer) {
    peer.postMessage("ff-ready", window.location.origin);
  }

  return () => {
    window.removeEventListener("message", onMessage);
    window.removeEventListener("storage", sync);
  };
}

