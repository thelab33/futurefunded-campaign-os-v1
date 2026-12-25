"use client";
import { useState, useRef, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import Link from "next/link";
import Image from "next/image";
import t from "./PlatformTour.module.css";
import { EXAMPLES, profiles } from "./Examples.jsx";
import { containHomeDialogFocus } from "./HomeInquiry";

const paths = {
  school: "M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1z M12 6v14",
  nonprofit: "M12 20 4 12C-2 5 7 0 12 7c5-7 14-2 8 5z M7 11h3l2-2 2 4 2-2h2",
  community: "M3 21v-9l9-7 9 7v9z M9 21v-5a3 3 0 0 1 6 0v5 M12 2v3 M8 4 6 2 M16 4l2-2",
  teams: "M3 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M1 21v-3q0-5 6-5t6 5v3 M15 3a4 4 0 1 1 0 8 M16 13q6 0 6 5v3",
  civic: "M2 9l10-6 10 6z M3 21h18 M5 18v-6 M10 18v-6 M14 18v-6 M19 18v-6",
  arts: "M12 3a9 9 0 1 0 0 18c3 0-1-6 3-6 9 0 7-12-3-12z M6 12h1 M8 8h1 M13 7h1 M17 10h1"
};

export function Sectors({ audience, change }) {
  return (
    <section
      id="flagship"
      data-ff-community="porcelain-03r1"
      tabIndex={-1}
      className={t.sectors}
      aria-labelledby="campaign-examples-title"
    >
      <div>
        <h2 id="campaign-examples-title">Built for your community.</h2>
        <p data-caption16="" data-community17="" aria-live="polite" aria-atomic="true">
          <b>{EXAMPLES.find(x => x.id === audience)?.label}</b>
          <span aria-hidden="true"> · </span>
          {profiles[audience]?.[0]}
        </p>
      </div>
      <div data-r043-sectors="" role="group" aria-label="Organization type" className={t.types}>
        {EXAMPLES.map(item => (
          <button
            type="button"
            key={item.id}
            data-sector={item.id}
            aria-pressed={audience === item.id}
            onClick={() => change(item.id)}
          >
            <Image
              data-r04-sector-photo=""
              className={t.sectorPhoto}
              loading="lazy"
              fetchPriority="low"
              src={item.image.src}
              alt=""
              width={560}
              height={340}
              sizes="(max-width:560px) calc(50vw - 26px), (max-width:900px) calc(50vw - 32px), (max-width:1440px) 30vw, 425px"
              style={{ objectPosition: item.image.objectPosition || "50% 50%" }}
            />
            <svg
              aria-hidden="true"
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={paths[item.id]} />
            </svg>
            <span aria-hidden="true" className={t.cardCue}>
              {audience === item.id ? "✓" : ""}
            </span>
            <span data-r04-nameplate="" className={t.porcelainNameplate}>
              <strong>{item.label}</strong>
              <small>{profiles[item.id][0]}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

const impact = Object.fromEntries(EXAMPLES.map(x => [x.id, profiles[x.id][1]]));
const amounts = [25, 75, 150];

export function CampaignWindow({ example, draft, selected, select }) {
  return (
    <section
      id="gift-example"
      tabIndex={-1}
      className={t.window}
      data-ff-workspace-hero=""
      aria-label="Sample giving experience"
      style={{ "--sample": draft.color }}
    >
      <div className={t.photo}>
        <Image
          data-home-image="hero"
          src={example.image.src}
          alt={example.image.alt}
          width={960}
          height={620}
          sizes="(max-width: 900px) 95vw, (max-width: 1400px) 55vw, 960px"
          loading="eager"
          fetchPriority="high"
          style={{ objectPosition: example.image.objectPosition || "50% 42%" }}
        />
        <a className={t.tag} href="#flagship" aria-label={"Change example, currently " + example.label}>
          {example.label} · Sample ↓
        </a>
        <div>
          <strong>{draft.name.trim() || "Your organization"}</strong>
          <p>{draft.title.trim() || "Your campaign headline"}</p>
        </div>
      </div>
      <div className={t.giving}>
        <div>
          <b>Choose a gift</b>
          <small>Example only · No payment</small>
        </div>
        <div className={t.gifts} role="group" aria-label="Sample gift amount">
          {amounts.map((v, i) => (
            <button type="button" key={v} aria-pressed={i === selected} onClick={() => select(i)}>
              ${v}
              {i === selected && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
        <p aria-live="polite" data-gift-summary="">
          <span aria-hidden="true">↳</span> <b>${amounts[selected]}</b> could help cover{" "}
          {(impact[example.id] || impact.teams)[selected].toLowerCase()}.
        </p>
      </div>
    </section>
  );
}

const tools = [
  ["Giving", "Give each amount a purpose.", "Choose a gift and see how the campaign explains its impact. The same choice appears in the supporter preview."],
  ["Sponsors", "Show local partners where they fit.", "Compare sample recognition levels. Add an inquiry to the organizer demo to see what happens next."],
  ["Sharing", "Take your campaign into the community.", "Copy the sample link or save a QR code. Shared examples open with their original content and never include your edits."],
  ["Updates", "Keep supporters in the loop.", "Write a short update and preview it as a subscriber. Only you can see this draft."],
  ["Finances", "See how refunds affect a gift.", "Try a partial or full refund on a sample gift. The ledger below updates instantly. No money moves."]
];

const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const ledger = refund => [
  ["DEMO-103", 150, refund],
  ["DEMO-102", 75, 0],
  ["DEMO-101", 25, 0]
];
const stateOf = ([, g, r]) => (r === g ? "Refunded" : r ? "Partial" : "Paid");

function download(filename, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function Share({ id }) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const qr = useRef(null);
  const field = useRef(null);

  useEffect(() => {
    if (["http:", "https:"].includes(window.location.protocol)) {
      setUrl(`${window.location.origin}/?example=${id}#platform`);
    }
  }, [id]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNote("Example link copied.");
    } catch {
      field.current?.focus();
      field.current?.select();
      setNote("Link selected. Use your device’s copy command.");
    }
  }

  function saveQr() {
    const svg = qr.current?.querySelector("svg");
    if (!svg) return;
    download(
      `futurefunded-${id}.svg`,
      new XMLSerializer().serializeToString(svg),
      "image/svg+xml"
    );
    setNote("QR download requested.");
  }

  if (!url) {
    return <p>Copy and QR tools become available when you open this example on the installed website.</p>;
  }

  const local = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

  return (
    <div className={t.shareBox}>
      <div ref={qr}>
        <QRCodeSVG size={94} marginSize={4} value={url} title="Sample campaign QR" />
      </div>
      <div>
        <input aria-label="Sample link" ref={field} readOnly value={url} />
        <div className={t.controls}>
          <button type="button" onClick={copy}>
            Copy link
          </button>
          <button type="button" onClick={saveQr}>
            Save QR
          </button>
        </div>
      </div>
      <small role="status">
        {note} {local ? "Local preview link. Opens on this computer only." : "Opens a public example."}
      </small>
    </div>
  );
}

const symbols = [
  "M3 4h18v16H3z M3 9h18 M10 9v11",
  "M4 21v-2a6 6 0 0 1 12 0v2 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M18 14q4 1 4 6",
  "M3 3v18h18 M8 16v-5 M13 16V5 M18 16V8",
  "M2 5h20v14H2z M2 10h20 M6 15h4",
  "M5 3h11l3 3v4 M5 3v18h14v-4 M9 8h4 M9 14l3 3 9-9",
  "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6z M8 12l3 3 5-6",
  "M5 2h14v20l-4-2-3 2-3-2-4 2z M9 8h6 M9 12h6 M9 16h3"
];

function Glyph({ index }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
    >
      <path d={symbols[index]} />
    </svg>
  );
}

const tabs = ["Campaign", "Supporters", "Finances"];
const trust = [
  ["Payments & receipts", "When payments are enabled, supporters check out with Stripe. A successful gift can trigger an email receipt. Tax treatment depends on the recipient."],
  ["Publishing & access", "The organizer controls who can work on the campaign. Changes can be reviewed in a private draft before publication."],
  ["Supporter privacy", "Email updates are opt-in. Supporters can unsubscribe. The public examples use sample records and never load your private directory."],
  ["Financial reporting", "The ledger shows gross gifts, refunds, disputes and retained principal. Fees and payout timing are separate. Authorized organizers can export a CSV."]
];

export function Tour({
  draft,
  example,
  selected,
  select,
  edit,
  idPrefix = "",
  showTrust = true,
  onSupporterView,
  compact = false
}) {
  const scoped = value => idPrefix + value;
  const id = example.id;
  const name = draft.name.trim() || "Your organization";
  const [, needs, story, copy] = profiles[id];

  const [tool, setTool] = useState(0);
  const [view, setView] = useState(0);
  const [level, choose] = useState(0);
  const [inquiry, setInquiry] = useState(null);
  const [refund, setRefund] = useState(0);
  const [message, write] = useState(copy);
  const [sent, send] = useState(false);
  const [opt, setOpt] = useState(true);
  const [query, search] = useState("");
  const [access, permit] = useState("Editor");
  const [published, publish] = useState(false);
  const [experience, setExperience] = useState(compact ? "create" : "engage");
  const [expanded, setExpanded] = useState(false);

  const journal = useRef(null);
  const journalTrigger = useRef(null);

  useEffect(() => {
    if (!compact) return;
    const sync = event => {
      if (window.innerWidth > 1000 && !expanded && ["create", "engage", "manage"].includes(event.detail)) {
        setExperience(event.detail);
        setExpanded(false);
      }
    };
    document.addEventListener("ff:product-scene", sync);
    return () => document.removeEventListener("ff:product-scene", sync);
  }, [compact, expanded]);

  function chooseExperience(kind) {
    setExperience(kind);
    setExpanded(false);
  }

  function navigateExperience(kind) {
    setExperience(kind);
    setExpanded(true);
    requestAnimationFrame(() => {
      const el = document.getElementById(scoped(kind === "manage" ? "organizer-demo" : "workflow"));
      el?.scrollIntoView({ block: "start" });
    });
  }

  useEffect(() => {
    if (!compact) return;
    const fromHash = hash =>
      hash === "#" + idPrefix + "organizer-demo"
        ? "manage"
        : hash === "#" + idPrefix + "workflow"
        ? "engage"
        : null;
    const sync = () => {
      const kind = fromHash(window.location.hash);
      if (kind) navigateExperience(kind);
    };
    const click = event => {
      const href = event.target.closest?.("a[href]")?.getAttribute("href");
      const kind = fromHash(href);
      if (kind) {
        event.preventDefault();
        if (window.location.hash !== href) window.history.pushState(null, "", href);
        navigateExperience(kind);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("click", click);
    };
  }, [compact, idPrefix]);

  const [a, title, body] = tools[tool];
  const rows = ledger(refund);
  const results = rows.filter(r => (r[0] + " " + stateOf(r)).toLowerCase().includes(query.toLowerCase().trim()));
  const pack = draft.packages[level];

  function open(i) {
    if (compact) {
      setExperience("manage");
      setExpanded(true);
    }
    setView(i);
    requestAnimationFrame(() => {
      const el = document.getElementById(scoped("ff-desk-" + i));
      el?.focus({ preventScroll: true });
      document.getElementById(scoped("organizer-demo"))?.scrollIntoView({ block: "start" });
    });
  }

  function csv() {
    const lines = rows.map(r => [r[0], stateOf(r), r[1], r[2], r[1] - r[2]].join(","));
    download(
      "futurefunded-sample-ledger.csv",
      ["Reference,Status,Gross USD,Refund USD,Retained USD", ...lines].join("\r\n") + "\r\n",
      "text/csv;charset=utf-8"
    );
  }

  return (
    <>
      {compact && (
        <>
          <div data-r04-experience-switch="" role="group" aria-label="Explore connected product experiences">
            <button type="button" aria-pressed={experience === "create"} onClick={() => chooseExperience("create")}>
              <span>Create</span>
              <small>Campaign Studio</small>
            </button>
            <button type="button" aria-pressed={experience === "engage"} onClick={() => chooseExperience("engage")}>
              <span>Engage</span>
              <small>Supporter experience</small>
            </button>
            <button type="button" aria-pressed={experience === "manage"} onClick={() => chooseExperience("manage")}>
              <span>Manage</span>
              <small>Organizer Studio</small>
            </button>
          </div>

          <div data-r044-overview="" data-r044-stage={experience} aria-live="polite">
            <div data-r044-tour-copy="">
              <h3>
                {experience === "create"
                  ? "Create a campaign that feels like yours."
                  : experience === "engage"
                  ? "Give supporters a clear way to contribute."
                  : "Keep campaign finances in view."}
              </h3>
              <p>
                {experience === "create"
                  ? "Bring your story, photography and funding priorities together on a campaign page that reflects your organization."
                  : experience === "engage"
                  ? "Connect giving, sponsorships, sharing and campaign updates in one supporter experience."
                  : "Keep contribution records, refunds and retained funds together in Organizer Studio. Explore the sample ledger."}
              </p>
              {experience === "create" ? (
                <button type="button" onClick={() => edit("identity")}>
                  Open Campaign Studio →
                </button>
              ) : (
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={scoped(experience === "engage" ? "workflow" : "organizer-demo")}
                  onClick={() => setExpanded(prev => !prev)}
                >
                  {expanded
                    ? "Hide interactive demo"
                    : experience === "engage"
                    ? "Explore supporter tools →"
                    : "Explore organizer tools →"}
                </button>
              )}
            </div>

            {["create", "engage", "manage"].map(scene => (
              <div
                data-r044-tour-proof=""
                key={scene}
                data-r13-panel={scene}
                data-r13-active={experience === scene ? "yes" : "no"}
                aria-hidden={experience !== scene}
                inert={experience !== scene}
              >
                <div data-r047-windowbar="">
                  <span aria-hidden="true">▦</span>
                  <strong>
                    {scene === "create"
                      ? "Campaign Studio"
                      : scene === "engage"
                      ? "Supporter experience"
                      : "Organizer Studio"}
                  </strong>
                  <small>Sample workspace</small>
                </div>
                <div data-r1-workspace-path="">
                  <span data-r13-context="">{name}</span>
                  <span aria-hidden="true">/</span>
                  <strong>
                    {scene === "create"
                      ? "Campaign content"
                      : scene === "engage"
                      ? "Supporter tools"
                      : "Financial overview"}
                  </strong>
                </div>

                {scene === "create" ? (
                  <div data-r045-create="">
                    <div data-r045-editor-mini="">
                      <div data-r053-minihead="">Campaign story · {draft.story.length} characters</div>
                      <div data-r13-title="">{draft.title || "Your campaign title"}</div>
                      <p data-r055-story>{draft.story || "Add your campaign story."}</p>
                      <small>Funding priority</small>
                      <strong>{draft.priority || "Add a funding priority"}</strong>
                      <button type="button" data-r1-edit="" onClick={() => edit("story")}>
                        Edit story ↗
                      </button>
                      <div data-r044-palette="" aria-label="Sample brand color">
                        <span style={{ background: draft.color }} />
                        <small>Campaign color · {draft.color}</small>
                      </div>
                    </div>
                    <div data-r045-output="">
                      <div data-r046-identity="" style={{ "--identity-color": draft.color }}>
                        <Image
                          data-r047-tour-photo=""
                          loading="lazy"
                          fetchPriority="low"
                          src={example.image.src}
                          style={{ objectPosition: example.image.objectPosition }}
                          alt=""
                          width={480}
                          height={220}
                          sizes="(max-width:760px) calc(100vw - 70px), (max-width:1200px) 30vw, 390px"
                        />
                        <span aria-hidden="true">{name.slice(0, 1)}</span>
                        <strong>{name}</strong>
                      </div>
                      <div>
                        <small>Supporter-facing preview</small>
                        <button type="button" data-edit17="" onClick={() => edit("identity")}>
                          Edit branding ↗
                        </button>
                        <p data-use15="">{draft.priority}</p>
                        <strong>{draft.title || "Your campaign title"}</strong>
                        <span style={{ background: draft.color }} aria-hidden="true" />
                        <div data-impact16="">
                          <small>Sample gift impact</small>
                          <b>${amounts[selected]}</b>
                          <span>{needs[selected]}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : scene === "engage" ? (
                  <div data-r045-engage="">
                    <div data-r045-gift-proof="">
                      <div data-r051-engage-photo="">
                        <Image
                          src={example.image.src}
                          style={{ objectPosition: example.image.objectPosition }}
                          alt=""
                          width={480}
                          height={180}
                          sizes="(max-width:760px) 90vw, 320px"
                        />
                      </div>
                      <small>Supporter giving · sample</small>
                      <p data-use15="">{draft.priority}</p>
                      <strong>{draft.title || "Your campaign title"}</strong>
                      <span data-r055-supporter-name>{name}</span>
                      <div role="group" aria-label="Product tour contribution">
                        {amounts.map((amount, i) => (
                          <button
                            type="button"
                            key={amount}
                            aria-pressed={selected === i}
                            onClick={() => select(i)}
                            style={
                              selected === i
                                ? { background: "#293b85", color: "#fff", boxShadow: "inset 0 -4px " + draft.color }
                                : undefined
                            }
                          >
                            ${amount}
                          </button>
                        ))}
                      </div>
                      <small>
                        ${amounts[selected]} could help cover {needs[selected].toLowerCase()}.
                      </small>
                    </div>
                    <div data-r044-features="" aria-label="Supporter tools">
                      <div data-engage16="">
                        <small>Selected gift impact</small>
                        <b>{needs[selected]}</b>
                        <span>{name}</span>
                      </div>
                      <label data-sponsor17="">
                        <span>Sample sponsorship</span>
                        <select
                          aria-label="Sample sponsorship level"
                          value={level}
                          onChange={e => choose(Number(e.target.value))}
                        >
                          {draft.packages.map((p, i) => (
                            <option key={i} value={i}>
                              {p.name} · {money(p.amount)}
                            </option>
                          ))}
                        </select>
                        <output>{money(pack.amount)} · Inquiry only</output>
                      </label>
                      <strong data-r13-tools="">Supporter actions · ${amounts[selected]}</strong>
                      {tools.map(([label], i) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            setTool(i);
                            setExpanded(true);
                          }}
                        >
                          {label}
                          <span aria-hidden="true">↗</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <div data-r045-finance-title="">
                      <strong>{name}</strong>
                      <label data-r13-refund="">
                        Sample refund
                        <select value={refund} onChange={e => setRefund(Number(e.target.value))}>
                          {[0, 25, 150].map(n => (
                            <option value={n} key={n}>
                              {money(n)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div data-r044-overview-metrics="" data-finance15="" data-analytics16="">
                      {[
                        ["Gross gifts", 250],
                        ["Refunds", refund],
                        ["Retained", 250 - refund]
                      ].map(([label, value]) => (
                        <div key={label}>
                          <small>{label}</small>
                          <strong>{money(value)}</strong>
                        </div>
                      ))}
                    </div>
                    <div data-r045-finance-chart="" aria-label="Sample gross gift allocation">
                      <span>Retained principal · {((250 - refund) / 2.5).toFixed(0)}%</span>
                      <div aria-hidden="true">
                        <i style={{ width: `${((250 - refund) / 250) * 100}%` }} />
                        <b style={{ width: `${(refund / 250) * 100}%` }} />
                      </div>
                      <small>
                        {money(250 - refund)} retained · {money(refund)} refunded
                      </small>
                    </div>
                    <div data-report17="">
                      <span>
                        {rows.filter(r => r[2] > 0).length} of {rows.length} gifts with refunds
                      </span>
                      <button type="button" onClick={csv}>
                        Export sample CSV
                      </button>
                    </div>
                    <div data-r055-ledger="">
                      <table>
                        <caption>
                          {rows.length} sample gifts · {money((250 - refund) / Math.max(1, rows.length))} average
                          retained per gift · before fees
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">Contribution</th>
                            <th scope="col">Status</th>
                            <th scope="col">Net principal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map(row => (
                            <tr key={row[0]}>
                              <th scope="row">{row[0]}</th>
                              <td data-r051-status="">{stateOf(row)}</td>
                              <td>{money(row[1] - row[2])}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <section
        hidden={compact && (!expanded || experience !== "engage")}
        id={scoped("workflow")}
        tabIndex={-1}
        className={t.tour}
        aria-labelledby={scoped("workflow-title")}
      >
        <div data-r04-tour-heading="" className={t.heading}>
          <div>
            <h2 id={scoped("workflow-title")}>Turn support into impact.</h2>
          </div>
          {!compact && <a href={"#" + scoped("organizer-demo")}>Try Organizer Studio ↓</a>}
        </div>
        <div data-r043-tools="" className={t.options} role="group" aria-label="Explore campaign tools">
          {tools.map(([label], i) => (
            <button
              key={label}
              type="button"
              aria-pressed={tool === i}
              aria-controls={scoped("ff-tool-panel")}
              onClick={() => setTool(i)}
            >
              <span aria-hidden="true">0{i + 1}</span>
              {label}
            </button>
          ))}
        </div>
        <div className={t.panel} id={scoped("ff-tool-panel")} data-executive-tool={tool}>
          <div data-r043-explain="" className={t.explain}>
            <div aria-live="polite">
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
            {tool === 0 ? (
              <a
                href="#gift-example"
                onClick={
                  onSupporterView
                    ? event => {
                        event.preventDefault();
                        onSupporterView();
                      }
                    : undefined
                }
              >
                See the supporter view ↑
              </a>
            ) : tool === 1 ? (
              <button type="button" onClick={() => edit("support")}>
                Edit packages ↑
              </button>
            ) : tool === 2 ? (
              <button type="button" onClick={() => edit("support")}>
                Explore sharing options ↑
              </button>
            ) : (
              <button type="button" onClick={() => open(tool === 4 ? 2 : 1)}>
                {tool === 4 ? "Inspect the ledger" : "Manage subscribers"} ↓
              </button>
            )}
          </div>
          <div data-r043-sheet="" className={t.sheet} role="group" aria-label={a + " example"}>
            <div data-r043-sheet-top="" className={t.sheetTop}>
              <b>{name}</b>
              <small>
                Illustrative workspace · {tool + 1} of {tools.length}
              </small>
            </div>
            {tool === 0 && (
              <div data-r043-choices="" className={t.choices}>
                {needs.map((n, i) => (
                  <button type="button" aria-pressed={selected === i} key={n} onClick={() => select(i)}>
                    <span>
                      {n}
                      <i aria-hidden="true" style={{ width: `${(amounts[i] / 150) * 100}%` }} />
                    </span>
                    <strong>
                      ${amounts[i]} {selected === i ? "✓" : ""}
                    </strong>
                  </button>
                ))}
              </div>
            )}
            {tool === 1 && (
              <div className={t.demo}>
                <label>
                  Partnership level
                  <select value={level} onChange={e => choose(Number(e.target.value))}>
                    {draft.packages.map((p, i) => (
                      <option key={i} value={i}>
                        {p.name} · {money(p.amount)}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {
                    [
                      "A thank-you on the campaign page",
                      "Logo placement and a website link",
                      "Featured placement and a campaign update"
                    ][level]
                  }
                </p>
                <button
                  className={t.action}
                  type="button"
                  onClick={() => {
                    if (!inquiry) setInquiry({ name: pack.name, approved: false });
                    open(1);
                  }}
                >
                  {inquiry ? "View sample inquiry" : "Simulate sponsor inquiry"} →
                </button>
              </div>
            )}
            {tool === 2 && <Share key={id} id={id} />}
            {tool === 3 && (
              <div className={t.demo}>
                <label>
                  Update for subscribers
                  <textarea
                    maxLength={400}
                    rows={3}
                    value={message}
                    onChange={e => {
                      write(e.target.value);
                      send(false);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={t.action}
                  disabled={!message.trim()}
                  onClick={() => {
                    journalTrigger.current = document.activeElement;
                    journal.current?.showModal();
                  }}
                >
                  Preview newsletter →
                </button>
              </div>
            )}
            {tool === 4 && (
              <div className={t.demo}>
                <label>
                  Sample refund on a $150 gift
                  <select value={refund} onChange={e => setRefund(Number(e.target.value))}>
                    {[0, 25, 150].map(n => (
                      <option key={n} value={n}>
                        {n ? money(n) : "No refund"}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={t.line} aria-live="polite">
                  <span>Retained principal</span>
                  <strong>{money(150 - refund)}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
        <dialog
          ref={journal}
          onKeyDown={event => {
            event.stopPropagation();
            containHomeDialogFocus(event);
          }}
          onCancel={event => event.stopPropagation()}
          onClose={event => {
            event.stopPropagation();
            journalTrigger.current?.focus();
          }}
          className={t.dialog}
          aria-labelledby={scoped("ff-journal")}
        >
          <button type="button" onClick={() => journal.current?.close()}>
            Close ×
          </button>
          <p className={t.kicker}>Newsletter preview</p>
          <h3 id={scoped("ff-journal")}>{story}</h3>
          <p>{message}</p>
          <p>Sample only. No email will be sent.</p>
        </dialog>
      </section>

      <section
        hidden={compact && (!expanded || experience !== "manage")}
        tabIndex={-1}
        id={scoped("organizer-demo")}
        className={t.manage}
        aria-labelledby={scoped("ff-management")}
      >
        <div data-r04-tour-heading="" className={t.heading}>
          <div>
            <p className={t.kicker}>Organizer Studio</p>
            <h2 id={scoped("ff-management")}>Behind every campaign.</h2>
          </div>
          <Link href="/organizer">Organizer sign in ↗</Link>
        </div>
        <div data-r04-desk="" className={t.desk}>
          <div className={t.sidebar}>
            <strong>{name}</strong>
            <small className={t.badge}>Interactive sample</small>
            <div role="group" aria-label="Organizer views">
              {tabs.map((x, i) => (
                <button
                  id={scoped("ff-desk-" + i)}
                  type="button"
                  key={x}
                  aria-pressed={i === view}
                  onClick={() => setView(i)}
                  aria-controls={scoped("ff-work")}
                >
                  <Glyph index={i} />
                  {x}
                  <span aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </div>
          <div data-r04-work="" className={t.work} id={scoped("ff-work")} key={view}>
            <div data-r043-metrics="" className={t.metrics} aria-label="Sample financial summary">
              {[
                ["Gross gifts", 250],
                ["Refunds", refund],
                ["Retained", 250 - refund]
              ].map(([label, value]) => (
                <div key={label}>
                  <small>{label} · sample</small>
                  <strong>{money(value)}</strong>
                  <span className={t.metricTrack}>
                    <i style={{ width: `${(value / 250) * 100}%` }} />
                  </span>
                </div>
              ))}
            </div>
            <div data-r043-breakdown="" className={t.executiveBreakdown} aria-label="Illustrative contribution breakdown">
              <div>
                <strong>Contribution breakdown</strong>
                <small>Sample principal · before fees</small>
              </div>
              {[
                ["Gross gifts", 250],
                ["Refunds", refund],
                ["Retained", 250 - refund]
              ].map(([label, value]) => (
                <div key={label} className={t.executiveBar}>
                  <span>{label}</span>
                  <span aria-hidden="true">
                    <i style={{ width: `${(value / 250) * 100}%` }} />
                  </span>
                  <strong>{money(value)}</strong>
                </div>
              ))}
            </div>
            <div className={t.workHead}>
              <h3>{["Campaign settings", "Supporter activity", "Contribution ledger"][view]}</h3>
              <small className={t.status}>
                {view === 0
                  ? published
                    ? "Published in demo"
                    : "Private draft"
                  : view === 1
                  ? opt
                    ? "Sample subscriber active"
                    : "Sample unsubscribed"
                  : "Sample ledger"}
              </small>
            </div>
            {view === 0 && (
              <>
                <div className={t.line}>
                  <div>
                    <b className={t.dot} style={{ background: draft.color }} />
                    {draft.title.trim() || "Your headline"}
                  </div>
                  <button type="button" onClick={() => edit("identity")}>
                    Edit brand ↑
                  </button>
                </div>
                <div className={t.line}>
                  <span>Funding priority · {draft.priority || "Add a priority"}</span>
                  <button type="button" onClick={() => edit("story")}>
                    Edit story ↑
                  </button>
                </div>
                <div className={t.line}>
                  <label htmlFor={scoped("ff-permission")}>
                    Sample teammate · {access === "Editor" ? "Can edit drafts" : "Can review and publish"}
                  </label>
                  <select id={scoped("ff-permission")} value={access} onChange={e => permit(e.target.value)}>
                    <option>Editor</option>
                    <option>Publisher</option>
                  </select>
                </div>
                <div className={t.line}>
                  <span role="status">{published ? "Published in this demo only" : "Private draft"}</span>
                  <button type="button" onClick={() => publish(!published)}>
                    {published ? "Return to draft" : "Simulate publishing"}
                  </button>
                </div>
              </>
            )}
            {view === 1 && (
              <>
                <div className={t.line}>
                  <span>Subscriber 01 · {opt ? "Subscribed" : "Unsubscribed"}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOpt(!opt);
                      send(false);
                    }}
                  >
                    {opt ? "Simulate unsubscribe" : "Simulate opt-in"}
                  </button>
                </div>
                <div className={t.line}>
                  <span>Sample sponsor · {inquiry ? inquiry.name : "No inquiry yet"}</span>
                  {inquiry ? (
                    inquiry.approved ? (
                      <strong role="status">Approved in demo</strong>
                    ) : (
                      <button type="button" onClick={() => setInquiry({ ...inquiry, approved: true })}>
                        Approve sample
                      </button>
                    )
                  ) : (
                    <button type="button" onClick={() => setInquiry({ name: pack.name, approved: false })}>
                      Add sample inquiry
                    </button>
                  )}
                </div>
                <div className={t.line}>
                  <span>{story}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTool(3);
                      if (compact) navigateExperience("engage");
                      else document.getElementById(scoped("workflow"))?.focus();
                    }}
                  >
                    Edit update ↑
                  </button>
                </div>
                <div className={t.line}>
                  <span role="status">
                    {!opt
                      ? "No opted-in recipients"
                      : sent
                      ? "1 simulated delivery · No email sent"
                      : "Newsletter · 1 sample recipient"}
                  </span>
                  <button type="button" disabled={!opt || !message.trim() || sent} onClick={() => send(true)}>
                    Simulate delivery
                  </button>
                </div>
              </>
            )}
            {view === 2 && (
              <>
                <div className={t.controls}>
                  <input
                    type="search"
                    placeholder="Reference or status"
                    aria-label="Search sample transactions"
                    value={query}
                    onChange={e => search(e.target.value)}
                  />
                  <button type="button" onClick={csv}>
                    Export sample CSV ↓
                  </button>
                </div>
                <div className={t.ledger}>
                  <table>
                    <thead>
                      <tr>
                        {["Reference", "Status", "Gross", "Refund", "Retained"].map(h => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {results.map(r => (
                        <tr key={r[0]}>
                          <td>{r[0]}</td>
                          <td>{stateOf(r)}</td>
                          <td>${r[1]}</td>
                          <td>${r[2]}</td>
                          <td>${r[1] - r[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!results.length && <p role="status">No matching transactions.</p>}
                <div className={t.line}>
                  <span>All sample gifts · ${250 - refund} retained</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTool(4);
                      if (compact) navigateExperience("engage");
                      else document.getElementById(scoped("workflow"))?.focus();
                    }}
                  >
                    Model a refund ↑
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {showTrust && (
        <section id={scoped("trust")} className={t.trust} aria-labelledby={scoped("trust-heading")}>
          <p className={t.kicker}>Responsible fundraising</p>
          <h2 id={scoped("trust-heading")}>Confidence at every step.</h2>
          <p className={t.trustIntro}>
            Understand how contributions, supporter information and organizer access are managed.
          </p>
          <div>
            {trust.map(([label, detail], i) => (
              <details key={label}>
                <summary>
                  <Glyph index={i + 3} />
                  <strong>{label}</strong>
                  <span aria-hidden="true" className={t.disclosure}>
                    +
                  </span>
                </summary>
                <p>{detail}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

