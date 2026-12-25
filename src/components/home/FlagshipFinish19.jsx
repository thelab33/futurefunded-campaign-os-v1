"use client";
import { useEffect, useRef, useState } from "react";
import { mount as mountR2 } from "./R2.mjs";

const themes = [
  ["Uplift", "#354DB0", "#293B85", "#F5F6FC"],
  ["Iris", "#674DA6", "#49327B", "#F7F5FC"],
  ["Midnight", "#303F68", "#20243B", "#F3F6FA"]
];

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
const DEFAULT_SETTINGS = [0, 0, 9];

function isValidSettings(value) {
  return (
    Array.isArray(value) &&
    Number.isInteger(value[0]) &&
    Boolean(themes[value[0]]) &&
    (value[1] === 0 || value[1] === 1) &&
    Number.isInteger(value[2]) &&
    value[2] >= 4 &&
    value[2] <= 16
  );
}

export default function FlagshipFinish19() {
  const [editor, show] = useState(false);
  const [settings, change] = useState(DEFAULT_SETTINGS);
  const [saved, remember] = useState(null);
  const [status, tell] = useState("Changes are a preview until you save.");
  const panel = useRef(null);

  useEffect(() => {
    if (!LOCAL_HOSTS.has(window.location.hostname)) return;

    try {
      const raw = window.localStorage.getItem("ff-theme-r19");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidSettings(parsed)) {
          change(parsed);
          remember(parsed);
        }
      }
    } catch {
      // Ignore malformed or restricted storage
    }

    const params = new URLSearchParams(window.location.search);
    show(params.get("theme") === "1");
  }, []);

  useEffect(() => {
    const root = document.querySelector("[data-signature-home]");
    if (!root) return;

    const [themeIdx, fontIdx, radius] = settings;
    const [, accent, action, paper] = themes[themeIdx] || themes[0];

    const props = {
      "--ff19-accent": accent,
      "--ff19-action": action,
      "--ff19-paper": paper,
      "--ff19-head": fontIdx ? '"Inter Variable",sans-serif' : '"Manrope Variable",sans-serif',
      "--ff19-radius": `${radius}px`
    };

    for (const [key, value] of Object.entries(props)) {
      root.style.setProperty(key, value);
    }

    return () => {
      Object.keys(props).forEach(key => root.style.removeProperty(key));
    };
  }, [settings]);

  useEffect(() => {
    const root = document.querySelector("[data-signature-home]");
    if (!root || typeof IntersectionObserver === "undefined" || !Element.prototype.animate) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    const active = new Map();

    const targets = [
      "[data-ff11-stage]",
      "[data-sector]",
      "[data-r044-tour-copy]",
      "[data-r043-brand-stack]>article",
      "[data-r04-infrastructure-grid]>*",
      "[data-r055-closing]>div",
      "footer>div"
    ];

    let io;

    function reset() {
      io?.disconnect();
      active.forEach(animation => animation.cancel());
      active.clear();

      if (reduce.matches || root.dataset.ffMotion !== "ready") return;

      io = new IntersectionObserver(
        entries => {
          for (const entry of entries) {
            const el = entry.target;
            if (
              !entry.isIntersecting ||
              reduce.matches ||
              root.dataset.ffMotion !== "ready" ||
              el.matches(":focus-within")
            ) {
              continue;
            }

            io?.unobserve(el);

            const parentChildren = el.parentElement ? Array.from(el.parentElement.children) : [];
            const index = Math.max(0, parentChildren.indexOf(el)) % 3;
            const distance = window.innerWidth > 1000 ? 22 : 12;

            const animation = el.animate(
              [{ translate: `0 ${distance}px` }, { translate: "0 0" }],
              {
                duration: 620,
                delay: index * 65,
                easing: "cubic-bezier(.2,.75,.22,1)",
                fill: "backwards"
              }
            );

            animation.id = "ff19";
            active.set(el, animation);

            animation.onfinish = () => {
              active.delete(el);
              el.setAttribute("data-ff19-played", "");
            };
          }
        },
        { threshold: 0, rootMargin: "0px 0px -4% 0px" }
      );

      root.querySelectorAll(targets.join(",")).forEach(el => io.observe(el));
    }

    const observer = new MutationObserver(reset);
    observer.observe(root, { attributes: true, attributeFilter: ["data-ff-motion"] });

    const focus = event => {
      active.forEach((animation, element) => {
        if (element.contains(event.target)) {
          animation.cancel();
        }
      });
    };

    root.addEventListener("focusin", focus);
    reduce.addEventListener("change", reset);
    reset();

    return () => {
      observer.disconnect();
      io?.disconnect();
      active.forEach(animation => animation.cancel());
      root.removeEventListener("focusin", focus);
      reduce.removeEventListener("change", reset);
    };
  }, []);

  useEffect(() => {
    const root = document.querySelector("[data-signature-home]");
    if (!root) return;

    const query = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    const sync = () => root.toggleAttribute("data-ff19-quiet", query.matches);

    sync();
    query.addEventListener("change", sync);

    return () => {
      query.removeEventListener("change", sync);
      root.removeAttribute("data-ff19-quiet");
    };
  }, []);

  useEffect(() => {
    const root = document.querySelector("[data-signature-home]");
    if (!root || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.querySelectorAll('img[loading="lazy"]').forEach(img => {
            img.loading = "eager";
            img.decode?.().catch(() => {});
          });
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "900px 0px" }
    );

    root
      .querySelectorAll("[data-ff-community],[data-r043-brand-stack],[data-r044-product-tour]")
      .forEach(el => io.observe(el));

    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const cleanup = mountR2?.();
    return () => {
      if (typeof cleanup === "function") cleanup();
    };
  }, []);

  if (!editor) return null;

  const [i, j, k] = settings;

  function preview(value) {
    if (!saved) remember(settings);
    change(value);
    tell("Previewing changes");
  }

  function save() {
    try {
      window.localStorage.setItem("ff-theme-r19", JSON.stringify(settings));
      remember(settings);
      tell("Saved in this browser");
    } catch {
      tell("Browser storage unavailable. Preview only.");
    }
  }

  return (
    <details
      ref={panel}
      data-theme19=""
      onKeyDown={event => {
        if (event.key === "Escape" && panel.current) {
          event.preventDefault();
          panel.current.open = false;
          panel.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary>
        Theme studio
        <span>{themes[i][0]}</span>
      </summary>

      <div data-sample="" aria-hidden="true">
        <strong>FutureFunded</strong>
        <div>
          {themes[i].slice(1).map(color => (
            <i key={color} style={{ background: color }} />
          ))}
        </div>
      </div>

      <label>
        Palette
        <select value={i} onChange={e => preview([Number(e.target.value), j, k])}>
          {themes.map(([name], n) => (
            <option key={name} value={n}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Headlines
        <select value={j} onChange={e => preview([i, Number(e.target.value), k])}>
          <option value="0">Manrope</option>
          <option value="1">Inter</option>
        </select>
      </label>

      <label>
        Button corners · {k}px
        <input
          type="range"
          min="4"
          max="16"
          value={k}
          onChange={e => preview([i, j, Number(e.target.value)])}
        />
      </label>

      <button type="button" onClick={save}>
        Save theme
      </button>

      <div data-tools="">
        <button
          type="button"
          onClick={() => {
            change(saved || DEFAULT_SETTINGS);
            tell("Restored saved settings");
          }}
        >
          Revert
        </button>
        <button type="button" onClick={() => preview(DEFAULT_SETTINGS)}>
          Defaults
        </button>
      </div>

      <p role="status">{status}</p>
    </details>
  );
}

