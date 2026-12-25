"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import c from "./Commercial44.module.css";

const CLOSING_ROUTES = new Set(["/", "/editions/community/10", "/editions/community/11"]);
const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function normalizePath(p) {
  return p ? p.replace(/\/+$/, "") || "/" : "/";
}

const questions = [
  [
    "How do payments, fees and launch work?",
    "This homepage is a sample and accepts no payments. Before a real campaign launches, confirm platform and processing fees, payment availability, the recipient and any required approvals. A walkthrough request does not activate fundraising."
  ],
  [
    "Who can edit or publish a campaign?",
    "Organizer Studio demonstrates campaign content and access workflows. Confirm actual role permissions and publishing authorization before launch. Private draft review and publication are separate from this homepage sample; editing here does not create an account or publish anything."
  ],
  [
    "How is supporter information handled?",
    "Public examples use sample records, not your private supporter directory. The sample demonstrates opt-in and unsubscribe controls; email delivery and enforcement require verification. Review the privacy information and confirm your organization’s requirements during setup."
  ],
  [
    "What financial information can I review?",
    "The expanded sample tools show gross gifts, refunds and retained principal, with a sample CSV export. These are illustrative records, not a live balance. Fees and payout timing are separate; confirm reporting scope for your organization before launch."
  ],
  [
    "What should we confirm before getting started?",
    "Bring your organization’s identity, funding purpose and timing to a walkthrough. Confirm who can receive funds, who will manage the campaign and what approvals are needed. Civic and public-agency campaigns require their own authorization review."
  ]
];

const site = "https://getfuturefunded.com";
const support = "mailto:support@getfuturefunded.com";
const topics = [
  ["getting-started", "Getting started"],
  ["setup-pricing", "Setup & pricing"],
  ["payments-fees", "Payments & fees"],
  ["questions", "Frequently asked questions"],
  ["commercial-trust", "Platform infrastructure"]
];

function Crest() {
  return (
    <svg width="32" height="28" viewBox="0 0 100 75" aria-hidden="true">
      <path fill="currentColor" d="M47 1 9 18Q2 21 2 29V74H23V49L43 42V29L23 36V30L47 19Z" />
      <path fill="#9775D2" d="M53 1 91 18Q98 21 98 29V74H77V49L57 42V29L77 36V30L53 19Z" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function openResources(event) {
  const id = event?.currentTarget?.hash?.slice(1) || "questions";
  window.dispatchEvent(new CustomEvent("ff-commercial-resource", { detail: id }));
}

function ResourceBody({ active, faqKeys, request }) {
  if (!active) return null;

  if (active === "getting-started") {
    return (
      <>
        <h3>From your mission to your launch.</h3>
        <ol>
          <li>Discuss your organization, goals and requirements.</li>
          <li>Define branding, campaign content and giving options.</li>
          <li>Confirm organizer access, recipient, pricing, processing fees and payout arrangements.</li>
          <li>Review policies, approvals and readiness before publication.</li>
        </ol>
        <p>Pricing is confirmed during setup. No published price, launch timeline or payment activation is promised by this sample.</p>
        <button type="button" onClick={() => request("Setup and pricing")}>
          Discuss setup &amp; pricing
        </button>
      </>
    );
  }

  if (active === "setup-pricing") {
    return (
      <>
        <h3>Setup &amp; pricing</h3>
        <p>Discuss your organization’s requirements and confirm any setup, recurring and transaction charges before approval. Pricing is not yet published.</p>
        <button type="button" onClick={() => request("Setup and pricing")}>
          Discuss setup &amp; pricing
        </button>
      </>
    );
  }

  if (active === "payments-fees") {
    return (
      <>
        <h3>Payments &amp; fees</h3>
        <p>{questions[0][1]} Confirm payout timing, processing arrangements and refund requirements during setup.</p>
        <a href={site + "/refund-policy"} rel="noreferrer">
          Refund policy
        </a>
      </>
    );
  }

  if (active === "questions") {
    return (
      <>
        <h3>Frequently asked questions</h3>
        <div onKeyDown={faqKeys}>
          {questions.map(([q, a], i) => (
            <details key={q} id={`home-question-${i + 1}`}>
              <summary>{q}</summary>
              <p>{a}</p>
              {i === 2 && (
                <a href={site + "/privacy"} rel="noreferrer">
                  Read privacy information
                </a>
              )}
            </details>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <h3>Support &amp; documentation</h3>
      <p>Contact support for setup guidance, organizer access, payment questions and available documentation.</p>
      <a href={support}>Email platform support</a>
      <p>
        Live payment readiness, email delivery, permission enforcement, custom domains and tenant isolation must be verified for your organization. Enterprise SSO and automated provisioning are not established.
      </p>
      <div className={c.policies}>
        <a href={site + "/privacy"} rel="noreferrer">Privacy &amp; data</a>
        <a href={site + "/terms"} rel="noreferrer">Terms</a>
        <a href={site + "/refund-policy"} rel="noreferrer">Refund policy</a>
      </div>
    </>
  );
}

export function Partner44(props) {
  const hydrated = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const path = normalizePath(usePathname());
  if (hydrated && CLOSING_ROUTES.has(path)) return null;
  return <LegacyPartner44 {...props} />;
}

function LegacyPartner44({ request, faqKeys }) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    const reveal = event => {
      const id = event?.detail || window.location.hash.slice(1);
      const topic = topics.find(t => t[0] === (id === "trust" ? "commercial-trust" : id));
      if (topic || id === "r12-infrastructure") setActive(topic ? topic[0] : "questions");
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    window.addEventListener("ff-commercial-resource", reveal);
    return () => {
      window.removeEventListener("hashchange", reveal);
      window.removeEventListener("ff-commercial-resource", reveal);
    };
  }, []);

  return (
    <section id="r12-organizations" className={c.partner} data-commercial44="partner" aria-labelledby="partner44-title">
      <div className={c.kicker}>05 / PARTNER WITH FUTUREFUNDED</div>
      <div className={c.invitation}>
        <h2 id="partner44-title">
          Built by us.<em>Belonging to you.</em>
        </h2>
        <div>
          <p>Your organization. Your identity. A fundraising experience of your own.</p>
          <div className={c.actions}>
            <button id="r12-partners" className={c.primary} type="button" onClick={() => request("Early access")}>
              Request a walkthrough <Arrow />
            </button>
            <a className={c.setup} href="#setup-pricing" onClick={openResources}>
              Setup &amp; pricing <Arrow />
            </a>
          </div>
        </div>
      </div>
      <div id="r12-infrastructure" className={c.resources}>
        <div className={c.resourceNav} data-commercial-resource-nav="true">
          {topics.map(([id, label]) => (
            <button
              key={id}
              id={id}
              type="button"
              aria-expanded={active === id}
              aria-controls="commercial-resource-body"
              onClick={() => setActive(v => (v === id ? null : id))}
            >
              <span>{label}</span>
              <Arrow />
            </button>
          ))}
        </div>
        <div id="commercial-resource-body" hidden={!active} className={c.resourceBody}>
          <ResourceBody active={active} faqKeys={faqKeys} request={request} />
        </div>
      </div>
    </section>
  );
}

function LegacyFooter44({ edit, request, organizer, legacy = false, year = 2026 }) {
  return (
    <footer className={c.footer} data-commercial44="connect">
      <div className={c.footerGrid}>
        <div className={c.brand}>
          <a className={c.wordmark} href={legacy ? "#flagship" : "#top"} aria-label="FutureFunded home">
            <Crest />
            <span>FutureFunded</span>
          </a>
          <p>White-label fundraising infrastructure for organizations.</p>
          <a href={support}>support@getfuturefunded.com</a>
        </div>
        <nav aria-label="Platform footer">
          <h2>Platform</h2>
          <button type="button" onClick={() => edit("identity")}>Campaign Studio</button>
          {organizer ? (
            <button type="button" onClick={organizer}>Organizer Studio</button>
          ) : (
            <a href="#organizer-demo">Organizer Studio</a>
          )}
          <a href="#commercial-trust" onClick={openResources}>Platform infrastructure</a>
        </nav>
        <nav aria-label="Organizations footer">
          <h2>Organizations</h2>
          <a href="#community-experience">Explore campaigns</a>
          <a href="#community-experience">Organization solutions</a>
          <button type="button" onClick={() => request("Early access")}>Request a walkthrough</button>
        </nav>
        <nav aria-label="Resources footer">
          <h2>Resources</h2>
          <a href="#getting-started" onClick={openResources}>Getting started</a>
          <a href="#setup-pricing" onClick={openResources}>Setup &amp; pricing</a>
          <a href="#payments-fees" onClick={openResources}>Payments &amp; fees</a>
          <a href="#questions" onClick={openResources}>Frequently asked questions</a>
          <a href={support}>Platform support</a>
        </nav>
        <nav aria-label="Company footer">
          <h2>Company</h2>
          <a href={support}>Contact</a>
          <a href={site + "/organizer"} rel="noreferrer">Organizer sign in</a>
        </nav>
      </div>
      <div className={c.bottom}>
        <span>© {year} FutureFunded</span>
        <nav aria-label="Legal footer">
          <a href={site + "/privacy"} rel="noreferrer">Privacy</a>
          <a href={site + "/terms"} rel="noreferrer">Terms</a>
          <a href={site + "/refund-policy"} rel="noreferrer">Refund policy</a>
          <a href={legacy ? "#flagship" : "#top"}>Back to top ↑</a>
        </nav>
      </div>
    </footer>
  );
}

export function Footer44(props) {
  const hydrated = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const path = normalizePath(usePathname());
  if (!hydrated) return <LegacyFooter44 {...props} />;
  return CLOSING_ROUTES.has(path) ? <ClosingFooter {...props} path={path} /> : <LegacyFooter44 {...props} />;
}

function ClosingFooter({ edit, request, organizer, legacy = false, year = 2026, path }) {
  const [active, setActive] = useState(null);
  const panel = useRef(null);
  const trigger = useRef(null);

  const faqKeys = event => {
    const items = [...event.currentTarget.querySelectorAll("summary")];
    const i = items.indexOf(event.target);
    if (i < 0) return;
    let n;
    if (event.key === "ArrowDown") n = (i + 1) % items.length;
    else if (event.key === "ArrowUp") n = (i + items.length - 1) % items.length;
    else if (event.key === "Home") n = 0;
    else if (event.key === "End") n = items.length - 1;
    else return;
    event.preventDefault();
    items[n]?.focus();
  };

  function reveal(id) {
    if (id === "trust" || id === "r12-infrastructure") id = "commercial-trust";
    if (topics.some(t => t[0] === id)) setActive(id);
  }

  useEffect(() => {
    const hash = () => reveal(window.location.hash.slice(1));
    const custom = e => reveal(e.detail);
    hash();
    window.addEventListener("hashchange", hash);
    window.addEventListener("ff-commercial-resource", custom);
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("ff-commercial-resource", custom);
    };
  }, []);

  useEffect(() => {
    if (active) panel.current?.focus();
  }, [active]);

  function resource(e, id) {
    e.preventDefault();
    trigger.current = e.currentTarget;
    setActive(id);
    if (window.location.hash !== "#" + id) {
      window.history.replaceState(null, "", "#" + id);
    }
  }

  function close() {
    setActive(null);
    if (topics.some(t => "#" + t[0] === window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    requestAnimationFrame(() => trigger.current?.focus());
  }

  const link = (id, label) => (
    <a
      id={id}
      href={"#" + id}
      aria-controls="commercial-resource-body"
      aria-expanded={active === id}
      onClick={e => resource(e, id)}
    >
      {label}
    </a>
  );

  const isHome = path === "/";

  return (
    <footer
      className={`${c.footer} ${c.closing}`}
      data-commercial44="connect"
      data-closing45="true"
      data-r1151-footer={isHome ? "true" : undefined}
      id="r12-organizations"
    >
      {!isHome && (
        <div className={c.closingAction} id="r12-partners">
          <div className={c.onboarding}>
            <small>05 / PARTNER WITH FUTUREFUNDED</small>
            <h2>Built by us. Belonging to you.</h2>
            <p>A fundraising experience shaped around your organization.</p>
            <ol>
              <li>Define your brand</li>
              <li>Shape your campaign</li>
              <li>Prepare to launch</li>
            </ol>
          </div>
          <button type="button" data-closing-walkthrough onClick={() => request("Early access")}>
            Request a walkthrough <Arrow />
          </button>
        </div>
      )}

      {isHome ? (
        <>
          <div className={c.r6Top}>
            <span>06 / CONNECT</span>
            <a href={legacy ? "#flagship" : "#top"}>
              Back to top <span aria-hidden="true">↑</span>
            </a>
          </div>
          <div className={c.r6Grid}>
            <div className={c.brand}>
              <a className={c.wordmark} href={legacy ? "#flagship" : "#top"} aria-label="FutureFunded home">
                <Crest />
                <span>FutureFunded</span>
              </a>
              <p>White-label fundraising infrastructure for organizations.</p>
              <a className={c.r6Support} href={support}>
                Contact support <Arrow />
              </a>
            </div>
            <nav aria-label="Platform footer">
              <h2>Platform</h2>
              <button type="button" onClick={() => edit("identity")}>Campaign Studio</button>
              <a href="#community-experience">Explore campaigns</a>
            </nav>
            <nav aria-label="Organizations footer">
              <h2>Organizations</h2>
              <a href={site + "/organizer"} rel="noreferrer">Organizer sign in</a>
              {link("setup-pricing", "Setup & pricing")}
            </nav>
          </div>
          <div className={c.signatureWordmark} aria-hidden="true" data-r6r1-wordmark>
            FutureFunded
          </div>
        </>
      ) : (
        <div className={c.footerGrid}>
          <div className={c.brand}>
            <a className={c.wordmark} href={legacy ? "#flagship" : "#top"} aria-label="FutureFunded home">
              <Crest />
              <span>FutureFunded</span>
            </a>
            <p>White-label fundraising infrastructure for organizations.</p>
            <a href={support}>support@getfuturefunded.com</a>
          </div>
          <nav aria-label="Platform footer">
            <h2>Platform</h2>
            <button type="button" onClick={() => edit("identity")}>Campaign Studio</button>
            {organizer ? (
              <button type="button" onClick={organizer}>Organizer Studio</button>
            ) : (
              <a href="#organizer-demo">Organizer Studio</a>
            )}
            {link("commercial-trust", "Platform infrastructure")}
          </nav>
          <nav aria-label="Organizations footer">
            <h2>Organizations</h2>
            <a href="#community-experience">Explore campaigns</a>
            <a href="#community-experience">Organization solutions</a>
          </nav>
          <nav aria-label="Resources footer">
            <h2>Resources</h2>
            {topics.slice(0, 4).map(([id, label]) => (
              <span key={id}>{link(id, label)}</span>
            ))}
            <a href={support}>Platform support</a>
          </nav>
          <nav aria-label="Company footer">
            <h2>Company</h2>
            <a href={support}>Contact</a>
            <a href={site + "/organizer"} rel="noreferrer">Organizer sign in</a>
          </nav>
        </div>
      )}

      <div id="r12-infrastructure">
        <div
          ref={panel}
          tabIndex={-1}
          id="commercial-resource-body"
          hidden={!active}
          className={`${c.resourceBody} ${c.footerResource}`}
          onKeyDown={e => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
        >
          <button type="button" onClick={close}>Close resource ×</button>
          <ResourceBody active={active} faqKeys={faqKeys} request={request} />
        </div>
      </div>

      <div className={c.bottom}>
        <span>© {year} FutureFunded</span>
        <nav aria-label="Legal footer">
          <a href={site + "/privacy"} rel="noreferrer">Privacy</a>
          <a href={site + "/terms"} rel="noreferrer">Terms</a>
          <a href={site + "/refund-policy"} rel="noreferrer">Refund policy</a>
          {!isHome && <a href={legacy ? "#flagship" : "#top"}>Back to top ↑</a>}
        </nav>
      </div>
    </footer>
  );
}

