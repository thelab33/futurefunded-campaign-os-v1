"use client";
import { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Mark from "./Mark115";
import "./pursuit111.css";
import "./finalcut115.css";
import "./opening122.css";

export const missions = {
  arts: ["Arts & culture", 8400, 12000, 92, "clay for new artists", "glazes and kiln time", "a community workshop", 62, 35],
  school: ["Schools & PTAs", 5720, 9000, 78, "classroom supplies", "a set of paints", "shared learning kits", 58, 35],
  civic: ["Civic & government", 12500, 18000, 164, "garden tools", "planting supplies", "young shade trees", 57, 42],
  nonprofit: ["Nonprofits", 6200, 10000, 81, "fresh produce", "pantry supplies", "neighborhood meals", 52, 50],
  community: ["Churches & faith", 3100, 6000, 49, "meal ingredients", "garden supplies", "shared kitchen equipment", 57, 39],
  teams: ["Teams & clubs", 11850, 20000, 143, "hydration", "game-day meals", "practice court rentals", 63, 34]
};
missions.faith = missions.community;

const cash = n => "$" + n.toLocaleString("en-US");
const themes = [
  ["Cobalt", "#354DB0"],
  ["Pine", "#17634D"],
  ["Ember", "#A74019"],
  ["Plum", "#783451"],
  ["Midnight", "#20243B"]
];
const steps = ["Brand", "Story", "Giving", "Review"];
const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function contrast(hex) {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map(x => parseInt(x, 16) / 255)
    .map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179 ? "#000" : "#fff";
}

function Crest() {
  return (
    <svg width="32" height="28" viewBox="0 0 100 75" aria-hidden="true">
      <path fill="currentColor" d="M47 1 9 18Q2 21 2 29V74H23V49L43 42V29L23 36V30L47 19Z" />
      <path fill="#9775D2" d="M53 1 91 18Q98 21 98 29V74H77V49L57 42V29L77 36V30L53 19Z" />
    </svg>
  );
}

export default function FinalCutOpening115({
  example,
  draft,
  update: apply,
  audience,
  changeAudience,
  examples,
  gift,
  setGift,
  edit,
  request,
  logo
}) {
  const hydrated = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const path = usePathname();
  const id = Number(path?.match(/community\/(1[012])/)?.[1] || 10);
  const missionOrder = Object.keys(missions);
  const list = [...examples].sort((a, b) => missionOrder.indexOf(a.id) - missionOrder.indexOf(b.id));
  const row = missions[audience] || missions.arts;
  const [category, raised, baseGoal, count] = row;
  const prefs = draft.options || {};
  const amounts = prefs.amounts || [25, 75, 150];

  const [history, setHistory] = useState({});
  const log = history[audience] || { past: [], future: [] };
  const snapshot = () => ({
    fields: Object.fromEntries(["name", "title", "story", "priority", "color"].map(k => [k, draft[k]])),
    prefs
  });

  function remember() {
    setHistory(all => ({
      ...all,
      [audience]: { past: [...(all[audience]?.past || []).slice(-39), snapshot()], future: [] }
    }));
  }
  function update(patch) {
    remember();
    apply(patch);
  }
  function configure(patch) {
    remember();
    apply({ options: { ...prefs, ...patch } });
  }
  function restore(back) {
    const source = back ? log.past : log.future;
    const last = source.at(-1);
    if (!last) return;
    setHistory(all => ({
      ...all,
      [audience]: {
        past: back ? source.slice(0, -1) : [...log.past, snapshot()],
        future: back ? [...log.future, snapshot()] : source.slice(0, -1)
      }
    }));
    apply({ ...last.fields, options: last.prefs });
  }

  const [advanced, expand] = useState(false);
  const [step, go] = useState(0);
  const [mobile, pane] = useState("give");
  const [studio, show] = useState(false);
  const [play, rotate] = useState(false);
  const [auto, run] = useState(false);
  const [intro, queue] = useState(true);
  const [replay, tick] = useState(0);
  const [menu, toggle] = useState(false);
  const [monthly, repeat] = useState(false);
  const [kind, modal] = useState("");
  const [status, say] = useState("");

  const dock = useRef(null);
  const host = useRef(null);
  const playPointer = useRef(null);
  const from = useRef(null);
  const flight = useRef(null);
  const origin = useRef(null);
  const dialog = useRef(null);
  const trigger = useRef(null);
  const blobUrls = useRef(new Set());

  const goal = Number(prefs.goal ?? baseGoal);
  const valid = Number.isSafeInteger(goal) && goal > 0 && goal <= 100000000;
  const pct = valid ? Math.floor((raised / goal) * 100) : 0;
  const remaining = Math.max(0, goal - raised);
  const amount = amounts[gift] || 150;
  const index = amounts.indexOf(amount);
  const color = /^#[a-f0-9]{6}$/i.test(draft.color) ? draft.color : "#354DB0";
  const name = draft.name?.trim() || example.name;
  const title = draft.title?.trim() || example.title;
  const priority = draft.priority?.trim() || example.priority;
  const story = draft.story?.trim() || example.story;
  const impact = prefs["impact" + index]?.trim() || row[index + 4];
  const src = typeof example.image === "string" ? example.image : example.image?.src;
  const alt = example.image?.alt || name;
  const focus = (prefs.x ?? row[7]) + "% " + (prefs.y ?? row[8]) + "%";
  const pos = list.findIndex(x => x.id === audience);
  const style = prefs.type || (id === 11 ? "Serif" : "Sans");

  const [hex, setHex] = useState("");
  useEffect(() => setHex(color.toUpperCase()), [color, audience]);

  const goalGap = valid ? Math.max(0, remaining - amount) : 0;
  const quarter = [25, 50, 75, 100].find(p => raised * 100 < goal * p) ?? 100;
  const next = Math.ceil((goal * quarter) / 100);
  const delta = next - raised - amount;
  const outcome =
    remaining === 0
      ? "Goal already met"
      : delta > 0
      ? cash(delta) + " to " + quarter + "%"
      : goalGap === 0
      ? "Goal reached"
      : quarter + "% milestone reached";
  const projection =
    valid && remaining > 0 ? (
      <small className="forecast">
        After {monthly ? "one month" : "this gift"} · {outcome}
      </small>
    ) : null;

  const forward = () => choose(list[(pos + 1) % list.length]);
  const backward = () => choose(list[(pos + list.length - 1) % list.length]);

  function stop() {
    queue(false);
    rotate(false);
    run(false);
    flight.current?.();
    host.current?.getAnimations?.({ subtree: true }).forEach(a => {
      try {
        a.finish();
      } catch {}
    });
  }

  function releaseAsset(k) {
    const prev = prefs[k];
    if (prev && typeof prev === "string" && prev.startsWith("blob:")) {
      URL.revokeObjectURL(prev);
      blobUrls.current.delete(prev);
    }
  }

  function choose(x) {
    stop();
    toggle(false);
    changeAudience(x.id);
    repeat(false);
    say("");
    modal("");
  }

  function open(which) {
    stop();
    toggle(false);
    show(true);
    pane(which);
    requestAnimationFrame(() => {
      const active = host.current?.querySelector(".tabs [aria-pressed=true]");
      if (which === "edit") active?.focus({ preventScroll: true });
    });
  }

  function again() {
    stop();
    toggle(false);
    show(false);
    tick(v => v + 1);
    queue(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function popup(k) {
    stop();
    say("");
    modal(k);
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mode = q.get("scene");
    const selected = list.find(x => x.id === q.get("community"));
    if (selected && selected.id !== audience) changeAudience(selected.id);
    if (mode === "studio" || mode === "story" || media.matches) {
      queue(false);
      show(mode === "studio");
    }
    const closeOutside = e => {
      if (!e.target.closest?.("#flagship header")) toggle(false);
    };
    const hide = () => {
      if (document.hidden) stop();
    };
    const scroll = () => {
      if (host.current?.getBoundingClientRect().bottom < window.innerHeight * 0.45) stop();
    };
    const motion = () => {
      if (media.matches) stop();
    };

    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", hide);
    media.addEventListener("change", motion);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", hide);
      media.removeEventListener("change", motion);
      flight.current?.();
      blobUrls.current.forEach(u => URL.revokeObjectURL(u));
      blobUrls.current.clear();
    };
  }, []);

  useEffect(() => {
    repeat(false);
    say("");
    modal("");
  }, [audience]);

  useEffect(() => {
    if (!hydrated || !intro || studio) return;
    const t = setTimeout(() => {
      if (
        !from.current ||
        from.current.getBoundingClientRect().bottom <= 0 ||
        document.hidden ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      dock.current = host.current?.querySelector(".sculpt")?.getBoundingClientRect() || null;
      origin.current = from.current.getBoundingClientRect();
      run(true);
      show(true);
      queue(false);
      pane("give");
    }, id === 11 ? 3100 : id === 12 ? 2950 : 2800);
    return () => clearTimeout(t);
  }, [hydrated, intro, studio, replay, id]);

  useLayoutEffect(() => {
    if (!auto || !studio || !origin.current || !host.current) return;
    const target = [...host.current.querySelectorAll("[data-destination]")].find(x => x.offsetWidth);
    if (!target) return;
    const a = origin.current;
    const b = target.getBoundingClientRect();
    const pic = document.createElement("img");
    pic.src = src;
    pic.alt = "";
    pic.dataset.transfer = "115";
    pic.style.cssText =
      "position:fixed;inset:auto;z-index:990;max-width:none;max-height:none;pointer-events:none;object-fit:cover;object-position:" +
      focus;
    const rect = r => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    document.body.append(pic);

    const mark = host.current.querySelector(".sculpt");
    const start = dock.current;
    if (mark && start && start.width && mark.offsetWidth) {
      const end = mark.getBoundingClientRect();
      mark.animate(
        [
          {
            transform:
              "translate(" +
              (start.x - end.x) +
              "px," +
              (start.y - end.y) +
              "px) scale(" +
              start.width / end.width +
              ") rotateY(-24deg)"
          },
          { transform: "none" }
        ],
        { duration: 1030, easing: "cubic-bezier(.26,.75,.22,1)" }
      );
    }
    const frames = [{ ...rect(a), opacity: 0.83, filter: id === 10 ? "brightness(.78)" : "none" }];
    if (id === 12) frames.push({ ...rect(a), borderRadius: "18px", transform: "scale(.98)", offset: 0.14 });
    if (id === 11) frames.push({ ...rect(a), transform: "scale(1.045)", offset: 0.18 });
    frames.push({ ...rect(b), opacity: 0.96, offset: 0.84 }, { ...rect(b), opacity: 0 });
    const animation = pic.animate(frames, { duration: 1000, easing: "cubic-bezier(.42,0,.19,1)", fill: "both" });

    function clean() {
      animation.cancel();
      pic.remove();
      flight.current = null;
      window.removeEventListener("scroll", clean);
      window.removeEventListener("resize", clean);
    }
    flight.current = clean;
    animation.onfinish = clean;
    window.addEventListener("scroll", clean);
    window.addEventListener("resize", clean);
    const t = setTimeout(() => run(false), 2020);
    return () => {
      clearTimeout(t);
      clean();
    };
  }, [auto, studio, src, focus, id]);

  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => {
      changeAudience(list[(pos + 1) % list.length].id);
      repeat(false);
    }, 8500);
    return () => clearTimeout(t);
  }, [play, audience, pos, list, changeAudience]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (kind && !d.open) d.showModal();
    else if (!kind && d.open) d.close();
  }, [kind]);

  const identityBadge = (
    <div className="identity">
      {logo ? <img src={logo} alt="" /> : <b>{name[0]}</b>}
      <strong>{name}</strong>
    </div>
  );

  const progress = (
    <div className="money" data-money="">
      <div className="balance">
        <strong>{cash(raised)}</strong> raised {valid ? "of " + cash(goal) : "· goal pending"}
      </div>
      {valid && (
        <>
          <div className="track">
            <progress max={goal} value={Math.min(goal, raised)} aria-label="Sample goal progress" />
            {remaining > 0 && quarter < 100 && <i style={{ left: quarter + "%" }} />}
          </div>
          <div className="between">
            <span>{pct}% funded</span>
            <b>{remaining ? cash(remaining) + " left" : "Goal met"}</b>
          </div>
        </>
      )}
      <small>Sample · {count} supporters</small>
    </div>
  );

  const field = (key, text, multi = false, max = 70) => {
    const Tag = multi ? "textarea" : "input";
    return (
      <label>
        {text}
        <Tag
          data-field={key}
          maxLength={max}
          value={draft[key] ?? ""}
          placeholder={example[key]}
          onChange={e => update({ [key]: e.target.value })}
        />
      </label>
    );
  };

  function asset(k) {
    return (
      <label>
        <span className="upload23">
          {prefs[k] && <img src={prefs[k]} alt="" />}
          {prefs[k] ? "Change" : "Add"} {k} <b>＋</b>
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async e => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 5000000 || !["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
              say("Choose a PNG, JPEG or WebP under 5 MB.");
              return;
            }
            const u = URL.createObjectURL(f);
            try {
              const img = new window.Image();
              img.src = u;
              await img.decode();
              releaseAsset(k);
              blobUrls.current.add(u);
              say("");
              configure({ [k]: u });
            } catch {
              URL.revokeObjectURL(u);
              say("Unreadable image.");
            }
          }}
        />
      </label>
    );
  }

  const controls = [
    <div key="brand">
      {identityBadge}
      {field("name", "Organization", false, 45)}
      <strong>Brand color</strong>
      <div className="swatches">
        {themes.map(([t, c]) => (
          <button
            type="button"
            key={c}
            aria-label={t}
            title={t}
            aria-pressed={color.toUpperCase() === c}
            style={{ "--chip": c }}
            onClick={() => update({ color: c })}
          />
        ))}
      </div>
      <button type="button" className="custom" aria-expanded={advanced} onClick={() => expand(!advanced)}>
        Custom color <code>{color.toUpperCase()}</code> {advanced ? "−" : "+"}
      </button>
      {advanced && (
        <>
          <div className="pigment">
            <input aria-label="Custom color" type="color" value={color} onChange={e => update({ color: e.target.value })} />
            <label className="hex">
              HEX
              <input
                aria-label="Hex color"
                value={hex}
                maxLength={7}
                spellCheck={false}
                aria-invalid={!/^#?[0-9a-f]{6}$/i.test(hex)}
                onChange={e => {
                  const v = e.target.value;
                  setHex(v);
                  if (/^#?[0-9a-f]{6}$/i.test(v)) update({ color: "#" + v.replace("#", "") });
                }}
                onBlur={() => setHex(color.toUpperCase())}
              />
            </label>
          </div>
          <small>{/^#?[0-9a-f]{6}$/i.test(hex) ? "Button text adapts to your color." : "Enter six hexadecimal digits."}</small>
        </>
      )}
      {asset("logo")}
      {prefs.logo && (
        <button
          type="button"
          onClick={() => {
            releaseAsset("logo");
            configure({ logo: null });
          }}
        >
          Remove logo
        </button>
      )}
      <small>Campaign typography</small>
      <div className="choices typepick">
        {["Serif", "Sans"].map(t => (
          <button type="button" key={t} aria-pressed={style === t} onClick={() => configure({ type: t })}>
            {t}
          </button>
        ))}
      </div>
      {id === 10 && (
        <button type="button" className="frameAction" onClick={() => go(1)}>
          Adjust photo framing →
        </button>
      )}
      {id === 12 && valid && (
        <div className="target">
          <small>{remaining ? "Next milestone · " + quarter + "%" : "Sample goal"}</small>
          <b>{remaining ? cash(next - raised) + " to reach " + cash(next) : "Goal reached"}</b>
          <button type="button" onClick={() => go(2)}>
            Edit goal →
          </button>
        </div>
      )}
      {status && <small role="status">{status}</small>}
    </div>,
    <div key="story">
      {asset("photo")}
      <label>
        Zoom
        <input
          type="range"
          min="100"
          max="180"
          value={prefs.zoom || 100}
          onChange={e => configure({ zoom: Number(e.target.value) })}
        />
      </label>
      {field("title", "Headline", true, 88)}
      {field("story", "Campaign story", true, 280)}
      <div className="between">
        <small>{draft.story?.length || 0} / 280 characters</small>
        <button type="button" onClick={() => configure({ x: row[7], y: row[8] })}>
          Recenter
        </button>
      </div>
      {["x", "y"].map((axis, i) => (
        <label key={axis}>
          Photo focus · {i ? "vertical" : "horizontal"}
          <input
            type="range"
            value={prefs[axis] ?? row[7 + i]}
            min="0"
            max="100"
            onChange={e => configure({ [axis]: Number(e.target.value) })}
          />
        </label>
      ))}
      {status && <small role="status">{status}</small>}
    </div>,
    <div key="giving">
      {field("priority", "Funding priority", true, 96)}
      <label>
        Sample goal in USD
        <input
          type="number"
          min="1"
          max="100000000"
          step="1"
          value={prefs.goal ?? baseGoal}
          aria-invalid={!valid}
          onChange={e => configure({ goal: e.target.value })}
        />
      </label>
      {!valid && <small role="alert">Enter a whole dollar amount from 1 to 100,000,000.</small>}
      <div className="choices">
        {amounts.map((a, i) => (
          <button type="button" key={a} aria-pressed={i === index} onClick={() => setGift(i)}>
            {cash(a)}
          </button>
        ))}
      </div>
      <label>
        Suggested amount in USD
        <input
          key={amount}
          type="number"
          defaultValue={amount}
          onBlur={e => {
            const a = Number(e.target.value);
            if (a === amount) return;
            if (!Number.isInteger(a) || a < 1 || a > 999999 || amounts.includes(a)) {
              e.target.value = String(amount);
              say("Choose a unique whole amount from 1 to 999999.");
              return;
            }
            say("");
            configure({ amounts: amounts.map((v, i) => (i === index ? a : v)) });
          }}
        />
      </label>
      {status && <small role="status">{status}</small>}
      <label>
        What {cash(amount)} could cover
        <input
          maxLength={70}
          value={prefs["impact" + index] ?? row[index + 4]}
          onChange={e => configure({ ["impact" + index]: e.target.value })}
        />
      </label>
    </div>,
    <div key="review">
      <button type="button" onClick={() => popup("proof")}>
        Website preview →
      </button>
      {identityBadge}
      <strong>{title}</strong>
      <p>{story}</p>
      <small>Funding priority</small>
      <b>{priority}</b>
      {progress}
      <button type="button" className="solid" disabled={!valid} onClick={() => popup("gift")}>
        Review sample gift →
      </button>
      <button type="button" onClick={() => popup("share")}>
        Share summary ↗
      </button>
    </div>
  ];

  const stepHelp = [
    "Choose the name and color supporters will see.",
    "Write the appeal and frame the photograph.",
    "Set a goal and explain each suggested gift.",
    "Check your draft before sharing the example."
  ];

  const support = (
    <aside className="donor" aria-label="Supporter preview">
      <div className="between">
        <small>Supporter preview</small>
        <button type="button" onClick={() => popup("share")}>
          Share ↗
        </button>
      </div>
      {identityBadge}
      <img
        loading="eager"
        data-destination=""
        src={src}
        alt={alt}
        style={{
          objectPosition: focus,
          transform: "scale(" + (prefs.zoom || 100) / 100 + ")",
          clipPath: "inset(" + (50 - 5000 / (prefs.zoom || 100)) + "%)"
        }}
      />
      <h2>{title}</h2>
      <p>{priority}</p>
      {progress}
      <div className="choices">
        {["One time", "Monthly"].map((s, i) => (
          <button type="button" key={s} aria-pressed={monthly === Boolean(i)} onClick={() => repeat(Boolean(i))}>
            {s}
          </button>
        ))}
      </div>
      <div className="choices">
        {amounts.map((a, i) => (
          <button type="button" key={a} aria-pressed={index === i} onClick={() => setGift(i)}>
            {cash(a)}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        <b>
          {cash(amount)}
          {monthly ? " monthly" : ""}
        </b>{" "}
        could help cover {impact}.{projection}
      </p>
      <button type="button" className="solid" disabled={!valid} onClick={() => popup("gift")}>
        Preview {cash(amount)}
        {monthly ? "/month" : ""} →
      </button>
      <small>Illustrative only · No payment</small>
    </aside>
  );

  function visit(key, n) {
    if (key === "organizer-demo") {
      toggle(false);
      document.getElementById("open119")?.click();
      return;
    }
    if (["r12-organizations", "r12-partners", "r12-infrastructure"].includes(key)) {
      toggle(false);
      const d = document.getElementById(key);
      if (d) {
        d.open = true;
        d.querySelector("summary")?.focus({ preventScroll: true });
        d.scrollIntoView({ block: "center" });
      }
      return;
    }
    toggle(false);
    const dest = document.getElementById(key);
    if (!dest) return;
    if (["r12-organizations", "r12-partners"].includes(key)) dest.click();
    if (n != null) dest.querySelectorAll("[data-ff-feature-nav] button, .r12-tabs button")[n]?.click();
    dest.tabIndex = -1;
    dest.focus({ preventScroll: true });
    dest.scrollIntoView({ block: "start" });
  }

  function flip(e, k) {
    trigger.current = e.currentTarget;
    toggle(menu === k ? false : k);
  }

  const paths = (
    <div className="paths122">
      <button type="button" onClick={() => visit("r12-organizations")}>
        For organizations ↘
      </button>
      <button type="button" onClick={() => visit("r12-partners")}>
        For partners ↘
      </button>
    </div>
  );

  const actions = (
    <div className="actions">
      <button
        type="button"
        className="primary"
        onClick={() => {
          go(0);
          open("edit");
        }}
      >
        Try Campaign Studio <span>→</span>
      </button>
      <button type="button" className="secondary" onClick={() => visit("r12-platform")}>
        Explore the platform ↓
      </button>
    </div>
  );

  return (
    <section
      id="flagship"
      ref={host}
      tabIndex={-1}
      data-type={style}
      data-ready={hydrated}
      data-audience={audience}
      data-id={id}
      data-scene={studio ? "studio" : "story"}
      data-timed={hydrated && auto}
      className={"cv115 v" + id + (studio ? " settled" : " opening") + (auto ? " rolling" : "")}
      style={{
        "--brand": color,
        "--on": contrast(color),
        "--photo": 'url("' + src + '")',
        "--focus": focus,
        "--wideFocus": prefs.y != null ? focus : row[7] + "% " + Math.max(10, row[8] - 11) + "%"
      }}
      aria-label="Fundraising stories and campaign studio"
      onFocusCapture={stop}
      onPointerDownCapture={e => {
        playPointer.current = e.target.closest("[data-play]") ? play : null;
        stop();
      }}
      onKeyDown={e => {
        if (e.key === "Escape" && menu) {
          toggle(false);
          trigger.current?.focus();
        }
      }}
      onMouseEnter={() => rotate(false)}
    >
      <div key={replay} className="stage">
        <span className="sr" aria-live={play ? "off" : "polite"}>
          {name} · {category} · {pos + 1} of {list.length}
        </span>

        <header
          className="between" data-a5-masthead="A"
          onBlur={e => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) toggle(false);
          }}
        >
          <button type="button" className="word" onClick={again}>
            <Crest />
            FutureFunded
          </button>
          
<nav aria-label="Main navigation"
     className="a5-left">
  <button type="button"
    aria-expanded={menu === "Platform"}
    onClick={e => flip(e, "Platform")}>
    Platform <span aria-hidden="true">⌄</span>
  </button>

  <button type="button"
    onClick={() => {go(0); open("edit");}}>
    Campaign Studio
  </button>

  <button type="button"
    onClick={() => visit("workflow")}>
    How it works
  </button>
</nav>

<nav aria-label="Commercial navigation"
     className="a5-right">
<button type="button"
    onClick={() => {
      toggle(false);
      const target = document.getElementById("questions");
      if(target){
        target.click();
        target.scrollIntoView({block:"center"});
        target.focus({preventScroll:true});
      }
    }}>
    Questions
  </button>

  <button type="button"
    onClick={() => request("Organizer access")}>
    Organizer access
  </button>

<button type="button" className="talk" onClick={() => request("Request a walkthrough")}>
            Request a walkthrough ↗
          </button>
</nav>

          
          <button type="button" className="burger" aria-expanded={Boolean(menu)} onClick={e => flip(e, "Menu")}>
            Menu ☰
          </button>

          {menu && (
            
<div className="panel122">
  {menu === "Menu" && (
    <div className="a5-mobile-links">
      <strong>Explore FutureFunded</strong>

      <button type="button"
        onClick={() => visit("workflow")}>
        How it works
      </button>
<button type="button"
        onClick={() => {
          toggle(false);
          const target =
            document.getElementById("questions");
          if(target){
            target.click();
            target.scrollIntoView({block:"center"});
            target.focus({preventScroll:true});
          }
        }}>
        Questions
      </button>

      <button type="button"
        onClick={() => {
          toggle(false);
          request("Organizer access");
        }}>
        Organizer access
      </button>
    </div>
  )}

              {menu !== "Solutions" && (
                <div>
                  <strong>Platform</strong>
                  <button type="button" onClick={() => visit("organizer-demo")}>
                    Team organizer demo →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      go(0);
                      open("edit");
                    }}
                  >
                    Campaign Studio
                  </button>
                  {["Impact", "Sponsorships", "Media", "Sharing", "Season Journal"].map((t, n) => (
                    <button type="button" key={t} onClick={() => visit("r12-platform", n)}>
                      {t} →
                    </button>
                  ))}
                  <button type="button" onClick={() => visit("r12-infrastructure")}>
                    Pricing &amp; setup
                  </button>
                </div>
              )}
              {menu !== "Platform" && (
                <div>
                  <strong>Solutions</strong>
                  {paths}
                  {list.map(x => (
                    <button
                      type="button"
                      key={x.id}
                      onClick={() => {
                        choose(x);
                        trigger.current?.focus();
                      }}
                    >
                      {missions[x.id]?.[0] || x.label}
                    </button>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => visit("community-experience")}>
                Campaign examples →
              </button>
              <button
                type="button"
                onClick={() => {
                  toggle(false);
                  request("Request a walkthrough");
                }}
              >
                Request a walkthrough ↗
              </button>
            </div>
          )}
        </header>

        <div className="scene">
          <div className="copy">
            {id === 12 && studio && (
              <div className="sculpt">
                <Mark warm={false} />
              </div>
            )}
            <div className="kicker">
              {id === 11 ? "FutureFunded   /   Branded fundraising" : "Branded fundraising"}
            </div>
            <h1>
              Your mission.
              <br />
              {id === 10 ? "Made possible." : id === 11 ? <em>Beautifully supported.</em> : (
                <>
                  A platform to <em>fund it.</em>
                </>
              )}
            </h1>
            <div>
              <p>
                {id === 11
                  ? "Give your community a place to donate, sponsor and follow your work, all in your own brand."
                  : "Launch a fundraising website in your brand. Manage gifts, sponsorships and updates in one place."}
              </p>
              {studio ? (
                <div className="actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => edit(["identity", "story", "support", "review"][step])}
                  >
                    Open full Studio →
                  </button>
                  <button type="button" className="secondary" onClick={() => visit("r12-platform")}>
                    Explore the platform ↓
                  </button>
                </div>
              ) : (
                actions
              )}
            </div>
          </div>

          {!studio && (
            <div className="photoWrap">
              {id === 12 && (
                <div className="sculpt">
                  <Mark warm={false} />
                </div>
              )}
              <figure ref={from}>
                <img key={src} src={src} alt={alt} loading="eager" fetchPriority="high" />
                <figcaption key={audience}>
                  <small>
                    0{pos + 1} / 0{list.length}   {category}
                  </small>
                  <strong>{title}</strong>
                  {name} · Sample campaign
                </figcaption>
              </figure>
              {id === 10 && (
                <div className="arrows">
                  <button type="button" aria-label="Previous story" onClick={backward}>
                    ←
                  </button>
                  <button type="button" aria-label="Next story" onClick={forward}>
                    →
                  </button>
                </div>
              )}
              {id === 11 && (
                <div className="folio">
                  <span>Funding priority</span>
                  <b>{priority}</b>
                  <button type="button" aria-label="Next campaign" onClick={forward}>
                    Next →
                  </button>
                </div>
              )}
              {id === 12 && (
                <button
                  type="button"
                  className="inspect"
                  onClick={() => {
                    go(1);
                    open("edit");
                  }}
                >
                  Edit this story →
                </button>
              )}
            </div>
          )}
        </div>

        {studio && (
          <>
            <div className="tools between">
              <strong>{name}</strong>
              <div className="toggle">
                <button
                  type="button"
                  aria-pressed="false"
                  onClick={() => {
                    stop();
                    show(false);
                    requestAnimationFrame(() => host.current?.querySelector(".primary")?.focus({ preventScroll: true }));
                  }}
                >
                  Story
                </button>
                <button type="button" aria-pressed="true" onClick={() => open("edit")}>
                  Campaign Studio
                </button>
              </div>
              <button type="button" onClick={() => popup("proof")}>
                View campaign ↗
              </button>
            </div>
            <div className="phone choices">
              <button type="button" aria-pressed={mobile === "edit"} onClick={() => pane("edit")}>
                Edit campaign
              </button>
              <button type="button" aria-pressed={mobile === "give"} onClick={() => pane("give")}>
                Supporter view
              </button>
            </div>
            <div className={"workspace " + mobile}>
              <article className="editor">
                <div className="bar between">
                  <strong>
                    <Crest /> Campaign Studio
                  </strong>
                  <span>{log.past.length ? "Edited · " : ""}Sample draft</span>
                  <div className="undo">
                    <button
                      type="button"
                      aria-label="Undo edit"
                      title="Undo"
                      disabled={!log.past.length}
                      onClick={() => restore(true)}
                    >
                      ↶
                    </button>
                    <button
                      type="button"
                      aria-label="Redo edit"
                      title="Redo"
                      disabled={!log.future.length}
                      onClick={() => restore(false)}
                    >
                      ↷
                    </button>
                  </div>
                </div>
                <div className="tabs" role="group" aria-label="Campaign editing">
                  {steps.map((s, i) => (
                    <button type="button" key={s} aria-pressed={i === step} onClick={() => go(i)}>
                      {id === 11 && <small>0{i + 1} </small>}
                      {s}
                    </button>
                  ))}
                </div>
                <div className="desk">
                  <aside className="panel">
                    <div className="panelBody">
                      <small>{stepHelp[step]}</small>
                      {controls[step]}
                    </div>
                    <button type="button" className="full" onClick={() => popup("reset")}>
                      Reset example
                    </button>
                  </aside>
                  <div className="canvas">
                    <div>
                      {identityBadge}
                      {support}
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

