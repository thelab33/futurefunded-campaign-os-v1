"use client";
import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import "./OrganizerC1R1.css";
import s from "./Operate43.module.css";

const views = ["Overview", "Finances", "Updates", "Partnerships", "Operations"];
const rows = [
  ["DEMO-103", 150],
  ["DEMO-102", 75],
  ["DEMO-101", 25]
];
const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function WorkspaceIcon({ index }) {
  const paths = [
    "M3 3h18v18H3z M3 10h18 M10 10v11",
    "M3 6h18v14H3z M3 10h18 M16 15h2",
    "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
    "M3 12l5-5 4 3 4-3 5 5-9 8z",
    "M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M9 12l2 2 4-4"
  ];
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[index]} />
    </svg>
  );
}

export function BrandOwnership({ request, explore }) {
  const hydrated = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const rawPath = usePathname();
  const normalizedPath = hydrated && rawPath ? rawPath.replace(/\/+$/, "") || "/" : "/";
  const dedicated = normalizedPath === "/organizer-preview";
  const flagship = normalizedPath === "/" || normalizedPath === "/editions/community/10";
  const compactClosing = flagship || normalizedPath === "/editions/community/11";

  const [view, setView] = useState(0);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("Editor");
  const [published, setPublished] = useState(false);
  const [opt, setOpt] = useState(true);
  const [draft, setDraft] = useState("Practice recap");
  const [saved, setSaved] = useState("Practice recap");
  const [partner, setPartner] = useState(0);
  const [ops, setOps] = useState("Team");

  const metrics = items => (
    <div className={s.metrics}>
      {items.map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );

  const links = items => (
    <div className={s.workflows}>
      {items.map(([label, target]) => (
        <button type="button" key={label} onClick={() => setView(target)}>
          <WorkspaceIcon index={target} />
          <span>
            <strong>{label}</strong>
            <small>
              {[
                "",
                "Contributions & reporting",
                "Journal & communications",
                "Sponsorship inquiries",
                "Publishing & permissions"
              ][target]}
            </small>
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M6 18 18 6M8 6h10v10" />
          </svg>
        </button>
      ))}
    </div>
  );

  function downloadCsv() {
    const csvBody = "Reference,Gross USD,Refund USD\n" + rows.map(([id, n]) => `${id},${n},0`).join("\n");
    const u = URL.createObjectURL(new Blob([csvBody], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = u;
    a.download = "futurefunded-sample-ledger.csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }

  return (
    <section
      id="workflow"
      data-c1r1={flagship ? "compact" : dedicated ? "workspace" : undefined}
      data-spatial-operate="native"
      data-operate="r1143hf4r2"
      tabIndex={-1}
      className={s.root}
      aria-labelledby="commercial-title"
    >
      <div className={s.layout}>
        <header className={s.intro}>
          <p className={s.kicker} data-optical-kicker>
            04 / ORGANIZER STUDIO
          </p>
          <h2 id="commercial-title">
            Your organization.
            <br />
            <em>Everything in your hands.</em>
          </h2>
          <p>
            Explore campaign management, contribution records, partnerships and community updates in one organizer
            workspace.
          </p>
          {!compactClosing && !dedicated && (
            <button type="button" className={s.primary} onClick={() => request("Early access")}>
              Request a walkthrough ↗
            </button>
          )}
          {flagship && (
            <a className={s.primary} href="/organizer-preview">
              Explore Organizer Studio ↗
            </a>
          )}
          {dedicated && <a href="/#workflow">← Back to FutureFunded</a>}
          <a href="https://getfuturefunded.com/organizer" rel="noreferrer">
            Organizer sign in ↗
          </a>
        </header>

        <div className={s.desk} id="organizer-demo" data-spatial-desk="native" tabIndex={-1}>
          <header className={s.top}>
            <span className={s.mark}>
              <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
                <path fill="currentColor" d="M5 27V10L16 4l11 6v8l-11-6-5 3v12z" />
                <path fill="#b8c6e5" d="m16 20 11-6v7l-11 6z" />
              </svg>
            </span>
            <div>
              <strong>Organizer Studio</strong>
              <small>Connect ATX Elite · Sample workspace</small>
            </div>
            <span className={s.tag}>Interactive preview</span>
          </header>

          <div className={s.body}>
            <nav aria-label="Organizer workspace" className={s.nav}>
              {views.map((label, i) => (
                <button type="button" key={label} aria-pressed={view === i} onClick={() => setView(i)}>
                  <WorkspaceIcon index={i} />
                  {label}
                </button>
              ))}
            </nav>

            <div key={view} className={s.panel} data-view={views[view]}>
              <p className={s.kicker}>WORKSPACE / {views[view].toUpperCase()}</p>
              <div className={s.orgHeading}>
                {view === 0 && (
                  <span className={s.orgMark} aria-hidden="true">
                    C
                  </span>
                )}
                <h3>
                  {[
                    "Connect ATX Elite",
                    "Contribution ledger",
                    "Drafts & updates",
                    "Partnership workspace",
                    "Organization control"
                  ][view]}
                </h3>
              </div>

              {view === 0 ? (
                <>
                  {metrics([
                    ["Campaign", "Private draft"],
                    ["Access", "Demo owner"],
                    ["Updates", published ? "1 approved" : "1 draft"]
                  ])}
                  <p className={s.kicker}>ORGANIZATION MANAGEMENT</p>
                  {links([
                    ["Contributions & reporting", 1],
                    ["Updates & communications", 2],
                    ["Sponsorship management", 3],
                    ["Organization control", 4]
                  ])}
                </>
              ) : view === 1 ? (
                <>
                  {metrics([
                    ["Lifetime gross", money(250)],
                    ["Retained principal", money(250)],
                    ["Successful payments", "3"],
                    ["Refunded", money(0)]
                  ])}
                  <div className={s.breakdown} aria-label="Sample contribution breakdown: 150, 75 and 25 dollars">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className={s.tools}>
                    <input
                      aria-label="Search sample transactions"
                      placeholder="Search reference"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                    />
                    <button type="button" onClick={downloadCsv}>
                      Export sample CSV ↓
                    </button>
                  </div>
                  <div className={s.list}>
                    {rows
                      .filter(([id]) => id.toLowerCase().includes(query.toLowerCase()))
                      .map(([id, n]) => (
                        <div key={id}>
                          <span>{id} · Paid</span>
                          <strong>{money(n)}</strong>
                        </div>
                      ))}
                  </div>
                  <small>Ledger totals exclude fees and payouts. Payments are not unique supporters.</small>
                </>
              ) : view === 2 ? (
                <>
                  <div className={s.journal}>
                    <img src="/media/connect-atx-elite/7th-black.webp" alt="Connect ATX Elite team" loading="lazy" />
                    <div>
                      <small>SEASON JOURNAL / PRIVATE DRAFT</small>
                      <strong>Every milestone matters.</strong>
                      <p>Keep your community connected to the season.</p>
                    </div>
                  </div>
                  <label htmlFor="ff-demo-draft">Sample update title</label>
                  <input
                    id="ff-demo-draft"
                    value={draft}
                    maxLength={80}
                    onChange={e => setDraft(e.target.value)}
                  />
                  <div className={s.tools}>
                    <button
                      type="button"
                      onClick={() => {
                        setSaved(draft.trim());
                        setPublished(false);
                      }}
                      disabled={!draft.trim()}
                    >
                      Save sample draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setPublished(!published)}
                      disabled={role === "Editor" || draft.trim() !== saved}
                    >
                      {published ? "Return to draft" : "Simulate approval"}
                    </button>
                  </div>
                  <p role="status">
                    {saved} · {published ? "Simulated approved" : "Private draft"}
                  </p>
                  <small>Approval requires a sample owner or publisher role in Operations. No update is sent.</small>
                </>
              ) : view === 3 ? (
                <>
                  <p>Review inquiry opportunities and recognition levels.</p>
                  <div className={s.list}>
                    {[
                      ["Season Partner", 1500],
                      ["Community Partner", 750],
                      ["Supporting Sponsor", 300]
                    ].map(([label, amount], i) => (
                      <button type="button" key={label} aria-pressed={partner === i} onClick={() => setPartner(i)}>
                        {label}
                        <strong>{money(amount)}</strong>
                      </button>
                    ))}
                  </div>
                  <p role="status">
                    Selected: {["Season Partner", "Community Partner", "Supporting Sponsor"][partner]} · Inquiry only
                  </p>
                  <small>Not confirmed sponsors or received funds.</small>
                </>
              ) : (
                <>
                  <div className={s.tools}>
                    {["Team", "Community", "Readiness"].map(tab => (
                      <button type="button" key={tab} aria-pressed={ops === tab} onClick={() => setOps(tab)}>
                        {tab}
                      </button>
                    ))}
                  </div>
                  {ops === "Team" ? (
                    <>
                      <label htmlFor="ff-demo-role">Sample teammate role</label>
                      <select
                        id="ff-demo-role"
                        value={role}
                        onChange={e => {
                          setRole(e.target.value);
                          setPublished(false);
                        }}
                      >
                        <option>Editor</option>
                        <option>Publisher</option>
                        <option>Owner</option>
                      </select>
                      <p>
                        {role === "Editor"
                          ? "Edit drafts only in this sample."
                          : "Review and simulate update approval."}
                      </p>
                    </>
                  ) : ops === "Community" ? (
                    <>
                      <p>Sample subscriber · {opt ? "Subscribed" : "Unsubscribed"}</p>
                      <button type="button" className={s.secondary} onClick={() => setOpt(!opt)}>
                        {opt ? "Simulate unsubscribe" : "Simulate opt-in"}
                      </button>
                    </>
                  ) : (
                    <div className={s.list}>
                      {[
                        "Organization identity",
                        "Campaign trust",
                        "Payment connections",
                        "Publication readiness"
                      ].map(item => (
                        <div key={item}>
                          {item}
                          <small>Review required</small>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <footer className={s.bottom}>
            <span>
              <i className={s.dot} />
              Sample workspace · No live operations
            </span>
            {dedicated ? (
              <a href="https://getfuturefunded.com/organizer" rel="noreferrer">
                Organizer sign in ↗
              </a>
            ) : (
              <button type="button" onClick={explore}>
                Explore organizer tools ↗
              </button>
            )}
          </footer>
        </div>
      </div>
    </section>
  );
}

