"use client";
import { useState, useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import s from "./Capabilities42.module.css";

const url = "https://getfuturefunded.com/c/connect-atx-elite";
const labels = ["Story & updates", "Mission & impact", "Partnerships", "Community reach"];
const descriptions = ["Season Journal", "Meaningful impact", "Community partnerships", "Connected reach"];
const media = "/media/connect-atx-elite/";

function Glyph({ i }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {i === 0 ? (
        <path d="M12 5C8 2 4 3 3 4v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-3-1-6-1-9 1v16" />
      ) : i === 1 ? (
        <path d="M12 21 4 13C-2 6 7 1 12 7c5-6 14-1 8 6Z" />
      ) : i === 2 ? (
        <>
          <circle cx="12" cy="9" r="6" />
          <path d="m8 14-2 8 6-3 6 3-2-8" />
        </>
      ) : (
        <>
          <circle cx="5" cy="12" r="3" />
          <circle cx="19" cy="5" r="3" />
          <circle cx="19" cy="19" r="3" />
          <path d="m8 11 8-5M8 13l8 5" />
        </>
      )}
    </svg>
  );
}

function Evidence({ i }) {
  const [notice, setNotice] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Campaign link copied.");
    } catch {
      setNotice("Copy unavailable; use the campaign link below.");
    }
  }

  function download() {
    const svg = document.getElementById("ff-harmony-qr");
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = "connect-atx-elite-qr.svg";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    setNotice("QR SVG downloaded.");
  }

  return (
    <>
      <small>CONNECT ATX ELITE / {descriptions[i].toUpperCase()}</small>
      {i === 0 ? (
        <>
          <img src={media + "7th-black.webp"} alt="Connect ATX Elite team together" loading="lazy" />
          <h3>Keep your community connected.</h3>
          <div className={s.featureDetails}>
            <div>
              <strong>Multimedia stories</strong>
              <span>Photo galleries, video and program storytelling</span>
            </div>
            <div>
              <strong>Campaign Journal</strong>
              <span>Season updates and supporter email sign-ups</span>
            </div>
          </div>
          <a href={url + "?view=updates"} rel="noreferrer">
            Explore the Season Journal ↗
          </a>
        </>
      ) : i === 1 ? (
        <>
          <img src={media + "hero-team.webp"} alt="Connect ATX Elite athletes" loading="lazy" />
          <h3>Show what support makes possible.</h3>
          <div className={s.featureDetails}>
            <div>
              <strong>Mission priorities</strong>
              <span>Player access, practice, competition, travel, uniforms and equipment.</span>
            </div>
            <div>
              <strong>Meaningful impact</strong>
              <span>Explain funding needs and shared-fund allocation.</span>
            </div>
          </div>
          <a href={url + "?view=impact"} rel="noreferrer">
            Explore mission and impact ↗
          </a>
        </>
      ) : i === 2 ? (
        <>
          <h3>Stand behind a season.</h3>
          <div className={s.tiers}>
            {[
              [1500, "Season Partner", "Featured sponsor placement"],
              [750, "Community Partner", "Business logo and website link"],
              [300, "Supporting Sponsor", "Campaign acknowledgment"]
            ].map(([n, t, benefit]) => (
              <div key={n}>
                <Glyph i={2} />
                <span className={s.tierCopy}>
                  <b>{t}</b>
                  <span>{benefit}</span>
                </span>
                <strong>${n.toLocaleString("en-US")}</strong>
              </div>
            ))}
          </div>
          <div className={s.capabilityNote}>Custom and in-kind partnership inquiries</div>
          <small>Inquiry-based opportunities · Not confirmed sponsors</small>
          <a href={url + "?view=partners"} rel="noreferrer">
            Explore campaign partnerships ↗
          </a>
        </>
      ) : (
        <>
          <h3>Take your campaign anywhere.</h3>
          <div className={s.qr}>
            <QRCodeSVG
              id="ff-harmony-qr"
              value={url}
              size={152}
              marginSize={4}
              title="Connect ATX Elite campaign QR code"
            />
          </div>
          <a className={s.address} href={url} rel="noreferrer">
            {url}
          </a>
          <div className={s.shareActions}>
            <button type="button" onClick={copy}>
              Copy link
            </button>
            <button type="button" onClick={download}>
              Download QR
            </button>
          </div>
          <div className={s.capabilityNote}>Share links, printable QR codes and supporter FAQs.</div>
          <span role="status">{notice}</span>
        </>
      )}
    </>
  );
}

export default function Capabilities42({ explore }) {
  const [active, setActive] = useState(1);
  const [paused, setPaused] = useState(true);
  const [visible, setVisible] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focus, setFocus] = useState(false);
  const [hover, setHover] = useState(false);
  const [replay, setReplay] = useState(0);

  const root = useRef(null);
  const touch = useRef(null);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(m.matches);
    sync();
    m.addEventListener("change", sync);

    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);

    let ob;
    if (typeof IntersectionObserver !== "undefined" && root.current) {
      ob = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
      ob.observe(root.current);
    }

    return () => {
      ob?.disconnect();
      m.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const stopped = paused || reduce || hidden || !visible || focus || hover;

  useEffect(() => {
    if (stopped) return;
    const t = setInterval(() => setActive(i => (i + 1) % 4), 7000);
    return () => clearInterval(t);
  }, [stopped, active]);

  function select(i) {
    setActive((i + 4) % 4);
    setPaused(true);
  }

  function tilt(e) {
    if (e.pointerType !== "mouse" || reduce || paused || hidden || !visible) {
      e.currentTarget.style.setProperty("--tilt", "0deg");
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const angle = Math.max(-3, Math.min(3, ((e.clientX - r.left - r.width / 2) / r.width) * 6));
    e.currentTarget.style.setProperty("--tilt", `${angle}deg`);
  }

  return (
    <section
      ref={root}
      id="product-tour"
      data-spatial-grow="native"
      data-r1142="capabilities"
      data-harmony="hf3r5"
      className={s.root}
      aria-labelledby="product-tour-title"
      tabIndex={-1}
    >
      <div className={s.shell}>
        <header className={s.mast}>
          <p>03 / THE CONNECTED PLATFORM</p>
          <h2 id="product-tour-title">
            One destination.
            <br />
            <em>Every way to support.</em>
          </h2>
          <p>Bring your mission to life, build partnerships, keep supporters involved and extend your reach.</p>
          <a className={s.primary} href={url} rel="noreferrer">
            Explore a real campaign ↗
          </a>
        </header>

        <div
          className={s.stage}
          data-paused={stopped}
          onPointerEnter={e => {
            if (e.pointerType === "mouse") setHover(true);
          }}
          onPointerMove={tilt}
          onPointerLeave={e => {
            setHover(false);
            e.currentTarget.style.setProperty("--tilt", "0deg");
          }}
          onTouchStart={e => {
            touch.current = [e.touches[0].clientX, e.touches[0].clientY];
          }}
          onTouchEnd={e => {
            if (!touch.current) return;
            const [x, y] = touch.current;
            touch.current = null;
            const dx = e.changedTouches[0].clientX - x;
            const dy = e.changedTouches[0].clientY - y;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
              select(active + (dx < 0 ? 1 : -1));
            }
          }}
          onFocusCapture={() => setFocus(true)}
          onBlurCapture={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
          }}
        >
          <div className={s.pedestal} aria-hidden="true" />
          {[1, 2].map((offset, j) => {
            const i = (active + offset) % 4;
            return (
              <div key={j} className={`${s.wing} ${j ? s.right : s.left}`} aria-hidden="true">
                <small>{descriptions[i]}</small>
                {i < 2 ? (
                  <img src={media + (i === 0 ? "7th-black.webp" : "hero-team.webp")} alt="" loading="lazy" />
                ) : (
                  <div className={s.wingMark}>
                    {i === 2 ? (
                      <div className={s.miniTiers}>
                        {[
                          [1500, "Season"],
                          [750, "Community"],
                          [300, "Supporting"]
                        ].map(([n, t]) => (
                          <div key={n}>
                            <span>{t}</span>
                            <b>${n.toLocaleString("en-US")}</b>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <>
                        <QRCodeSVG value={url} size={82} marginSize={4} />
                        <span>Campaign link · QR distribution</span>
                      </>
                    )}
                  </div>
                )}
                <strong>{["Every milestone.", "Show what matters.", "Stand together.", "Extend your reach."][i]}</strong>
                <span className={s.wingNote}>
                  {[
                    "Media · Journal · Email sign-ups",
                    "Impact · Funding priorities",
                    "Recognition · Custom inquiries",
                    "Links · QR · Supporter FAQs"
                  ][i]}
                </span>
              </div>
            );
          })}
          <article key={`${active}-${replay}`} className={s.center} data-capability={labels[active]}>
            <Evidence i={active} />
          </article>
        </div>

        <div
          className={s.controls}
          role="group"
          aria-label="Platform capabilities"
          onKeyDown={e => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
              e.preventDefault();
              const n = e.key === "Home" ? 0 : e.key === "End" ? 3 : (active + (e.key === "ArrowRight" ? 1 : 3)) % 4;
              select(n);
              e.currentTarget.querySelectorAll("button")[n]?.focus();
            }
          }}
        >
          {labels.map((label, i) => (
            <button key={label} type="button" aria-pressed={active === i} onClick={() => select(i)}>
              <Glyph i={i} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className={s.footer} data-optical-end>
          <div>
            <button
              type="button"
              className={s.motion}
              aria-label={reduce ? "Reduced motion" : paused ? "Resume motion" : "Pause motion"}
              title={paused ? "Resume motion" : "Pause motion"}
              disabled={reduce}
              onClick={() => setPaused(p => !p)}
            >
              {paused ? "▶" : "Ⅱ"}
            </button>
            <button
              type="button"
              className={s.motion}
              aria-label="Replay"
              title="Replay"
              onClick={() => {
                setActive(1);
                setReplay(x => x + 1);
                setPaused(false);
              }}
            >
              ↻
            </button>
          </div>
          <div>
            <button type="button" id="inline-organizer-demo" onClick={explore}>
              Explore platform capabilities
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

