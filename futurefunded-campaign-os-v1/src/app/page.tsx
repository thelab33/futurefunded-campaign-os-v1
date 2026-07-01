import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import styles from "./page.module.css";

const siteUrl = "https://getfuturefunded.com";
const liveCampaignHref = "/c/connect-atx-elite";

const productDescription =
  "FutureFunded gives teams, schools, clubs, nonprofits, and community organizers premium crowdfunding campaign pages, sponsor-ready packages, donor-grade checkout, QR/share tools, reporting, and launch workflows in one trusted platform.";

export const metadata: Metadata = {
  title: "FutureFunded | Community Fundraising Infrastructure",
  description: productDescription,
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: "FutureFunded | Community Fundraising Infrastructure",
    description:
      "Premium crowdfunding campaign pages, sponsor packages, donor checkout, QR/share tools, reporting, and launch workflows for teams, schools, clubs, nonprofits, and community programs.",
    url: siteUrl,
    siteName: "FutureFunded",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FutureFunded | Community Fundraising Infrastructure",
    description:
      "Launch credible fundraising campaigns with sponsor packages, donor checkout, share tools, reporting, and follow-up built in.",
  },
};

type IconName =
  | "target"
  | "gift"
  | "people"
  | "rocket"
  | "page"
  | "badge"
  | "share"
  | "shield"
  | "chart"
  | "phone"
  | "check"
  | "box"
  | "megaphone"
  | "bars"
  | "clock"
  | "image"
  | "heart"
  | "receipt"
  | "spark"
  | "building"
  | "lock"
  | "wallet";

type NavigationLink = {
  label: string;
  href: string;
};

type Outcome = {
  id: string;
  number: string;
  icon: IconName;
  title: string;
  text: string;
};

type ArchitectureCard = {
  id: string;
  icon: IconName;
  title: string;
  text: string;
};

type WorkflowStep = {
  id: string;
  step: string;
  icon: IconName;
  title: string;
  text: string;
};

type SponsorTier = {
  id: string;
  tier: string;
  price: string;
  title: string;
  points: string[];
  cta: string;
  ariaLabel: string;
};

type Surface = {
  id: string;
  icon: IconName;
  title: string;
  text: string;
};

type ProofStat = {
  id: string;
  icon: IconName;
  value: string;
  label: string;
};

type Faq = {
  id: string;
  question: string;
  answer: string;
};

type CommandCard = {
  id: string;
  icon: IconName;
  title: string;
  text: string;
};

const primaryNavigation: NavigationLink[] = [
  { label: "Platform", href: "#platform" },
  { label: "Campaigns", href: "#campaigns" },
  { label: "Sponsors", href: "#sponsors" },
  { label: "Workflow", href: "#workflow" },
  { label: "Live demo", href: liveCampaignHref },
];

const footerNavigation: NavigationLink[] = [
  { label: "Platform", href: "#platform" },
  { label: "Campaigns", href: "#campaigns" },
  { label: "Sponsors", href: "#sponsors" },
  { label: "Live example", href: liveCampaignHref },
  { label: "Contact", href: "#launch" },
];

const trustHighlights = [
  "Premium crowdfunding",
  "Sponsor-ready packages",
  "Donor-grade checkout",
];

const outcomes: Outcome[] = [
  {
    id: "premium-crowdfunding",
    number: "01",
    icon: "target",
    title: "Premium crowdfunding campaigns",
    text: "Branded public pages that explain the story, goal, impact, sponsor path, and giving flow without feeling improvised.",
  },
  {
    id: "sponsor-ready",
    number: "02",
    icon: "badge",
    title: "Sponsor-ready packages",
    text: "Local businesses get clear tiers, approval-friendly language, recognition, and a next step that feels credible.",
  },
  {
    id: "donor-grade",
    number: "03",
    icon: "lock",
    title: "Donor-grade checkout",
    text: "Supporters see a calm, mobile-first giving path with trust cues, receipts, and clear campaign context.",
  },
  {
    id: "operator-system",
    number: "04",
    icon: "bars",
    title: "Launch operating system",
    text: "Organizers get readiness checks, share tools, reporting, donation activity, sponsor follow-up, and safer handoff notes.",
  },
];

const architectureCards: ArchitectureCard[] = [
  {
    id: "story-engine",
    icon: "image",
    title: "Story, proof, and goal clarity before the button.",
    text: "Campaign pages package the why, what, who, and impact into a supporter-ready experience.",
  },
  {
    id: "crowdfunding-engine",
    icon: "heart",
    title: "Crowdfunding built in, without becoming generic.",
    text: "FutureFunded keeps the familiar fundraising motion while elevating trust, sponsor context, and reporting.",
  },
  {
    id: "sponsor-engine",
    icon: "building",
    title: "Sponsorship becomes a clear business offer.",
    text: "Tiers, recognition, local value, and approval language help partners understand the opportunity quickly.",
  },
  {
    id: "checkout-engine",
    icon: "wallet",
    title: "Donor checkout stays simple, secure, and connected.",
    text: "The giving path is framed by clear amounts, campaign context, receipt confidence, and mobile-first actions.",
  },
  {
    id: "sharing-engine",
    icon: "share",
    title: "Families, coaches, and organizers get polished share tools.",
    text: "QR cards, links, social copy, and campaign updates help supporters move the campaign without extra work.",
  },
  {
    id: "admin-engine",
    icon: "chart",
    title: "Operators can track readiness, activity, reporting, and follow-up.",
    text: "The platform grows into dashboards, ledgers, sponsor CRM, donor records, and white-label themes.",
  },
];

const workflow: WorkflowStep[] = [
  {
    id: "shape",
    step: "01",
    icon: "check",
    title: "Shape",
    text: "Turn the campaign goal, story, sponsor offer, and giving path into a clean launch plan.",
  },
  {
    id: "publish",
    step: "02",
    icon: "rocket",
    title: "Publish",
    text: "Launch a premium campaign page that donors, families, sponsors, and organizers can trust.",
  },
  {
    id: "activate",
    step: "03",
    icon: "megaphone",
    title: "Activate",
    text: "Move supporters through donation, sponsor, QR, and share flows without scattered links.",
  },
  {
    id: "operate",
    step: "04",
    icon: "bars",
    title: "Operate",
    text: "Track readiness, receipts, sponsor follow-up, campaign updates, and reporting in one system.",
  },
];

const sponsorTiers: SponsorTier[] = [
  {
    id: "community",
    tier: "Community",
    price: "$250+",
    title: "Local recognition for families, alumni, and small businesses.",
    points: ["Campaign recognition", "Sponsor-ready wording", "Simple follow-up path"],
    cta: "View sponsor flow",
    ariaLabel: "View Community sponsor flow",
  },
  {
    id: "featured",
    tier: "Featured",
    price: "$500+",
    title: "Higher-visibility sponsor placement with campaign context.",
    points: ["Featured sponsor card", "Campaign placement", "Share-ready recognition"],
    cta: "View sponsor flow",
    ariaLabel: "View Featured sponsor flow",
  },
  {
    id: "season",
    tier: "Season",
    price: "$1,000+",
    title: "Premium sponsor position for partners backing the full season.",
    points: ["Season-level placement", "Approval-friendly benefits", "Follow-up workflow"],
    cta: "View sponsor flow",
    ariaLabel: "View Season sponsor flow",
  },
];

const platformSurfaces: Surface[] = [
  {
    id: "campaign-page",
    icon: "page",
    title: "Campaign page",
    text: "The flagship public surface for crowdfunding, sponsor context, impact, and trust.",
  },
  {
    id: "sponsor-portal",
    icon: "badge",
    title: "Sponsor portal",
    text: "A business-ready path for packages, recognition, assets, receipts, and follow-up.",
  },
  {
    id: "donor-portal",
    icon: "receipt",
    title: "Donor portal",
    text: "A calm place for receipts, giving history, impact recaps, and repeat support.",
  },
  {
    id: "dashboard",
    icon: "chart",
    title: "Organizer dashboard",
    text: "Readiness, activity, ledger movement, sponsor pipeline, exports, and launch notes.",
  },
];

const proofStats: ProofStat[] = [
  {
    id: "one-system",
    icon: "box",
    value: "1 system",
    label: "Campaign, sponsor, donor, share, and admin flows.",
  },
  {
    id: "four-paths",
    icon: "target",
    value: "4 paths",
    label: "Donate, sponsor, share, and operate.",
  },
  {
    id: "mobile-first",
    icon: "phone",
    value: "44px+",
    label: "Mobile-first touch targets and clean responsive structure.",
  },
];

const faqs: Faq[] = [
  {
    id: "built-for",
    question: "Who is FutureFunded built for?",
    answer:
      "FutureFunded is built for youth teams, schools, clubs, nonprofits, booster groups, community programs, and local organizers that need a more credible fundraising system than a basic donation link.",
  },
  {
    id: "crowdfunding",
    question: "Is FutureFunded a crowdfunding platform?",
    answer:
      "Yes. Crowdfunding is the public campaign engine. The platform adds sponsor packages, QR/share tools, donor checkout, reporting, readiness checks, and follow-up workflows.",
  },
  {
    id: "sponsors",
    question: "Can sponsors use FutureFunded?",
    answer:
      "Yes. Sponsor tiers, recognition, approval-friendly language, and follow-up paths help local businesses understand and support a campaign quickly.",
  },
  {
    id: "campaign-separate",
    question: "Is each campaign page separate?",
    answer:
      "Yes. Each organization can have its own public campaign page while giving, sponsor, sharing, reporting, and operator workflows stay connected.",
  },
];

const commandCards: CommandCard[] = [
  {
    id: "public-page",
    icon: "page",
    title: "Campaign",
    text: "Story, goal, impact, proof, and giving path.",
  },
  {
    id: "sponsors",
    icon: "badge",
    title: "Sponsors",
    text: "Packages, benefits, recognition, and follow-up.",
  },
  {
    id: "donors",
    icon: "heart",
    title: "Donors",
    text: "Checkout, receipts, updates, and give-again flows.",
  },
  {
    id: "admin",
    icon: "chart",
    title: "Admin",
    text: "Readiness, ledger, reporting, and launch notes.",
  },
];

const iconPaths: Record<IconName, ReactNode> = {
  target: (
    <>
      <circle cx="12" cy="12" r="7.25" />
      <circle cx="12" cy="12" r="3.1" />
      <path d="M12 4.75V2.8M12 21.2v-1.95M19.25 12h1.95M2.8 12h1.95" />
    </>
  ),
  gift: (
    <>
      <path d="M4.5 10h15v9.5h-15z" />
      <path d="M3.7 7.2h16.6V10H3.7zM12 7.2v12.3" />
      <path d="M12 7.1c-1.9 0-3.9-.5-3.9-2.1 0-1 .8-1.8 1.8-1.8 1.5 0 2.1 1.6 2.1 3.9ZM12 7.1c1.9 0 3.9-.5 3.9-2.1 0-1-.8-1.8-1.8-1.8-1.5 0-2.1 1.6-2.1 3.9Z" />
    </>
  ),
  people: (
    <>
      <path d="M8.7 11.2a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2ZM15.7 10.5a2.55 2.55 0 1 0 0-5.1" />
      <path d="M3.8 19.2c.5-3.4 2.3-5.1 4.9-5.1s4.4 1.7 4.9 5.1M14.8 14.2c2.5.2 4.2 1.9 4.7 5" />
    </>
  ),
  rocket: (
    <>
      <path d="M13.1 4.2c2.5-.9 4.8-.7 6.7-.1.6 1.9.8 4.2-.1 6.7-1.1 3-3.8 5.4-8.1 7.2l-5.6-5.6c1.8-4.3 4.2-7 7.1-8.2Z" />
      <path d="m7.2 13.5-3.2.9 1.9-4.2M10.5 16.8l-.9 3.2 4.2-1.9M14.9 8.9h.01" />
    </>
  ),
  page: (
    <>
      <path d="M6.3 3.8h8.4l3 3v13.4H6.3z" />
      <path d="M14.7 3.8v3h3M8.8 11h6.4M8.8 14h6.4M8.8 17h4.2" />
    </>
  ),
  badge: (
    <>
      <path d="M12 3.6 18.9 7v5.3c0 4.1-2.5 6.8-6.9 8.1-4.4-1.3-6.9-4-6.9-8.1V7z" />
      <path d="m8.7 12.2 2.1 2.1 4.6-4.7" />
    </>
  ),
  share: (
    <>
      <path d="M8.4 12.6 15.8 8M8.4 11.4l7.4 4.6" />
      <circle cx="6.2" cy="12" r="2.4" />
      <circle cx="17.8" cy="6.7" r="2.4" />
      <circle cx="17.8" cy="17.3" r="2.4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.6 18.9 7v5.2c0 4-2.4 6.8-6.9 8.2-4.5-1.4-6.9-4.2-6.9-8.2V7z" />
      <path d="M9 12.2h6M12 9.2v6" />
    </>
  ),
  chart: (
    <>
      <path d="M4.8 18.7h14.4" />
      <path d="M6.2 16.1 10 12.3l3 2.5 5-6.2" />
      <path d="M17.9 8.6h-3.2M17.9 8.6v3.2" />
    </>
  ),
  phone: (
    <>
      <rect x="7.4" y="3.2" width="9.2" height="17.6" rx="2.1" />
      <path d="M10.6 6h2.8M11.4 18h1.2" />
    </>
  ),
  check: (
    <>
      <path d="M5.2 12.3 9.7 16.8 18.8 7.2" />
      <path d="M4.6 19.2h14.8" />
    </>
  ),
  box: (
    <>
      <path d="M5 8.2 12 4l7 4.2v7.6L12 20l-7-4.2z" />
      <path d="M5 8.2 12 12.4l7-4.2M12 12.4V20" />
    </>
  ),
  megaphone: (
    <>
      <path d="M4.5 13.8h3.3l8.9 3.4V6.8l-8.9 3.4H4.5z" />
      <path d="M7.8 13.8 9 19h2.8l-1.2-4.2M19 9.2c.7.7 1.1 1.7 1.1 2.8s-.4 2.1-1.1 2.8" />
    </>
  ),
  bars: (
    <>
      <path d="M5.2 19.2V13M12 19.2V7.8M18.8 19.2V4.8" />
      <path d="M3.8 19.2h16.4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.6v4.8l3 2" />
    </>
  ),
  image: (
    <>
      <rect x="4.2" y="5.3" width="15.6" height="13.4" rx="1.8" />
      <path d="m5.8 16 4.1-4.3 3.1 3 2-2.1 3.2 3.4" />
      <circle cx="9.1" cy="9.1" r="1.2" />
    </>
  ),
  heart: (
    <>
      <path d="M12 20.2s-7.2-4.4-7.2-10.1A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7.2 2.1c0 5.7-7.2 10.1-7.2 10.1Z" />
      <path d="M8.6 10.1c.2-1.1 1-1.8 2-1.8" />
    </>
  ),
  receipt: (
    <>
      <path d="M6.2 3.8h11.6v16.4l-1.8-1.1-1.8 1.1-1.8-1.1-1.8 1.1-1.8-1.1-1.8 1.1z" />
      <path d="M8.8 8h6.4M8.8 11.3h6.4M8.8 14.6h4.2" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3.8 13.9 10l6.1 2-6.1 2L12 20.2 10.1 14 4 12l6.1-2z" />
      <path d="M18.6 4.8v3.4M16.9 6.5h3.4M5.4 16v3M3.9 17.5h3" />
    </>
  ),
  building: (
    <>
      <path d="M5.5 20.2V5.1h9.2v15.1M14.7 9.1h3.8v11.1" />
      <path d="M8.1 8.1h.01M11.9 8.1h.01M8.1 11.7h.01M11.9 11.7h.01M8.1 15.3h.01M11.9 15.3h.01M4 20.2h16" />
    </>
  ),
  lock: (
    <>
      <rect x="5.5" y="10.2" width="13" height="9" rx="1.8" />
      <path d="M8.4 10.2V7.7a3.6 3.6 0 0 1 7.2 0v2.5M12 14.1v1.6" />
    </>
  ),
  wallet: (
    <>
      <path d="M4.6 7.3h14.8v11.4H4.6z" />
      <path d="M4.6 8.3 15.8 5.2c1.2-.3 2.1.5 2.1 1.7v.4M15.4 13h4v3h-4a1.5 1.5 0 0 1 0-3Z" />
    </>
  ),
};

const homepageJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "FutureFunded",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: siteUrl,
  description:
    "Community fundraising infrastructure with premium crowdfunding campaign pages, sponsor packages, donor checkout, QR/share tools, reporting, and launch workflows.",
  offers: {
    "@type": "Offer",
    category: "Fundraising software",
  },
  audience: {
    "@type": "Audience",
    audienceType:
      "Youth teams, schools, clubs, nonprofits, booster groups, sponsors, and community organizers",
  },
};

const homepageJsonLdString = JSON.stringify(homepageJsonLd).replace(/</g, "\\u003c");

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {iconPaths[name]}
    </svg>
  );
}

function SmartLink({
  href,
  children,
  className,
  ariaLabel,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  if (href.startsWith("/")) {
    return (
      <Link className={className} href={href} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }

  return (
    <a className={className} href={href} aria-label={ariaLabel}>
      {children}
    </a>
  );
}

function Header() {
  return (
    <header className={styles.header}>
      <Link className={styles.brand} href="/" aria-label="FutureFunded homepage">
        <span className={styles.brandMark} aria-hidden="true">
          FF
        </span>
        <span className={styles.brandText}>
          <strong>FutureFunded</strong>
          <span>Community fundraising infrastructure</span>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Primary navigation">
        {primaryNavigation.map((item) => (
          <SmartLink key={item.href} href={item.href}>
            {item.label}
          </SmartLink>
        ))}
      </nav>

      <div className={styles.headerActions}>
        <a href="#launch">Plan launch</a>
        <Link className={styles.headerCta} href={liveCampaignHref}>
          View campaign
        </Link>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className={styles.hero} id="platform" aria-labelledby="homepage-hero-title">
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>Community fundraising infrastructure</p>
        <h1 id="homepage-hero-title">
          Premium crowdfunding campaigns with the operating system built in.
        </h1>
        <p className={styles.heroLead}>
          FutureFunded gives teams, schools, clubs, nonprofits, and local organizers a trusted
          system for campaign pages, sponsor packages, donor checkout, QR/share tools, reporting,
          and launch workflows.
        </p>

        <div className={styles.heroActions} aria-label="Primary homepage actions">
          <Link className={styles.primaryCta} href={liveCampaignHref}>
            View live campaign
          </Link>
          <a className={styles.secondaryCta} href="#campaigns">
            See the platform
          </a>
          <a className={styles.textCta} href="#launch">
            Plan your launch
          </a>
        </div>

        <div className={styles.trustStrip} aria-label="Platform trust highlights">
          {trustHighlights.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>

      <CommandCenter />
    </section>
  );
}

function CommandCenter() {
  return (
    <aside className={styles.commandCenter} aria-labelledby="command-title">
      <div className={styles.commandGlow} aria-hidden="true" />
      <div className={styles.commandHeader}>
        <span>Atlas operating layer</span>
        <strong>Launch-ready</strong>
      </div>

      <h2 id="command-title">One system for campaign pages, sponsors, donors, sharing, and follow-up.</h2>

      <div className={styles.readiness} aria-label="Launch system readiness is 99 percent">
        <div>
          <span>System readiness</span>
          <strong>99%</strong>
        </div>
        <i aria-hidden="true" />
      </div>

      <div className={styles.commandTabs} aria-label="Operating layer areas">
        <span>Campaign</span>
        <span>Sponsor</span>
        <span>Donor</span>
        <span>Admin</span>
      </div>

      <div className={styles.commandGrid} role="list" aria-label="Operating layer preview cards">
        {commandCards.map((card) => (
          <div key={card.id} role="listitem">
            <em aria-hidden="true">
              <Icon name={card.icon} />
            </em>
            <strong>{card.title}</strong>
            <span>{card.text}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}

function OutcomeSection() {
  return (
    <section className={styles.outcomeGrid} aria-label="Platform outcomes">
      {outcomes.map((card) => (
        <article key={card.id} className={styles.outcomeCard}>
          <div className={styles.outcomeTop}>
            <span className={styles.outcomeBadge}>
              <b>{card.number.slice(1)}</b>
              {card.number}
            </span>
            <i className={styles.outcomeIcon} aria-hidden="true">
              <Icon name={card.icon} />
            </i>
          </div>
          <h2>{card.title}</h2>
          <p>{card.text}</p>
        </article>
      ))}
    </section>
  );
}

function WhySection() {
  return (
    <section className={styles.why} aria-labelledby="why-title">
      <p className={styles.sectionKicker}>Why this exists</p>
      <h2 id="why-title">Fundraising loses trust when it feels scattered.</h2>
      <p>
        A regular crowdfunding page can collect donations. FutureFunded turns the whole launch into
        software: story, sponsor offer, donor checkout, sharing, reporting, and follow-up.
      </p>
    </section>
  );
}

function ArchitectureSection() {
  return (
    <section className={styles.architecture} id="campaigns" aria-labelledby="architecture-title">
      <article className={styles.architectureLead}>
        <p>Platform architecture</p>
        <h2 id="architecture-title">
          Crowdfunding is the campaign engine. The platform is the operating system.
        </h2>
        <div className={styles.architectureList} aria-label="Core platform layers">
          <span>
            <Icon name="page" /> Premium campaign pages: story, goal, proof, impact, giving path
          </span>
          <span>
            <Icon name="badge" /> Sponsor systems: tiers, recognition, local value, approval copy
          </span>
          <span>
            <Icon name="chart" /> Operator workflow: readiness, ledger, reporting, follow-up
          </span>
        </div>
      </article>

      <div className={styles.architectureGrid} role="list" aria-label="Platform architecture cards">
        {architectureCards.map((card) => (
          <article key={card.id} role="listitem">
            <span className={styles.architectureIcon} aria-hidden="true">
              <Icon name={card.icon} />
            </span>
            <h3>{card.title}</h3>
            <p>{card.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function LiveCampaignSurface() {
  return (
    <section className={styles.liveSurface} aria-labelledby="live-surface-title">
      <div className={styles.previewCopy}>
        <p className={styles.sectionKicker}>Live campaign surface</p>
        <h2 id="live-surface-title">The public campaign becomes the flagship product surface.</h2>
        <p>
          Families need a clear story. Sponsors need a credible package. Donors need confidence.
          Organizers need a page they can share without explaining around it.
        </p>
        <Link className={styles.primaryCta} href={liveCampaignHref}>
          Open live campaign
        </Link>
      </div>

      <div className={styles.livePreview} aria-label="Live campaign preview card">
        <div className={styles.previewFrame}>
          <div className={styles.pulseCard}>
            <span>Live season pulse</span>
            <strong>Families are helping close the gap.</strong>
            <p>
              The fund is already covering pieces of the season. The next wave helps protect the
              schedule so athletes can show up prepared, supported, and focused.
            </p>
            <div className={styles.pulseStats} aria-label="Campaign progress">
              <span>
                <b>$11,850</b> raised so far
              </span>
              <span>
                <b>$8,150</b> still needed
              </span>
              <span>
                <b>59%</b> funded
              </span>
            </div>
            <i className={styles.previewProgress} aria-hidden="true" />
          </div>

          <div className={styles.previewMedia}>
            <span>Connect ATX Elite</span>
            <strong>Season support campaign</strong>
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkflowSection() {
  return (
    <section className={styles.workflow} id="workflow" aria-labelledby="workflow-title">
      <p className={styles.darkKicker}>Launch workflow</p>
      <h2 id="workflow-title">From rough fundraiser to public-ready launch system.</h2>
      <div className={styles.workflowGrid} role="list" aria-label="Launch workflow steps">
        {workflow.map((item) => (
          <article key={item.id} role="listitem">
            <span>{item.step}</span>
            <i className={styles.workflowIcon} aria-hidden="true">
              <Icon name={item.icon} />
            </i>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function SponsorMarketplace() {
  return (
    <section className={styles.sponsors} id="sponsors" aria-labelledby="sponsors-title">
      <div className={styles.sponsorIntro}>
        <p className={styles.sectionKicker}>Sponsor marketplace</p>
        <h2 id="sponsors-title">Turn sponsorship into a package businesses can approve.</h2>
        <p>
          FutureFunded separates sponsor intent from donor intent. Businesses get clear tiers,
          recognition, and local context instead of a vague “please donate” ask.
        </p>
      </div>

      <div className={styles.tierGrid} role="list" aria-label="Sponsor tiers">
        {sponsorTiers.map((tier) => (
          <article key={tier.id} className={styles.tierCard} role="listitem">
            <span>{tier.tier}</span>
            <strong>{tier.price}</strong>
            <h3>{tier.title}</h3>
            <ul>
              {tier.points.map((point) => (
                <li key={`${tier.id}-${point}`}>{point}</li>
              ))}
            </ul>
            <Link href={liveCampaignHref} aria-label={tier.ariaLabel}>
              {tier.cta}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function ProductSurfaces() {
  return (
    <section className={styles.architecture} aria-labelledby="surface-map-title">
      <article className={styles.architectureLead}>
        <p>Product surfaces</p>
        <h2 id="surface-map-title">Built to grow beyond one campaign page.</h2>
        <div className={styles.architectureList} aria-label="FutureFunded surface strategy">
          <span>
            <Icon name="spark" /> Homepage sells the platform as real fundraising software
          </span>
          <span>
            <Icon name="heart" /> Campaign pages convert donors, sponsors, and family shares
          </span>
          <span>
            <Icon name="shield" /> Portals and dashboards build trust after launch
          </span>
        </div>
      </article>

      <div className={styles.architectureGrid} role="list" aria-label="FutureFunded product surfaces">
        {platformSurfaces.map((surface) => (
          <article key={surface.id} role="listitem">
            <span className={styles.architectureIcon} aria-hidden="true">
              <Icon name={surface.icon} />
            </span>
            <h3>{surface.title}</h3>
            <p>{surface.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function LaunchSystem() {
  return (
    <section className={styles.launchSystem} id="launch" aria-labelledby="launch-title">
      <article className={styles.walkthrough}>
        <p>Launch intake</p>
        <h2 id="launch-title">Bring the campaign. FutureFunded turns it into a launch-ready system.</h2>
        <span>
          Start with the organization, goal, support needs, and sponsor path. The platform packages
          the page, giving flow, share tools, sponsor offer, and operator checklist.
        </span>
        <div className={styles.walkthroughActions} aria-label="Launch walkthrough actions">
          <Link className={styles.primaryCta} href={liveCampaignHref}>
            View campaign
          </Link>
          <a className={styles.darkButton} href="#sponsors">
            Discuss sponsors
          </a>
        </div>
      </article>

      <form
        className={styles.intakeCard}
        aria-labelledby="intake-title"
        action="mailto:hello@getfuturefunded.com"
        method="post"
        encType="text/plain"
      >
        <p className={styles.sectionKicker}>Plan a launch</p>
        <h2 id="intake-title">Tell us what you are raising for.</h2>

        <div className={styles.formGrid}>
          <label htmlFor="launch-name">
            Name
            <input
              id="launch-name"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              required
            />
          </label>

          <label htmlFor="launch-email">
            Email
            <input
              id="launch-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>

          <label htmlFor="launch-organization">
            Organization
            <input
              id="launch-organization"
              name="organization"
              autoComplete="organization"
              placeholder="Team, school, club, nonprofit"
              required
            />
          </label>

          <label htmlFor="launch-timeline">
            Launch timeline
            <select id="launch-timeline" name="timeline" defaultValue="" required>
              <option value="" disabled>
                Select one
              </option>
              <option value="this-week">This week</option>
              <option value="this-month">This month</option>
              <option value="exploring">Exploring options</option>
            </select>
          </label>
        </div>

        <label htmlFor="launch-goal">
          What are you trying to fund?
          <textarea
            id="launch-goal"
            name="goal"
            rows={4}
            placeholder="Share the campaign goal, sponsor needs, launch date, or organization type."
          />
        </label>

        <button type="submit" aria-describedby="intake-title">
          Start launch plan
        </button>
      </form>
    </section>
  );
}

function ProofBand() {
  return (
    <section className={styles.proofBand} aria-label="Platform proof metrics">
      {proofStats.map((item) => (
        <article key={item.id}>
          <strong>
            <Icon name={item.icon} /> {item.value}
          </strong>
          <span>{item.label}</span>
        </article>
      ))}
    </section>
  );
}

function FaqSection() {
  return (
    <section className={styles.faq} aria-labelledby="faq-title">
      <p className={styles.sectionKicker}>Buyer confidence</p>
      <h2 id="faq-title">Questions serious organizers ask before choosing a fundraising platform.</h2>
      <div>
        {faqs.map((faq) => (
          <details key={faq.id}>
            <summary>{faq.question}</summary>
            <p>{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className={styles.finalCta} aria-labelledby="final-cta-title">
      <div>
        <p>Launch with trust</p>
        <h2 id="final-cta-title">Launch campaigns with product-level credibility.</h2>
        <span>
          FutureFunded helps organizers replace scattered links with a campaign experience families,
          sponsors, donors, and administrators can trust instantly.
        </span>
      </div>
      <div aria-label="Final homepage actions">
        <Link className={styles.primaryCta} href={liveCampaignHref}>
          View campaign
        </Link>
        <a className={styles.darkButton} href="#launch">
          Plan launch
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className={styles.footer}>
      <strong>FutureFunded</strong>
      <span>
        Community fundraising infrastructure with premium crowdfunding campaign pages, sponsor-ready
        packages, donor checkout, QR/share tools, reporting, and launch workflows.
      </span>
      <nav aria-label="Footer navigation">
        {footerNavigation.map((item) => (
          <SmartLink key={`${item.label}-${item.href}`} href={item.href}>
            {item.label}
          </SmartLink>
        ))}
      </nav>
    </footer>
  );
}

export default function Home() {
  return (
    <main
      id="main-content"
      className={styles.page}
      data-ff-homepage-v16i="true"
      data-ff-homepage-source-v17h="true"
      data-ff-homepage-source-v17o="true"
      data-ff-homepage-source-v17s="true"
      data-ff-homepage-source-v18m="atlas-platform"
      data-ff-homepage-source-v23a="community-fundraising-infrastructure"
      data-ff-homepage-source-v17-template="atlas-semantic-homepage"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: homepageJsonLdString }}
      />

      <a className={styles.skipLink} href="#homepage-hero-title">
        Skip to content
      </a>

      <Header />
      <Hero />
      <OutcomeSection />
      <WhySection />
      <ArchitectureSection />
      <LiveCampaignSurface />
      <WorkflowSection />
      <SponsorMarketplace />
      <ProductSurfaces />
      <LaunchSystem />
      <ProofBand />
      <FaqSection />
      <FinalCta />
      <Footer />
    </main>
  );
}
