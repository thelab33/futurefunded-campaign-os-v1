/* =========================================================
   FutureFunded Campaign OS — Official CampaignOS V1.1
   Drop-in replacement for src/components/campaign/CampaignOS.tsx

   Purpose:
   - One canonical campaign page structure.
   - One selector family for the CSS authority.
   - No external ledger/proof widgets or legacy hero/gallery naming.
   - Checkout/share/sponsor behavior stays delegated to CampaignActions.tsx.
   - Hero/topbar DOM is explicit, stable, and production-safe.
   ========================================================= */

import type { CSSProperties } from "react";
import type { Campaign } from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";
import {
  CampaignUIProvider,
  GiveButton,
  MobileDonateDock,
  ShareCampaignButton,
  SponsorButton,
} from "./CampaignActions";

const defaultGiveAmountCents = 5_000;
const maxMediaAssets = 7;

type CampaignOSProps = {
  campaign: Campaign;
};

type ProgressStyle = CSSProperties & {
  "--ff-progress": string;
};

type MediaAsset = {
  id: string;
  kind: "image" | "video";
  src: string;
  poster?: string;
  fallbackSrc?: string;
  alt: string;
  title: string;
  caption: string;
};

type SupportRow = {
  id: string;
  initials: string;
  name: string;
  note: string;
  amountCents: number;
  time: string;
};

type ProofCard = {
  eyebrow: string;
  title: string;
  text: string;
  icon: string;
};

type ProgramSignal = {
  title: string;
  text: string;
  icon: string;
};

const fallbackMediaAssets: MediaAsset[] = [
  {
    id: "hero-team",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/hero-team.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/campaign-illustration.svg",
    alt: "Connect ATX Elite team standing together after a game.",
    title: "7th Grade Gold",
    caption: "Live season status",
  },
  {
    id: "6th-grade-gold",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/6th-grade-gold.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/6th-grade-gold.svg",
    alt: "6th Grade Gold team campaign photo.",
    title: "6th Grade Gold",
    caption: "Team support",
  },
  {
    id: "7th-grade-gold",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/7th-grade-gold.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/7th-grade-gold.svg",
    alt: "7th Grade Gold team campaign photo.",
    title: "7th Grade Gold",
    caption: "Team support",
  },
  {
    id: "7th-grade-black",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/7th-grade-black.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/7th-grade-black.svg",
    alt: "7th Grade Black team campaign photo.",
    title: "7th Grade Black",
    caption: "Team support",
  },
  {
    id: "8th-grade-black",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/8th-grade-black.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/8th-grade-black.svg",
    alt: "8th Grade Black team campaign photo.",
    title: "8th Grade Black",
    caption: "Team support",
  },
  {
    id: "8th-grade-gold",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/8th-grade-gold.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/8th-grade-gold.svg",
    alt: "8th Grade Gold team campaign photo.",
    title: "8th Grade Gold",
    caption: "Team support",
  },
  {
    id: "season-story",
    kind: "image",
    src: "/images/campaign/connect-atx-elite/season-story.jpg",
    fallbackSrc: "/images/campaign/connect-atx-elite/media-sponsors.svg",
    alt: "Connect ATX Elite athletes and coaches after a tournament.",
    title: "Season story",
    caption: "Program proof",
  },
];

const trustSignals = [
  {
    icon: "shield",
    label: "Secure checkout",
    detail: "Stripe-powered giving with protected payment flow.",
  },
  {
    icon: "ledger",
    label: "Verified support ledger",
    detail: "Every gift is organized and tied to campaign progress.",
  },
  {
    icon: "sponsor",
    label: "Sponsor-ready packages",
    detail: "Clear sponsor paths for local businesses and families.",
  },
  {
    icon: "mobile",
    label: "Mobile share tools",
    detail: "QR, copy, text, and fast sharing for supporters.",
  },
];

const proofCards: ProofCard[] = [
  {
    eyebrow: "Verified funding picture",
    title: "Real photos, real updates, real season context.",
    text: "Donors see progress, need, sponsors, and recent support in one clean campaign view.",
    icon: "camera",
  },
  {
    eyebrow: "Contribution clarity",
    title: "Every contribution maps to the season.",
    text: "Support is framed around gym access, travel, meals, gear, tournament fees, and family relief.",
    icon: "check",
  },
  {
    eyebrow: "Sponsor lane",
    title: "Local businesses get a clear path to help.",
    text: "Sponsor packages are presented like a premium pricing surface with reviewed recognition.",
    icon: "building",
  },
];

const programSignals: ProgramSignal[] = [
  {
    title: "Player development",
    text: "Focused training on and off the court.",
    icon: "growth",
  },
  {
    title: "Team culture",
    text: "Building leaders, not just athletes.",
    icon: "team",
  },
  {
    title: "Competition",
    text: "High-level events and showcase play.",
    icon: "trophy",
  },
  {
    title: "Community",
    text: "Rooted in Austin. Driven by families.",
    icon: "heart",
  },
];

const fallbackSupportRows: SupportRow[] = [
  {
    id: "support-1",
    initials: "AF",
    name: "ATX family",
    note: "Helping keep athletes equipped for the season.",
    amountCents: 5_000,
    time: "recent",
  },
  {
    id: "support-2",
    initials: "CS",
    name: "Community sponsor",
    note: "Supporting road weekends, meals, and tournament logistics.",
    amountCents: 25_000,
    time: "recent",
  },
  {
    id: "support-3",
    initials: "PS",
    name: "Program supporter",
    note: "Backing practice access and court time.",
    amountCents: 10_000,
    time: "recent",
  },
];

function clampPercent(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

function progressStyleFor(campaign: Campaign): ProgressStyle {
  return {
    "--ff-progress": `${clampPercent(campaign.progress)}%`,
  };
}

function publicUrlLabelFor(publicUrl: string) {
  return publicUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function initialsFor(value: string) {
  const words = value
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) {
    return "FF";
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function stringFrom(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function numberFrom(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^0-9.-]/g, ""));

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function firstString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = stringFrom(record[key]);

    if (value) {
      return value;
    }
  }

  return undefined;
}

function firstNumber(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = numberFrom(record[key]);

    if (typeof value === "number") {
      return value;
    }
  }

  return undefined;
}

function isVideoSource(src: string, explicitType?: string) {
  const type = explicitType?.toLowerCase() ?? "";
  return type.includes("video") || /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(src);
}

function assetFromRecord(record: Record<string, unknown>, index: number): MediaAsset | null {
  const src = firstString(record, [
    "src",
    "url",
    "href",
    "image",
    "imageUrl",
    "assetUrl",
    "mediaUrl",
    "photo",
    "photoUrl",
    "poster",
  ]);

  if (!src) {
    return null;
  }

  const title =
    firstString(record, ["title", "label", "name", "headline"]) ??
    (index === 0 ? "Program feature" : `Program proof ${index + 1}`);

  const caption =
    firstString(record, ["caption", "description", "text", "subhead"]) ??
    "Season proof from the campaign.";

  const alt = firstString(record, ["alt", "altText", "ariaLabel"]) ?? `${title} — ${caption}`;
  const explicitType = firstString(record, ["type", "kind", "mimeType"]);

  return {
    id: firstString(record, ["id", "key", "slug"]) ?? `${index}-${src}`,
    kind: isVideoSource(src, explicitType) ? "video" : "image",
    src,
    poster: firstString(record, ["poster", "posterUrl", "thumbnail", "thumbnailUrl"]),
    fallbackSrc: firstString(record, [
      "fallbackSrc",
      "fallback",
      "fallbackUrl",
      "placeholder",
      "placeholderUrl",
    ]),
    alt,
    title,
    caption,
  };
}

function mediaCandidatesFrom(campaign: Campaign) {
  const raw = (campaign as { media?: unknown }).media;
  const candidates: unknown[] = [];

  if (Array.isArray(raw)) {
    candidates.push(...raw);
    return candidates;
  }

  const record = asRecord(raw);

  if (!record) {
    return candidates;
  }

  candidates.push(record);

  for (const key of [
    "hero",
    "cover",
    "primary",
    "feature",
    "team",
    "poster",
    "story",
    "items",
    "assets",
    "photos",
    "images",
    "gallery",
    "videos",
  ]) {
    const value = record[key];

    if (Array.isArray(value)) {
      candidates.push(...value);
    } else if (value) {
      candidates.push(value);
    }
  }

  return candidates;
}

function mediaAssetsFor(campaign: Campaign) {
  const seen = new Set<string>();
  const assets: MediaAsset[] = [];

  for (const candidate of mediaCandidatesFrom(campaign)) {
    const record = asRecord(candidate);

    if (!record) {
      continue;
    }

    const asset = assetFromRecord(record, assets.length);

    if (!asset || seen.has(asset.src)) {
      continue;
    }

    seen.add(asset.src);
    assets.push(asset);
  }

  for (const fallback of fallbackMediaAssets) {
    if (!seen.has(fallback.src)) {
      seen.add(fallback.src);
      assets.push(fallback);
    }
  }

  return assets.slice(0, maxMediaAssets);
}

function metricItemsFor(campaign: Campaign) {
  return [
    {
      icon: "donate",
      value: formatMoney(campaign.raisedCents, true),
      label: "Raised",
    },
    {
      icon: "need",
      value: formatMoney(campaign.stillNeededCents, true),
      label: "Still needed",
    },
    {
      icon: "families",
      value: String(campaign.supporters),
      label: "Families backing",
    },
    {
      icon: "chart",
      value: `${clampPercent(campaign.progress)}%`,
      label: "Funded",
    },
  ];
}

function impactDetailFor(item: unknown) {
  const record = asRecord(item);

  return (
    firstString(record ?? {}, ["description", "text", "detail", "copy", "caption"]) ??
    "Helps cover a real season need."
  );
}

function sponsorAmountFor(tier: unknown) {
  const record = asRecord(tier);
  const value = record?.amountCents;

  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function sponsorDescriptionFor(tier: unknown) {
  const record = asRecord(tier);

  return (
    firstString(record ?? {}, ["description", "text", "detail", "copy"]) ??
    "A clear sponsor path with recognition and campaign follow-up."
  );
}

function supportRowsFor(campaign: Campaign): SupportRow[] {
  const record = asRecord(campaign);
  const possibleLists = [
    record?.recentSupport,
    record?.recentDonations,
    record?.donations,
    record?.ledger,
    record?.supportersList,
    record?.supportLedger,
  ];

  const rawRows = possibleLists.find(Array.isArray) as unknown[] | undefined;

  if (!rawRows?.length) {
    return fallbackSupportRows;
  }

  const rows = rawRows
    .map((item, index): SupportRow | null => {
      const row = asRecord(item);

      if (!row) {
        return null;
      }

      const name =
        firstString(row, ["name", "donorName", "supporter", "displayName", "family", "business"]) ??
        "Anonymous supporter";

      const note =
        firstString(row, ["note", "message", "comment", "description", "memo"]) ??
        "Season support";

      const amountCents =
        firstNumber(row, ["amountCents", "amount_cents", "cents"]) ??
        Math.round((firstNumber(row, ["amount", "amountDollars", "value"]) ?? 50) * 100);

      return {
        id: firstString(row, ["id", "key", "slug"]) ?? `support-${index}`,
        initials: firstString(row, ["initials"]) ?? initialsFor(name),
        name,
        note,
        amountCents,
        time: firstString(row, ["time", "timeAgo", "createdAgo", "createdAtLabel"]) ?? "recent",
      };
    })
    .filter((item): item is SupportRow => Boolean(item))
    .slice(0, 5);

  return rows.length ? rows : fallbackSupportRows;
}

function Icon({ name }: { name: string }) {
  return <span className={`ffIcon ffIcon--${name}`} aria-hidden="true" />;
}

export function CampaignOS({ campaign }: CampaignOSProps) {
  const progressStyle = progressStyleFor(campaign);
  const mediaAssets = mediaAssetsFor(campaign);

  return (
    <CampaignUIProvider campaign={campaign}>
      <div
        className="ffPage"
        data-ff-campaign-os="official-v1-1"
        data-ff-campaign-os-version="1.1.0"
      >
        <CampaignTopbar campaign={campaign} />

        <main className="ffMain" data-ff-campaign-main="official">
          <CampaignHero campaign={campaign} mediaAssets={mediaAssets} progressStyle={progressStyle} />
          <HeroMetricsBar campaign={campaign} progressStyle={progressStyle} />
          <TrustStrip />
          <GivingSection campaign={campaign} progressStyle={progressStyle} />
          <ProofSection />
          <LedgerSection campaign={campaign} progressStyle={progressStyle} />
          <StorySection campaign={campaign} mediaAssets={mediaAssets} progressStyle={progressStyle} />
          <SponsorSection campaign={campaign} />
          <ShareSection campaign={campaign} />
          <FaqSection campaign={campaign} />
        </main>

        <CampaignFooter campaign={campaign} />
        <MobileDonateDock />
      </div>
    </CampaignUIProvider>
  );
}

function CampaignTopbar({ campaign }: CampaignOSProps) {
  return (
    <header className="ffTopbar" data-ff-campaign-topbar>
      <div className="ffTopbar__inner ffShell">
        <a className="ffBrand" href={`/c/${campaign.slug}`} aria-label={`${campaign.teamName} campaign home`}>
          <span className="ffBrand__mark" aria-hidden="true">
            FF
          </span>
          <strong>
            {campaign.teamName}
            <small>{campaign.location}</small>
          </strong>
        </a>

        <nav className="ffNav" aria-label="Campaign sections">
          <a href="#give">Give</a>
          <a href="#impact">Impact</a>
          <a href="#sponsors">Sponsors</a>
          <a href="#story">Updates</a>
          <a href="#faq">About</a>
        </nav>

        <div className="ffTopbar__actions" aria-label="Campaign quick actions">
          <span className="ffSecureMini">Secure checkout</span>
          <GiveButton
            label="Give securely"
            amountCents={defaultGiveAmountCents}
            className="ffBtn ffBtn--primary ffBtn--sm"
          />
        </div>
      </div>
    </header>
  );
}

function CampaignHero({
  campaign,
  mediaAssets,
  progressStyle,
}: CampaignOSProps & {
  mediaAssets: MediaAsset[];
  progressStyle: ProgressStyle;
}) {
  const heroAsset = mediaAssets[0];

  return (
    <section className="ffV9Hero ffShell" aria-labelledby="hero-title">
      <div className="ffV9Hero__halo" aria-hidden="true" />

      <div className="ffV9Hero__grid">
        <div className="ffV9Hero__copy">
          <div className="ffV9Hero__proofRow" aria-label="Campaign verification badges">
            <span>Verified season campaign</span>
            <span>Stripe checkout ready</span>
            <span>FutureFunded OS</span>
          </div>

          <p className="ffV9Hero__eyebrow">Premium youth sports fundraising</p>

          <h1 id="hero-title">
            {campaign.title}
            <span>{campaign.accentTitle}</span>
          </h1>

          <p className="ffV9Hero__lede">{campaign.description}</p>

          <div className="ffV9Hero__actions" aria-label="Primary campaign actions">
            <GiveButton
              label="Give securely"
              amountCents={defaultGiveAmountCents}
              className="ffBtn ffBtn--primary ffBtn--lg"
            />
            <ShareCampaignButton label="Share campaign" className="ffBtn ffBtn--white ffBtn--lg" />
          </div>

          <div className="ffV9Hero__miniStats" aria-label="Campaign progress summary">
            <span>
              <strong>{formatMoney(campaign.raisedCents, true)}</strong>
              Raised
            </span>
            <span>
              <strong>{formatMoney(campaign.stillNeededCents, true)}</strong>
              Still needed
            </span>
            <span>
              <strong>{clampPercent(campaign.progress)}%</strong>
              Funded
            </span>
          </div>
        </div>

        <figure className="ffV9Hero__media" aria-label="Campaign media preview">
          {heroAsset ? <MediaAssetView asset={heroAsset} priority /> : <MediaFallback title={campaign.teamName} />}
          <figcaption>
            <span>Live season proof</span>
            <strong>{heroAsset?.title ?? campaign.teamName}</strong>
            <small>{campaign.location} · {campaign.season}</small>
          </figcaption>
        </figure>

        <aside className="ffV9Hero__panel" aria-label="Campaign command panel">
          <div className="ffV9Hero__panelTop">
            <span>Campaign command</span>
            <strong>{clampPercent(campaign.progress)}% funded</strong>
          </div>

          <div className="ffV9Hero__meter" style={progressStyle}>
            <i aria-hidden="true" />
          </div>

          <dl className="ffV9Hero__money">
            <div>
              <dt>Raised</dt>
              <dd>{formatMoney(campaign.raisedCents)}</dd>
            </div>
            <div>
              <dt>Goal</dt>
              <dd>{formatMoney(campaign.goalCents)}</dd>
            </div>
            <div>
              <dt>Supporters</dt>
              <dd>{campaign.supporters}</dd>
            </div>
          </dl>

          <div className="ffV9Hero__needs">
            <article>
              <Icon name="team" />
              <span>
                <b>Practice access</b>
                <small>Gym time and development</small>
              </span>
            </article>
            <article>
              <Icon name="mobile" />
              <span>
                <b>Road weekends</b>
                <small>Travel, meals, and tournaments</small>
              </span>
            </article>
            <article>
              <Icon name="sponsor" />
              <span>
                <b>Sponsor lane</b>
                <small>Business-ready packages</small>
              </span>
            </article>
          </div>
        </aside>
      </div>
    </section>
  );
}

function HeroMediaCard({
  campaign,
  mediaAssets,
}: CampaignOSProps & {
  mediaAssets: MediaAsset[];
}) {
  const heroAsset = mediaAssets[0];

  return (
    <figure className="ffHero__media" aria-label="Campaign media preview">
      {heroAsset ? <MediaAssetView asset={heroAsset} priority /> : <MediaFallback title={campaign.teamName} />}

      <figcaption className="ffHero__overlay">
        <span>Live season status</span>
        <strong>We&rsquo;re in season</strong>
        <small>{heroAsset?.title ?? campaign.teamName}</small>
      </figcaption>
    </figure>
  );
}

function HeroHub({
  campaign,
  progressStyle,
}: CampaignOSProps & {
  progressStyle: ProgressStyle;
}) {
  const percentFunded = clampPercent(campaign.progress);

  return (
    <aside className="ffHero__hub" aria-label="Campaign hub">
      <strong>Campaign hub</strong>

      <article>
        <Icon name="team" />
        <span>
          <b>Preparation</b>
          <small>Equip & train</small>
        </span>
      </article>

      <article>
        <Icon name="mobile" />
        <span>
          <b>Road weekends</b>
          <small>Travel & compete</small>
        </span>
      </article>

      <article>
        <Icon name="heart" />
        <span>
          <b>Community backing</b>
          <small>Local support</small>
        </span>
      </article>

      <article className="ffHero__hubProgress" style={progressStyle}>
        <span>
          <b>Funding progress</b>
          <small>{percentFunded}% funded</small>
        </span>
        <i aria-hidden="true" />
      </article>
    </aside>
  );
}

function HeroMetricsBar({ campaign }: CampaignOSProps & {
  progressStyle: ProgressStyle;
}) {
  return (
    <section className="ffV9MetricsRail ffShell" aria-label="Campaign progress metrics">
      {metricItemsFor(campaign).map((metric, index) => (
        <article key={metric.label} className={index === 3 ? "is-featured" : ""}>
          <Icon name={metric.icon} />
          <span>
            <strong>{metric.value}</strong>
            <small>{metric.label}</small>
          </span>
        </article>
      ))}
    </section>
  );
}

function TrustStrip() {
  return (
    <section className="ffV9Trust ffShell" aria-label="Campaign trust signals">
      {trustSignals.map((signal) => (
        <article key={signal.label}>
          <Icon name={signal.icon} />
          <span>
            <strong>{signal.label}</strong>
            <small>{signal.detail}</small>
          </span>
        </article>
      ))}
    </section>
  );
}

function GivingSection({
  campaign,
  progressStyle,
}: CampaignOSProps & {
  progressStyle: ProgressStyle;
}) {
  return (
    <section className="ffGiving ffShell" id="give" aria-labelledby="give-title">
      <div className="ffGiving__head" id="impact">
        <p className="ffKicker">Choose your impact</p>
        <h2 id="give-title">Choose your impact.</h2>
        <p>Every gift makes a real difference. Choose what matters most to you.</p>
      </div>

      <div className="ffGiving__grid">
        <article className="ffPulseCard">
          <p className="ffKicker">Live season pulse</p>
          <h3>Families are helping close the gap.</h3>
          <p>
            Real-time progress shows how your support powers practices, tournaments, and unforgettable
            experiences.
          </p>

          <strong>{formatMoney(campaign.raisedCents, true)}</strong>
          <span>raised so far</span>

          <div className="ffProgress ffProgress--dark" style={progressStyle}>
            <i aria-hidden="true" />
          </div>

          <dl>
            <div>
              <dt>Still needed</dt>
              <dd>{formatMoney(campaign.stillNeededCents)}</dd>
            </div>
            <div>
              <dt>Funded</dt>
              <dd>{clampPercent(campaign.progress)}%</dd>
            </div>
            <div>
              <dt>Families</dt>
              <dd>{campaign.supporters}</dd>
            </div>
          </dl>
        </article>

        <div className="ffImpactGrid" role="list" aria-label="Gift impact options">
          {campaign.impact.map((item) => (
            <article key={`${item.amountCents}-${item.title}`} role="listitem">
              <span>{formatMoney(item.amountCents)}</span>
              <h3>{item.title}</h3>
              <p>{impactDetailFor(item)}</p>
              <GiveButton
                label="Give now"
                amountCents={item.amountCents}
                className="ffBtn ffBtn--primary ffBtn--pill ffBtn--wide"
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProofSection() {
  return (
    <section className="ffProof ffShell" id="proof" aria-labelledby="proof-title">
      <div className="ffSectionHead ffSectionHead--center">
        <p className="ffKicker">Donor trust</p>
        <h2 id="proof-title">Proof donors can trust.</h2>
        <p>Funding, need clarity, sponsor readiness, and season momentum in one compact operating view.</p>
      </div>

      <div className="ffProofGrid">
        {proofCards.map((card) => (
          <article key={card.title}>
            <Icon name={card.icon} />
            <div>
              <p className="ffKicker">{card.eyebrow}</p>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function LedgerSection({
  campaign,
  progressStyle,
}: CampaignOSProps & {
  progressStyle: ProgressStyle;
}) {
  const supportRows = supportRowsFor(campaign);

  return (
    <section className="ffLedgerBlock ffShell" aria-labelledby="ledger-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Verified totals</p>
        <h2 id="ledger-title">Recent support, ready for checkout confirmation.</h2>
        <p>
          The public surface keeps donors oriented while checkout, ledger records, and campaign totals
          stay ready for verification, reporting, and sponsor follow-up.
        </p>
      </div>

      <div className="ffLedgerGrid">
        <article className="ffTotalsCard">
          <p className="ffKicker">Verified campaign totals</p>
          <h3>Campaign progress at a glance.</h3>

          <dl className="ffTotalsList">
            <div>
              <dt>Goal</dt>
              <dd>{formatMoney(campaign.goalCents)}</dd>
            </div>
            <div>
              <dt>Raised</dt>
              <dd>{formatMoney(campaign.raisedCents)}</dd>
            </div>
            <div>
              <dt>Still needed</dt>
              <dd>{formatMoney(campaign.stillNeededCents)}</dd>
            </div>
          </dl>

          <div className="ffProgress ffProgress--light" style={progressStyle}>
            <div>
              <span>Progress</span>
              <strong>{clampPercent(campaign.progress)}% funded</strong>
            </div>
            <i aria-hidden="true" />
          </div>

          <div className="ffTotalsStats">
            <span>
              <strong>{campaign.supporters}</strong>
              Families backing
            </span>
            <span>
              <strong>{supportRows.length}</strong>
              Recent gifts
            </span>
            <span>
              <strong>{formatMoney(Math.round(campaign.raisedCents / Math.max(campaign.supporters, 1)))}</strong>
              Avg. support
            </span>
          </div>
        </article>

        <article className="ffSupportLedger">
          <div className="ffSupportLedger__head">
            <div>
              <p className="ffKicker">Recent support ledger</p>
              <h3>Latest supporters</h3>
            </div>
            <a href="#share">View all</a>
          </div>

          <div className="ffSupportRows">
            {supportRows.map((row) => (
              <article key={row.id}>
                <span>{row.initials}</span>
                <strong>{row.name}</strong>
                <p>{row.note}</p>
                <b>{formatMoney(row.amountCents)}</b>
                <small>{row.time}</small>
              </article>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

function StorySection({
  campaign,
  mediaAssets,
  progressStyle,
}: CampaignOSProps & {
  mediaAssets: MediaAsset[];
  progressStyle: ProgressStyle;
}) {
  const teamAssets = mediaAssets.slice(0, 6);

  return (
    <section className="ffStory ffShell" id="story" aria-labelledby="story-title">
      <article className="ffStoryCard">
        <p className="ffKicker">Inside the program</p>
        <h2 id="story-title">Inside the program.</h2>
        <p>
          A premium campaign surface should make the program feel organized, trustworthy, and easy to
          support in under a minute.
        </p>

        <div className="ffProgramList">
          {programSignals.map((item) => (
            <div key={item.title}>
              <Icon name={item.icon} />
              <span>
                <strong>{item.title}</strong>
                <small>{item.text}</small>
              </span>
            </div>
          ))}
        </div>
      </article>

      <article className="ffGalleryCard">
        <div className="ffGalleryCard__head">
          <div>
            <p className="ffKicker">Campaign gallery</p>
            <h3>{campaign.teamName}</h3>
          </div>
          <strong>{clampPercent(campaign.progress)}% funded</strong>
        </div>

        <div className="ffTeamMosaic" role="list" aria-label="Team campaign photos">
          {teamAssets.map((asset, index) => (
            <figure key={`${asset.id}-mosaic-${index}`} className={index === 0 ? "is-large" : ""} role="listitem">
              <MediaAssetView asset={asset} />
              <figcaption>{asset.title}</figcaption>
            </figure>
          ))}

          <div className="ffGalleryTile ffGalleryTile--dark">
            <span>Community backing</span>
            <strong>Local partners & fans</strong>
          </div>

          <div className="ffGalleryTile ffGalleryTile--progress" style={progressStyle}>
            <span>Funding progress</span>
            <strong>{clampPercent(campaign.progress)}% funded</strong>
            <i aria-hidden="true" />
          </div>
        </div>
      </article>
    </section>
  );
}

function SponsorSection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffSponsors ffShell" id="sponsors" aria-labelledby="sponsors-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Sponsor packages</p>
        <h2 id="sponsors-title">Back the season with a sponsor package.</h2>
        <p>Designed like pricing, reviewed like a trust system, and flexible enough for local businesses.</p>
      </div>

      <div className="ffSponsorGrid">
        {campaign.sponsorTiers.map((tier, index) => (
          <article key={tier.name} className={index === 1 ? "is-featured" : ""}>
            {index === 1 ? <span className="ffSponsorRibbon">Most popular</span> : null}
            <p className="ffKicker">{index === 1 ? "Featured sponsor" : index === 2 ? "Season" : "Community"}</p>
            <h3>{tier.name}</h3>
            <strong>{formatMoney(sponsorAmountFor(tier))}</strong>
            <p>{sponsorDescriptionFor(tier)}</p>
            <ul>
              <li>Sponsor wall recognition</li>
              <li>Campaign placement</li>
              <li>Thank-you follow-up</li>
            </ul>
            <SponsorButton tier={tier} label="Select this tier" className="ffBtn ffBtn--dark ffBtn--wide" />
          </article>
        ))}
      </div>
    </section>
  );
}

function ShareSection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffShare ffShare--calibrated ffShell" id="share" aria-labelledby="share-title">
      <div className="ffShare__copy">
        <p className="ffKicker">Share the mission</p>
        <h2 id="share-title">Share it with someone who believes in these kids.</h2>
      </div>

      <div className="ffShare__tools" aria-label="Share tools">
        <ShareTool label="Copy link" />
        <ShareTool label="Text" />
        <ShareTool label="Email" />
        <ShareTool label="Social" />
      </div>

      <div className="ffShare__actions">
        <GiveButton
          label="Give securely"
          amountCents={defaultGiveAmountCents}
          className="ffBtn ffBtn--primary ffBtn--sm"
        />
        <ShareCampaignButton label="Share campaign" className="ffBtn ffBtn--white ffBtn--sm" />
      </div>

      <aside className="ffQrCard ffQrCard--share" aria-label="Campaign QR preview">
        <div aria-hidden="true" className="ffQrCard__code" />
        <strong>Scan to share</strong>
        <span>{publicUrlLabelFor(campaign.publicUrl)}</span>
      </aside>
    </section>
  );
}

function ShareTool({ label }: { label: string }) {
  return (
    <span className="ffShareTool">
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

function FaqSection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffFaq ffShell" id="faq" aria-labelledby="faq-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Questions? We’ve got answers.</p>
        <h2 id="faq-title">Quick answers.</h2>
      </div>

      <div className="ffFaqGrid">
        {campaign.faq.map((item, index) => {
          const faq = item as { question?: string; answer?: string };

          return (
            <details key={`${faq.question ?? "question"}-${index}`}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          );
        })}
      </div>
    </section>
  );
}

function CampaignFooter({ campaign }: CampaignOSProps) {
  return (
    <footer className="ffFooter ffShell">
      <div>
        <strong>{campaign.teamName}</strong>
        <span>{campaign.location}</span>
      </div>
      <p>
        FutureFunded Campaign OS — premium fundraising infrastructure for teams, schools, clubs, and
        nonprofits.
      </p>
      <nav aria-label="Footer links">
        <a href="#give">Give</a>
        <a href="#impact">Impact</a>
        <a href="#sponsors">Sponsors</a>
        <a href="#story">Updates</a>
        <a href="#faq">About</a>
      </nav>
    </footer>
  );
}

function Metric({
  icon,
  value,
  label,
  featured,
}: {
  icon: string;
  value: string;
  label: string;
  featured?: boolean;
}) {
  return (
    <article className={featured ? "is-featured" : ""}>
      <Icon name={icon} />
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  );
}

function MediaAssetView({ asset, priority = false }: { asset: MediaAsset; priority?: boolean }) {
  if (asset.kind === "video") {
    return (
      <video className="ffMediaAsset" poster={asset.poster} autoPlay muted loop playsInline aria-label={asset.alt}>
        <source src={asset.src} />
      </video>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="ffMediaAsset ffMediaAsset--image"
      src={asset.src || asset.fallbackSrc || ""}
      alt={asset.alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      data-priority={priority ? "true" : "false"}
    />
  );
}

function MediaFallback({ title }: { title: string }) {
  return (
    <div className="ffMediaFallback" aria-label={`${title} campaign visual`}>
      <strong>{title}</strong>
      <small>Verified season campaign</small>
    </div>
  );
}

