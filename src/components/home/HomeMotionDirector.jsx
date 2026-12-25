"use client";
import { useEffect, useRef, useState } from "react";

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = value => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};

function progressFor(element, viewportHeight, lead = 0.84, trail = 0.18) {
  if (!element) return 0;
  const rect = element.getBoundingClientRect();
  const distance = viewportHeight * lead + rect.height - viewportHeight * trail;
  return clamp((viewportHeight * lead - rect.top) / Math.max(distance, 1));
}

function findHero(root) {
  const attributed = root.querySelector("[data-ff-motion-hero]");
  if (attributed) return attributed;
  const heading = root.querySelector("main h1");
  return heading?.closest("section") || root.querySelector("main > section");
}

function findHeroWorkspace(root, hero) {
  const attributed = root.querySelector("[data-ff-workspace-hero]");
  if (attributed) return attributed;
  if (!hero) return null;

  const labels = [...hero.querySelectorAll("*")]
    .filter(element => element.textContent?.trim() === "Campaign Studio")
    .sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length);

  const candidates = [];
  for (const label of labels) {
    let element = label.parentElement;
    while (element && element !== hero) {
      const text = element.innerText || "";
      const productSignals = [
        "Sample workspace",
        "Brand identity",
        "Your campaign",
        "Preview campaign",
        "Supporter preview"
      ].filter(signal => text.includes(signal)).length;
      const rect = element.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      const hasProductMedia = Boolean(element.querySelector("img, picture"));
      const hasProductControl = Boolean(element.querySelector("button, select, input, a[href]"));
      const substantial = rect.width >= Math.min(360, heroRect.width * 0.34) && rect.height >= 240;
      if (hasProductMedia && hasProductControl && substantial) {
        candidates.push({ element, productSignals, area: rect.width * rect.height });
      }
      element = element.parentElement;
    }
  }

  candidates.sort((a, b) => b.productSignals - a.productSignals || a.area - b.area);
  if (candidates[0]) return candidates[0].element;

  const structural = [...hero.querySelectorAll("div, article")]
    .filter(element => /Campaign Studio/i.test(element.textContent || ""))
    .filter(element => element.querySelector("img, picture"))
    .filter(element => element.querySelector("button, select, input, a[href]"))
    .map(element => ({
      element,
      count: element.querySelectorAll("*").length,
      rect: element.getBoundingClientRect()
    }))
    .filter(
      item =>
        item.rect.width >= Math.min(340, hero.getBoundingClientRect().width * 0.32) &&
        item.rect.height >= 220
    )
    .sort((a, b) => a.count - b.count);

  return structural[0]?.element || null;
}

const MOTION_VARS = [
  "--ff-hero-progress",
  "--ff-hero-settle",
  "--ff-hero-handoff",
  "--ff-product-progress",
  "--ff-scroll-velocity",
  "--ff-pointer-x",
  "--ff-pointer-y"
];

export function HomeMotionDirector({ flagshipPaused = false, onPauseChange } = {}) {
  const [localPaused, setLocalPaused] = useState(false);
  const paused = onPauseChange ? flagshipPaused : localPaused;
  const setPaused = onPauseChange || setLocalPaused;
  const [reduced, setReduced] = useState(false);
  const [heroActive, setHeroActive] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  const restartFrames = useRef([0, 0]);

  useEffect(() => {
    const root = document.querySelector("[data-signature-home]");
    if (!root) return;

    const flagship = root.querySelector("[data-ff11-masthead]");
    const hero = flagship || findHero(root);
    const heroWorkspace =
      flagship?.querySelector("[data-ff11-stage]") || (hero ? findHeroWorkspace(root, hero) : null);
    const platform = root.querySelector("[data-r044-product-tour]") || root.querySelector("#platform");
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let lastY = window.scrollY;
    let pointerX = 0;
    let pointerY = 0;
    let currentX = 0;
    let currentY = 0;
    let lastProductScene = "";

    root.dataset.ffMotion = paused ? "paused" : query.matches ? "reduced" : "ready";
    if (!flagship) {
      hero?.setAttribute("data-ff-motion-hero", "");
      heroWorkspace?.setAttribute("data-ff-workspace-hero", "");
    }
    platform?.setAttribute("data-ff-motion-platform", "");

    if (heroWorkspace && !flagship) {
      const frameElement = heroWorkspace.querySelector("[data-r2-window]") || heroWorkspace.firstElementChild;
      frameElement?.setAttribute("data-ff-motion-frame", "");
      heroWorkspace.querySelector("[data-r2-bar]")?.setAttribute("data-ff-motion-toolbar", "");
      const body = heroWorkspace.querySelector("[data-r2-body]");
      body?.querySelector("nav")?.setAttribute("data-ff-motion-navigation", "");
      body?.querySelector("[data-r2-form]")?.setAttribute("data-ff-motion-preview", "");
      heroWorkspace.querySelector("[data-r2-phone]")?.setAttribute("data-ff-motion-supporter-preview", "");
    }

    const productPreview = platform?.querySelector('[data-product-preview="studio"]');
    productPreview?.setAttribute("data-ff-motion-product-preview", "");
    productPreview?.parentElement?.setAttribute("data-ff-motion-product-stage", "");

    const observed = [...root.querySelectorAll("main > section")];
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            entries => {
              for (const entry of entries) {
                entry.target.toggleAttribute("data-ff-inview", entry.isIntersecting);
              }
            },
            { rootMargin: "-10% 0px -14%", threshold: [0, 0.08, 0.35] }
          )
        : null;
    observed.forEach(section => observer?.observe(section));

    const pinnedProgress = (section, selector) => {
      const sticky = section?.querySelector(selector);
      if (!sticky) return 0;
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const runway = Math.max(1, section.offsetHeight - sticky.offsetHeight);
      return clamp((top - section.getBoundingClientRect().top) / runway);
    };

    const apply = () => {
      frame = 0;
      const vh = window.innerHeight || 1;
      const desktop = window.innerWidth > 1000;

      const heroProgress = flagship
        ? 1
        : reduced || paused || query.matches
        ? 1
        : desktop
        ? pinnedProgress(hero, "[data-r059-hero-sticky]")
        : progressFor(hero, vh, 0.68, 0.26);

      const productProgress =
        reduced || paused
          ? 0
          : desktop
          ? pinnedProgress(platform, "[data-r059-tour-sticky]")
          : progressFor(platform, vh, 0.72, 0.22);

      const heroSettle = reduced || paused ? 1 : smooth(heroProgress / 0.62);
      const heroHandoff = flagship || reduced || paused ? 0 : smooth((heroProgress - 0.86) / 0.14);
      const heroScene = flagship
        ? "workspace"
        : heroProgress < 0.3
        ? "opening"
        : heroProgress < 0.86
        ? "workspace"
        : "handoff";

      // Keep small layout/rounding fluctuations from retriggering adjacent panels.
      const enter = lastProductScene === "engage" ? 0.29 : 0.32;
      const exit = lastProductScene === "engage" ? 0.68 : 0.65;
      const productScene =
        productProgress < enter ? "create" : productProgress < exit ? "engage" : "manage";

      const velocity = clamp(Math.abs(window.scrollY - lastY) / 80);
      lastY = window.scrollY;

      currentX += (pointerX - currentX) * 0.075;
      currentY += (pointerY - currentY) * 0.075;

      flagship?.style.setProperty("--ff11-progress", smooth(heroProgress / 0.84).toFixed(4));
      root.style.setProperty("--ff-hero-progress", heroProgress.toFixed(4));
      root.style.setProperty("--ff-hero-settle", heroSettle.toFixed(4));
      root.style.setProperty("--ff-hero-handoff", heroHandoff.toFixed(4));
      root.style.setProperty("--ff-product-progress", productProgress.toFixed(4));
      root.style.setProperty("--ff-scroll-velocity", velocity.toFixed(4));
      root.style.setProperty("--ff-pointer-x", currentX.toFixed(4));
      root.style.setProperty("--ff-pointer-y", currentY.toFixed(4));
      root.dataset.ffHeroScene = heroScene;
      root.dataset.ffProductScene = productScene;

      if (
        !flagship &&
        !paused &&
        !reduced &&
        !query.matches &&
        !platform?.querySelector("[data-r044-tour-copy] [aria-expanded=true]") &&
        productScene !== lastProductScene
      ) {
        lastProductScene = productScene;
        document.dispatchEvent(new CustomEvent("ff:product-scene", { detail: productScene }));
      }

      setHeroActive(
        Boolean(platform && platform.getBoundingClientRect().bottom > 70 && platform.getBoundingClientRect().top < vh)
      );

      if (
        !paused &&
        !reduced &&
        (Math.abs(pointerX - currentX) > 0.002 || Math.abs(pointerY - currentY) > 0.002)
      ) {
        frame = requestAnimationFrame(apply);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const onPointer = event => {
      if (!hero || paused || reduced) return;
      const rect = hero.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientY > rect.bottom) return;
      pointerX = clamp((event.clientX - rect.left) / Math.max(rect.width, 1), 0, 1) * 2 - 1;
      pointerY = clamp((event.clientY - rect.top) / Math.max(rect.height, 1), 0, 1) * 2 - 1;
      schedule();
    };

    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
      schedule();
    };

    const onPreference = () => {
      setReduced(query.matches);
      schedule();
    };

    setReduced(query.matches);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    hero?.addEventListener("pointermove", onPointer, { passive: true });
    hero?.addEventListener("pointerleave", onPointerLeave, { passive: true });
    query.addEventListener("change", onPreference);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      hero?.removeEventListener("pointermove", onPointer);
      hero?.removeEventListener("pointerleave", onPointerLeave);
      query.removeEventListener("change", onPreference);
      delete root.dataset.ffMotion;
      delete root.dataset.ffHeroScene;
      delete root.dataset.ffProductScene;
      MOTION_VARS.forEach(name => root.style.removeProperty(name));
    };
  }, [paused, reduced, replayKey, flagshipPaused]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(restartFrames.current[0]);
      cancelAnimationFrame(restartFrames.current[1]);
    };
  }, []);

  function replay() {
    setPaused(false);
    setReplayKey(value => value + 1);
    const arrival = document.querySelector("[data-ff23-arrival]");
    if (!arrival) return;

    cancelAnimationFrame(restartFrames.current[0]);
    cancelAnimationFrame(restartFrames.current[1]);
    arrival.setAttribute("data-ff23-restart", "");
    restartFrames.current[0] = requestAnimationFrame(() => {
      restartFrames.current[1] = requestAnimationFrame(() => {
        arrival.removeAttribute("data-ff23-restart");
      });
    });
  }

  return (
    <div
      role="region"
      data-ff-motion-controls
      data-visible={heroActive ? "true" : "false"}
      aria-label="Homepage motion controls"
    >
      <button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
        {paused ? "Play motion" : "Pause motion"}
      </button>
      <button type="button" onClick={replay} aria-label="Replay hero motion">
        <span aria-hidden="true">↺</span>
        Replay
      </button>
    </div>
  );
}

