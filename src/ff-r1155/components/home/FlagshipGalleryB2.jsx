"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { EXAMPLES } from "./Examples.jsx";
import { missions } from "./CommunityOpening116";
import "./panorama124.css";
import "./PanoramaB2.css";
import "./Gallery24HF1.css";

const data = [
  ["school", "#163961", "#edf3fa", "R", "Learning fund", "Classrooms", "Aa"],
  ["civic", "#174c60", "#e2efec", "W", "Park renewal", "Access", "↗"],
  ["nonprofit", "#185738", "#eff2df", "N", "Food access", "Pantry", "+"],
  ["teams", "#993e00", "#fcf0df", "ATX", "Season fund", "Sponsors", "09"],
  ["community", "#8b412f", "#faeee2", "O", "Community table", "Suppers", "✳"],
  ["arts", "#72314b", "#f8efe2", "J", "Open studios", "Workshops", "◯"]
].map(([id, c, p, m, f, nav, icon]) => ({
  ...EXAMPLES.find(x => x.id === id),
  c,
  p,
  m,
  f,
  nav,
  icon,
  r: missions[id]
}));

const SECTOR_LABELS = {
  school: "Schools",
  civic: "Civic",
  nonprofit: "Nonprofits",
  teams: "Teams",
  community: "Faith",
  arts: "Arts"
};

const usd = v => "$" + v.toLocaleString("en-US");
const mod = x => ((x % 6) + 6) % 6;
const gifts = [25, 75, 150];

export function Community116({ audience, change, drafts, draft, edition }) {
  const pathname = usePathname();
  const normalizedPath = pathname ? pathname.replace(/\/+$/, "") : "";
  const ed = edition ?? Number(normalizedPath.split("/").pop());

  const rail = useRef(null);
  const box = useRef(null);
  const launch = useRef(null);
  const last = useRef(audience);

  const initialIndex = Math.max(0, data.findIndex(x => x.id === audience));
  const [idx, index] = useState(initialIndex);
  const [paused, pause] = useState(false);
  const [gift, pick] = useState(1);
  const [page, set] = useState(0);
  const [presentation, setPresentation] = useState("website");
  const [detail, select] = useState(initialIndex);

  const state = useRef({
    pos: initialIndex,
    width: 1,
    near: initialIndex,
    visible: false,
    stop: false,
    reduce: false,
    over: false,
    drag: null,
    moved: false,
    target: null,
    paint: null
  });

  const t = state.current;

  function hold(value) {
    t.stop = value;
    pause(value);
  }

  function to(i) {
    t.target = t.pos + mod(i - t.pos + 3) - 3;
    if (t.reduce) {
      t.pos = t.target;
      t.target = null;
      t.paint?.();
    }
  }

  function choose(i) {
    hold(true);
    to(i);
    change(data[mod(i)].id);
  }

  function open(i) {
    const normalized = mod(i);
    hold(true);
    to(normalized);
    select(normalized);
    pick(1);
    set(0);

    const active = document.activeElement;
    launch.current = rail.current?.contains(active) ? null : active;
    box.current?.showModal();
  }

  useEffect(() => {
    if (last.current !== audience) {
      last.current = audience;
      const n = data.findIndex(x => x.id === audience);
      if (n >= 0) to(n);
    }
  }, [audience]);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const nodes = [...el.children];
    if (!nodes.length) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    function motion() {
      t.reduce = mq.matches;
      if (t.reduce) {
        hold(true);
        if (t.target != null) {
          t.pos = t.target;
          t.target = null;
          t.paint?.();
        }
      }
    }

    motion();
    mq.addEventListener("change", motion);

    function paint() {
      const n = mod(Math.round(t.pos));
      if (n !== t.near) {
        t.near = n;
        index(n);
      }

      nodes.forEach((node, i) => {
        const d = mod(i - t.pos + 3) - 3;
        const k = Math.min(1, Math.abs(d));
        const depth = 0.12;
        const angle = 2;

        node.style.visibility = Math.abs(d) > 2.8 ? "hidden" : "visible";
        node.style.transform = `translateX(${d * t.width}px) scale(${1 - k * depth}) rotateY(${-d * angle}deg)`;
        node.style.opacity = String(1 - k * 0.22);
        node.style.zIndex = String(10 - Math.round(k * 5));
      });
    }

    t.paint = paint;

    const size = new ResizeObserver(() => {
      const baseWidth = nodes[0]?.offsetWidth || 1;
      t.width = Math.max(1, baseWidth + Math.min(28, Math.max(16, window.innerWidth * 0.018)));
      paint();
    });
    size.observe(nodes[0]);

    // Reserve the complete untransformed card height, including financial footer.
    const fit = new ResizeObserver(() => {
      const height = Math.max(...nodes.map(node => node.offsetHeight));
      el.style.setProperty("--ff24-track-height", `${height + 64}px`);
    });
    nodes.forEach(node => fit.observe(node));

    const observer = new IntersectionObserver(([e]) => {
      t.visible = e.isIntersecting;
    });
    observer.observe(el);

    let frame;
    let prev = performance.now();

    function tick(now) {
      const dt = Math.min(50, now - prev);
      prev = now;

      if (t.target != null && !t.drag) {
        t.pos += (t.target - t.pos) * (1 - Math.exp(-dt / 115));
        if (t.reduce || Math.abs(t.target - t.pos) < 0.001) {
          t.pos = mod(t.target);
          t.target = null;
        }
        paint();
      } else if (t.visible && !t.reduce && !t.stop && !t.over && !t.drag && !document.hidden) {
        const speed = window.innerWidth < 700 ? 14 : 26;
        t.pos = mod(t.pos + (dt * speed) / 1000 / Math.max(1, t.width));
        paint();
      }

      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      fit.disconnect();
      observer.disconnect();
      mq.removeEventListener("change", motion);
    };
  }, [ed]);

  function end(e) {
    const d = t.drag;
    if (!d) return;
    t.drag = null;

    if (t.moved) {
      const dx = e.clientX - d.x;
      const stepDelta =
        Math.abs(dx) > 36
          ? -Math.sign(dx) * Math.min(2, Math.max(1, Math.round(Math.abs(dx) / Math.max(1, t.width))))
          : 0;
      choose(Math.round(d.p) + stepDelta);
    } else if (e.type === "pointerup") {
      open(d.i);
    }
  }

  function item(i) {
    const x = data[i];
    const d = drafts?.[x.id] ?? (x.id === audience ? draft : null);
    if (!d) return { ...x, amounts: gifts };

    const opt = d.options || {};
    const goal = Number(opt.goal);
    const r = [...x.r];

    if (Number.isSafeInteger(goal) && goal > 0 && goal <= 1e8) {
      r[2] = goal;
    }

    r[7] = opt.x ?? r[7];
    r[8] = opt.y ?? r[8];

    for (let j = 0; j < 3; j++) {
      r[j + 4] = opt["impact" + j]?.trim() || r[j + 4];
    }

    return {
      ...x,
      r,
      amounts: opt.amounts || gifts,
      custom: opt.photo,
      logo: opt.logo,
      name: d.name?.trim() || x.name,
      title: d.title?.trim() || x.title,
      story: d.story?.trim() || x.story,
      priority: d.priority?.trim() || x.priority,
      c: d.color || x.c
    };
  }

  const cur = item(idx);
  const z = item(detail);
  const style = x => ({ "--c": x.c, "--paper": x.p });
  const photo = x =>
    x.custom ? x.custom : x.id === "teams" ? "/media/connect-atx-elite/7th-black.webp" : x.image.src;

  const meter = x => (
    <div className="meter" style={{ "--c": x.c }}>
      <b>{usd(x.r[1])}</b> of {usd(x.r[2])} · {Math.floor((x.r[1] * 100) / x.r[2])}% · Sample
      <progress aria-label={x.name + " funding progress"} value={x.r[1]} max={x.r[2]} />
    </div>
  );

  const isEditionPick = ed === 10 || ed === 11;

  return (
    <section
      id="community-experience"
      data-b2="true"
      data-community116={ed}
      className={"pan e" + ed}
      aria-label="Campaign examples"
      aria-roledescription="carousel"
      onMouseEnter={() => {
        t.over = true;
      }}
      onMouseLeave={() => {
        t.over = false;
      }}
      onFocusCapture={e => {
        if (e.target.matches(":focus-visible")) hold(true);
      }}
      onKeyDown={e => {
        if (e.altKey || e.ctrlKey || e.metaKey || box.current?.open || e.target.matches("input,textarea,select")) {
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          choose(idx + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="intro">
        <div>
          <small>02 / DISCOVER</small>
          <h2>Built for your community.</h2>
          <p className="b2-note">Six distinct organizations. One fundraising platform, entirely in your brand.</p>
        </div>

        <div className="keys">
          <button
            type="button"
            aria-pressed={paused}
            aria-label={paused ? "Play campaign motion" : "Pause campaign motion"}
            onClick={() => {
              if (paused) {
                t.target = null;
                t.over = false;
                hold(false);
              } else {
                hold(true);
              }
            }}
          >
            {paused ? "Play" : "Pause"}
          </button>
          <button type="button" aria-label="Previous campaign" onClick={() => choose(idx - 1)}>
            ←
          </button>
          <button type="button" aria-label="Next campaign" onClick={() => choose(idx + 1)}>
            →
          </button>
        </div>
      </div>

      <div
        className="track"
        ref={rail}
        aria-hidden="true"
        onPointerDown={e => {
          const el = e.target.closest("[data-card]");
          if (!el || !e.isPrimary || e.button !== 0) return;

          t.target = null;
          t.moved = false;
          t.drag = {
            x: e.clientX,
            p: t.pos,
            i: Number(el.dataset.card)
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          if (!t.drag || !e.isPrimary) return;
          const dx = e.clientX - t.drag.x;
          if (Math.abs(dx) > 7) {
            hold(true);
            t.moved = true;
          }
          if (t.moved) {
            t.pos = t.drag.p - dx / Math.max(1, t.width);
            t.paint?.();
          }
        }}
        onPointerUp={end}
        onPointerCancel={() => {
          t.drag = null;
          to(t.near);
        }}
      >
        {data.map((_, i) => {
          const x = item(i);
          return (
            <div data-card={i} key={x.id} data-center={idx === i} className={"site " + x.id} style={style(x)}>
              <div className="mast">
                <b>{x.logo ? <img className="mark23" src={x.logo} alt="" /> : x.m}</b>
                <strong>{x.name}</strong>
                <span className="r1-site-nav">Story · {x.nav} · Give</span>
              </div>

              <div className="picture">
                <img
                  draggable="false"
                  loading="lazy"
                  decoding="async"
                  src={photo(x)}
                  alt=""
                  style={{ objectPosition: x.r[7] + "% " + x.r[8] + "%" }}
                />
                <div className="story">
                  <small>{x.f}</small>
                  <strong>{x.title}</strong>
                  <span>{x.priority}</span>
                </div>
                {ed === 12 && (
                  <div className="phone124">
                    <b>{x.icon} Give</b>
                    <strong>{usd(x.amounts[1])}</strong>
                    {x.r[5]}
                    <i>Review →</i>
                  </div>
                )}
              </div>

              <div className="foot">
                {meter(x)}
                <span className="hfAmounts">
                  {x.amounts.map((v, j) => (
                    <i key={v} data-selected={j === 1}>
                      {usd(v)}
                    </i>
                  ))}
                </span>
                <b>Explore ↗</b>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bar">
        <div aria-live={paused ? "polite" : "off"}>
          0{idx + 1} / 06 <b>{cur.name}</b>
          <span className="hfCategory">{cur.f}</span>
        </div>

        <div className="marks" role="group" aria-label="Campaign selection">
          {data.map((x, i) => {
            const sectorName = SECTOR_LABELS[x.id] || x.m;
            const currentItem = item(i);
            return (
              <button
                type="button"
                key={x.id}
                data-sector={x.id}
                title={currentItem.name}
                aria-label={isEditionPick ? `Show ${sectorName}: ${currentItem.name}` : `View ${x.name} campaign`}
                aria-pressed={i === idx}
                data-center={i === idx}
                style={style(x)}
                onClick={() => (isEditionPick ? choose(i) : open(i))}
              >
                {isEditionPick ? sectorName : x.m}
              </button>
            );
          })}
        </div>

        <button type="button" onClick={() => open(idx)}>
          Explore campaign ↗
        </button>
      </div>

      <dialog
        ref={box}
        style={style(z)}
        className={"r1-campaign " + z.id + " r129-" + presentation}
        aria-label={z.name}
        onClose={() => {
          const fallback = rail.current?.parentElement?.querySelector(".bar > button");
          const target = launch.current?.closest?.("#community-experience") ? launch.current : fallback;
          target?.focus?.();
        }}
      >
        <div className="mast">
          <b>{z.logo ? <img className="mark23" src={z.logo} alt="" /> : z.m}</b>
          <strong>{z.name}</strong>
          <button type="button" autoFocus onClick={() => box.current?.close()}>
            Close ×
          </button>
        </div>

        <div className="r129-modes" role="group" aria-label="Campaign presentation">
          {["website", "mobile", "giving"].map(mode => (
            <button
              type="button"
              key={mode}
              aria-pressed={presentation === mode}
              onClick={() => setPresentation(mode)}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="r1-dialog-hero">
          <img
            className="hero124"
            src={photo(z)}
            alt={z.custom ? z.name : z.image.alt || z.name}
            style={{ objectPosition: z.r[7] + "% " + z.r[8] + "%" }}
          />
          <div className="r1-dialog-title">
            <small>{z.f} · Sample campaign</small>
            <h3>{z.title}</h3>
            <p>{z.priority}</p>
          </div>
        </div>

        <div className="body124">
          <small>Sample campaign · No payment</small>
          <div className="keys">
            {["Story", "Impact", z.nav].map((v, i) => (
              <button type="button" key={v} aria-current={i === page} onClick={() => set(i)}>
                {v}
              </button>
            ))}
          </div>
          <p>
            {[
              z.story,
              z.priority,
              z.id === "teams"
                ? "Sponsorship inquiries · $300 Supporting · $750 Community · $1,500 Season Partner"
                : z.f + " · " + z.priority + " · " + z.r[3] + " sample supporters"
            ][page]}
          </p>
          {meter(z)}
          <div className="keys">
            {z.amounts.map((v, i) => (
              <button type="button" key={v} aria-current={gift === i} onClick={() => pick(i)}>
                {usd(v)}
              </button>
            ))}
          </div>
          <p aria-live="polite">
            {usd(z.amounts[gift])} could support {z.r[4 + gift]}. Projected total {usd(z.r[1] + z.amounts[gift])}.
          </p>
          <button
            type="button"
            className="apply"
            onClick={() => {
              box.current?.close();
              choose(detail);
              document.querySelector("#flagship")?.focus();
            }}
          >
            Use this example in the hero ↑
          </button>
        </div>
      </dialog>
    </section>
  );
}

