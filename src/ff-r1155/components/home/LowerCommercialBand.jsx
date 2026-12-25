"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import styles from "./LowerCommercialBand.module.css";

const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

const VERTICALS = [
  ["Schools & PTAs", "Campus-approved branding, classroom/activity funds, and transparent parent comms."],
  ["Nonprofits", "Dedicated program pages, donor storytelling, and repeatable campaign templates."],
  ["Faith & Ministries", "Community-first giving experiences with clear stewardship and event distribution."],
  ["Athletic Clubs", "Season funds, roster/travel impact tiers, and sponsor recognition—like Connect ATX Elite."],
  ["Civic & Public", "Accessible public initiatives with structured updates and shareable QR outreach."],
  ["Arts & Culture", "Editorial exhibitions, patron tiers, and journal updates without generic SaaS clutter."]
];

const CAPABILITY_PILLARS = [
  {
    key: "story",
    label: "Stories & Journal",
    outcome: "Publish campaign narratives, media coverage, and ongoing updates in one branded destination.",
    evidence: "Demonstrated in Connect ATX Elite story & photo archive."
  },
  {
    key: "giving",
    label: "Giving & Impact",
    outcome: "Pair suggested tiers and custom amounts with concrete funding priorities.",
    evidence: "Includes test-mode safeguards until live payment config is enabled."
  },
  {
    key: "partners",
    label: "Partnerships",
    outcome: "Structure sponsor tiers, logo placements, and custom or in-kind inquiries.",
    evidence: "Supports inquiry routing; CRM/webhook sync verified per deployment."
  },
  {
    key: "relay",
    label: "QR & Distribution",
    outcome: "Distribute branded links, downloadable QR codes, and supporter FAQs across print and digital.",
    evidence: "Verified across mobile and desktop viewports."
  }
];

const ARCHIVE_THUMBS = {
  "Schools & PTAs": { src: "/creative-archive/01eb1e300bb32726/ff-thumb.png", alt: "School and PTA campaign showcase" },
  "Nonprofits": { src: "/creative-archive/07a7c8b433f533fe/ff-thumb.png", alt: "Nonprofit storytelling layout" },
  "Faith & Ministries": { src: "/creative-archive/084797d34d1ea894/ff-thumb.png", alt: "Community giving page preview" },
  "Athletic Clubs": { src: "/creative-archive/0ac817406e150a2a/ff-thumb.png", alt: "Athletic club fundraising archive" },
  "Civic & Public": { src: "/creative-archive/1b7ec8384616b638/ff-thumb.png", alt: "Civic initiative showcase" },
  "Arts & Culture": { src: "/creative-archive/1b8e9caa2a2d5634/ff-thumb.png", alt: "Arts and culture exhibition frame" },
  story: { src: "/creative-archive/1c355866a0bf9278/ff-thumb.png", alt: "Stories and journal preview" },
  giving: { src: "/creative-archive/12bfac514a3b73b2/ff-thumb.png", alt: "Giving tiers and impact view" },
  partners: { src: "/creative-archive/1eb193973658723b/ff-thumb.png", alt: "Sponsor tiers and partnerships" },
  relay: { src: "/creative-archive/3bb55a6dd0d819e2/ff-thumb.png", alt: "QR and distribution toolkit" }
};

function LegacyBand({ onWalkthrough, onStudio }) {
  return (
    <div className={styles.wrap} data-ff-lower-redesign="r1149">
      <section className={styles.section} aria-labelledby="ff-ownership-title">
        <div className={styles.headerRow}>
          <div>
            <p className={styles.kicker}>White-Label Ownership</p>
            <h2 id="ff-ownership-title" className={styles.title}>
              Your brand at the center. Proven infrastructure underneath.
            </h2>
          </div>
          <p className={styles.lead}>
            Organizations own their visual identity, impact narrative, and supporter relationships—using
            Connect ATX Elite as real campaign evidence rather than a one-size template.
          </p>
        </div>

        <div className={styles.verticalGrid}>
          {VERTICALS.map(([name, desc]) => (
            <article key={name} className={styles.verticalCard}>
              {ARCHIVE_THUMBS[name] && (
                <div className={styles.thumbFrame}>
                  <img src={ARCHIVE_THUMBS[name].src} alt={ARCHIVE_THUMBS[name].alt} decoding="async" />
                </div>
              )}
              <h3>{name}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="ff-pillars-title">
        <div className={styles.headerRow}>
          <div>
            <p className={styles.kicker}>Capability Architecture</p>
            <h2 id="ff-pillars-title" className={styles.title}>
              Four connected workflows, reconciled to what ships.
            </h2>
          </div>
        </div>

        <div className={styles.pillarGrid}>
          {CAPABILITY_PILLARS.map(item => (
            <article key={item.key} className={styles.pillarCard}>
              {ARCHIVE_THUMBS[item.key] && (
                <div className={styles.thumbFrame}>
                  <img src={ARCHIVE_THUMBS[item.key].src} alt={ARCHIVE_THUMBS[item.key].alt} decoding="async" />
                </div>
              )}
              <h3>{item.label}</h3>
              <p>{item.outcome}</p>
              <small className={styles.evidence}>{item.evidence}</small>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.boundaryBanner} aria-label="Sandbox and readiness disclosure">
        <div>
          <strong>Sandboxed preview vs. production readiness</strong>
          <p>
            Embedded Organizer Studio views use sample ledgers and simulated actions. Live payments,
            role permissions, and organization data isolation are verified per tenant environment.
          </p>
        </div>
        <div className={styles.actions}>
          {onStudio && (
            <button type="button" className={styles.secondaryBtn} onClick={onStudio}>
              Open Campaign Studio
            </button>
          )}
          {onWalkthrough && (
            <button type="button" className={styles.primaryBtn} onClick={onWalkthrough}>
              Request a walkthrough
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

const pillars = [
  [
    "Brand & experience",
    "Distinctly your organization.",
    "A dedicated fundraising destination shaped around your mission.",
    [
      "Organization-specific and campus-approved branding",
      "Dedicated campaign and program pages",
      "Repeatable campaign templates",
      "Classroom, activity and season funds",
      "Community initiatives and cultural exhibitions"
    ]
  ],
  [
    "Fundraising & impact",
    "Make every gift meaningful.",
    "Connect contributions to tangible outcomes.",
    [
      "Suggested and custom contributions",
      "Campaign goals and financial progress",
      "Interactive impact categories",
      "Travel, equipment and program funding",
      "Community giving and stewardship"
    ]
  ],
  [
    "Partnerships",
    "Build lasting partnerships.",
    "Invite businesses, patrons and community partners to support your mission.",
    [
      "Structured sponsorship packages",
      "Sponsor logos and recognition",
      "Patron and partnership tiers",
      "Custom partnership inquiries",
      "In-kind support opportunities"
    ]
  ],
  [
    "Engagement & reach",
    "Keep your community connected.",
    "Extend your campaign through stories, communication and distribution.",
    [
      "Campaign Journal and organized updates",
      "Photography, media and editorial stories",
      "Transparent parent and supporter communications",
      "Branded links and downloadable QR codes",
      "Supporter FAQs and event outreach"
    ]
  ]
];

function Visual({ index }) {
  const media = "/media/connect-atx-elite/";

  return (
    <div className={`${styles.r1Visual} ${styles["r1Visual" + index]} ${styles.r2Visual}`}>
      {index === 0 ? (
        <div className={styles.r2Brands}>
          <div>
            <small>RIVERMERE SCHOOL · SAMPLE</small>
            <img src="/media/futurefunded/home/school.webp" alt="School community" loading="lazy" />
            <strong>Make room to learn.</strong>
          </div>
          <div>
            <small>JUNIPER ARTS · SAMPLE</small>
            <img src="/media/futurefunded/home/arts.webp" alt="Arts community" loading="lazy" />
            <strong>Open the studio.</strong>
          </div>
        </div>
      ) : index === 1 ? (
        <>
          <img className={styles.r1Photo} src={media + "needs/equipment.webp"} alt="Basketball equipment" loading="lazy" />
          <div className={styles.r2Impact}>
            <small>IMPACT · SAMPLE AMOUNTS</small>
            <strong>
              $150 <span>Gym time</span>
            </strong>
            <div className={styles.r2Amounts}>
              <span>$25</span>
              <span>$75</span>
              <span>$150</span>
            </div>
            <small>Practice · Travel · Equipment</small>
          </div>
        </>
      ) : index === 2 ? (
        <div className={styles.r2Partners}>
          <small>CONNECT ATX ELITE · INQUIRY TIERS</small>
          <strong className={styles.r3PartnerTitle}>Stand together.</strong>
          {[
            ["Season partner", "$1,500"],
            ["Community partner", "$750"],
            ["Supporting sponsor", "$300"]
          ].map(([label, amount]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{amount}</strong>
            </div>
          ))}
        </div>
      ) : (
        <>
          <img className={styles.r1Photo} src={media + "hero-team.webp"} alt="Connect ATX Elite team" loading="lazy" />
          <div className={styles.r2Journal}>
            <div>
              <small>SEASON JOURNAL</small>
              <strong>Every milestone.</strong>
              <span>Stories · Updates · Share</span>
            </div>
            <QRCodeSVG
              value="https://getfuturefunded.com/c/connect-atx-elite"
              size={64}
              marginSize={4}
              title="Connect ATX Elite campaign QR code"
            />
          </div>
        </>
      )}
    </div>
  );
}

export default function LowerCommercialBand({ onWalkthrough, onStudio }) {
  const hydrated = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const rawPathname = usePathname();
  const pathname = hydrated && rawPathname ? rawPathname.replace(/\/+$/, "") || "/" : "/";

  if (pathname !== "/") {
    return <LegacyBand onWalkthrough={onWalkthrough} onStudio={onStudio} />;
  }

  return (
    <section
      className={styles.r1}
      id="r12-partners"
      aria-labelledby="ff-ownership-title"
      data-ff-lower-redesign="r1151r5"
    >
      <header className={styles.r1Header}>
        <div>
          <p className={styles.kicker}>05 / White-label platform</p>
          <h2 id="ff-ownership-title">
            Your brand at the center.
            <br />
            <em>Connected technology underneath.</em>
          </h2>
        </div>
        <p>
          Dedicated fundraising experiences for schools, nonprofits, faith communities, athletic clubs, civic
          organizations and the arts.
        </p>
      </header>

      <div className={styles.r1Grid}>
        {pillars.map(([label, title, description, features], index) => (
          <article className={styles.r1Card} key={label}>
            <Visual index={index} />
            <div className={styles.r1Body}>
              <p className={styles.kicker}>
                0{index + 1} / {label}
              </p>
              <h3>{title}</h3>
              <p className={styles.r3Description}>{description}</p>
              <ul>
                {features.map(feature => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>

      <div className={styles.r1Foot}>
        <p>
          Illustrative design previews and sample sponsorship tiers. Live payments, permissions, data isolation and
          integration readiness require verification before launch.
        </p>
        <div className={styles.actions}>
          {onStudio && (
            <button type="button" className={styles.secondaryBtn} onClick={onStudio}>
              <span>Open Campaign Studio</span>
              <span className={styles.r5Arrow}>
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 18 18 6M7 6h11v11" />
                </svg>
              </span>
            </button>
          )}
          {onWalkthrough && (
            <button type="button" className={styles.primaryBtn} onClick={onWalkthrough}>
              <span>Request a walkthrough</span>
              <span className={styles.r5Arrow}>
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 18 18 6M7 6h11v11" />
                </svg>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

