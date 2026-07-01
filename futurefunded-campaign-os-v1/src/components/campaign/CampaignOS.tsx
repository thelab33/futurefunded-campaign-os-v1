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
import { CampaignMediaConsole } from "./CampaignMedia";
import { CampaignLedger } from "./CampaignLedger";
import { CampaignVerifiedTotalsBadge } from "./CampaignVerifiedTotalsBadge";

const defaultGiveAmountCents = 5_000;

type CampaignOSProps = {
  campaign: Campaign;
};

type MetricItem = {
  value: string;
  label: string;
};

type TrustSignal = {
  label: string;
};

type StoryStackItem = {
  title: string;
  text: string;
};

const trustSignals: TrustSignal[] = [
  { label: "Secure Stripe checkout" },
  { label: "Verified support ledger" },
  { label: "Sponsor-ready packages" },
  { label: "Mobile share tools" },
];

const storyStack: StoryStackItem[] = [
  {
    title: "Mission focus",
    text: "Back athletes with clear season support.",
  },
  {
    title: "Access",
    text: "Help remove cost pressure for families.",
  },
  {
    title: "Trust",
    text: "Show donors exactly where support goes.",
  },
];

function progressStyleFor(campaign: Campaign) {
  return {
    "--ff-progress": `${campaign.progress}%`,
  } as CSSProperties;
}

function publicUrlLabelFor(publicUrl: string) {
  return publicUrl.replace(/^https?:\/\//, "");
}

function campaignMetricsFor(campaign: Campaign): MetricItem[] {
  return [
    {
      value: formatMoney(campaign.raisedCents, true),
      label: "Raised",
    },
    {
      value: formatMoney(campaign.stillNeededCents, true),
      label: "Still needed",
    },
    {
      value: String(campaign.supporters),
      label: "Families backing",
    },
    {
      value: `${campaign.progress}%`,
      label: "Funded",
    },
  ];
}

export function CampaignOS({ campaign }: CampaignOSProps) {
  const progressStyle = progressStyleFor(campaign);

  return (
    <CampaignUIProvider campaign={campaign}>
      <div
        className="ffPage"
        data-ff-campaign-os="atlas-athletic-command"
        data-ff-campaign-os-version="v1.1"
      >
        <CampaignTopbar campaign={campaign} />

        <main>
          <CampaignHero campaign={campaign} progressStyle={progressStyle} />
          <CampaignTrustStrip />
          <GivingSection campaign={campaign} progressStyle={progressStyle} />
          <CampaignDashboard campaign={campaign} />
          <CampaignVerifiedTotalsBadge campaign={campaign} />
          <CampaignLedger campaign={campaign} />
          <StorySection campaign={campaign} />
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
    <header className="ffTopbar">
      <a
        className="ffBrand"
        href={`/c/${campaign.slug}`}
        aria-label={`${campaign.teamName} campaign home`}
      >
        <span aria-hidden="true">FF</span>
        <strong>
          {campaign.teamName}
          <small>
            {campaign.location} · {campaign.season}
          </small>
        </strong>
      </a>

      <nav className="ffNav" aria-label="Campaign sections">
        <a href="#give">Give</a>
        <a href="#dashboard">Dashboard</a>
        <a href="#story">Story</a>
        <a href="#sponsors">Sponsor</a>
        <a href="#share">Share</a>
      </nav>

      <div className="ffTopbar__actions" aria-label="Campaign quick actions">
        <GiveButton label="Give securely" amountCents={defaultGiveAmountCents} />
        <ShareCampaignButton />
      </div>
    </header>
  );
}

function CampaignHero({
  campaign,
  progressStyle,
}: CampaignOSProps & { progressStyle: CSSProperties }) {
  return (
    <section className="ffHero ffShell" aria-labelledby="hero-title">
      <div className="ffHero__story">
        <span className="ffVerify">Verified season campaign</span>
        <p className="ffKicker">Campaign Operating System</p>
        <h1 id="hero-title">
          {campaign.title}
          <span>{campaign.accentTitle}</span>
        </h1>
        <p>{campaign.description}</p>

        <div className="ffHero__actions" aria-label="Primary campaign actions">
          <GiveButton label="Give securely" amountCents={defaultGiveAmountCents} />
          <ShareCampaignButton />
        </div>

        <div className="ffMetrics" aria-label="Campaign progress metrics">
          {campaignMetricsFor(campaign).map((metric) => (
            <Metric key={metric.label} value={metric.value} label={metric.label} />
          ))}
        </div>

        <div className="ffProgress" style={progressStyle}>
          <div>
            <span>{formatMoney(campaign.raisedCents)} raised</span>
            <span>{formatMoney(campaign.goalCents)} goal</span>
          </div>
          <i aria-hidden="true" />
        </div>
      </div>

      <CampaignMediaConsole media={campaign.media} />
    </section>
  );
}

function CampaignTrustStrip() {
  return (
    <section className="ffTrustStrip ffShell" aria-label="Campaign trust summary">
      {trustSignals.map((signal) => (
        <span key={signal.label}>{signal.label}</span>
      ))}
    </section>
  );
}

function GivingSection({
  campaign,
  progressStyle,
}: CampaignOSProps & { progressStyle: CSSProperties }) {
  return (
    <section className="ffGiving ffShell" id="give" aria-labelledby="giving-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Secure giving system</p>
        <h2 id="giving-title">Choose your impact.</h2>
        <p>
          Every gift maps to a real season need, so families and sponsors understand exactly what
          they are helping cover.
        </p>
      </div>

      <div className="ffGiving__grid">
        <article className="ffProgressCard" aria-label="Campaign progress summary">
          <p className="ffKicker">Campaign progress</p>
          <strong>{formatMoney(campaign.raisedCents)}</strong>

          <div className="ffProgress ffProgress--light" style={progressStyle}>
            <i aria-hidden="true" />
          </div>

          <dl>
            <div>
              <dt>Still needed</dt>
              <dd>{formatMoney(campaign.stillNeededCents)}</dd>
            </div>
            <div>
              <dt>Supporters</dt>
              <dd>{campaign.supporters}</dd>
            </div>
          </dl>
        </article>

        <div className="ffImpactGrid" role="list" aria-label="Giving impact options">
          {campaign.impact.map((item) => (
            <article key={item.id} className="ffImpactCard" role="listitem">
              {item.badge ? <span className="ffBadge">{item.badge}</span> : null}
              <p>{formatMoney(item.amountCents)}</p>
              <strong>{item.title}</strong>
              <span>{item.description}</span>
              <GiveButton
                label="Choose"
                amountCents={item.amountCents}
                className="ffCardHit"
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CampaignDashboard({ campaign }: CampaignOSProps) {
  return (
    <section className="ffDashboard ffShell" id="dashboard" aria-labelledby="dashboard-title">
      <div className="ffSectionHead ffSectionHead--center">
        <p className="ffKicker">Live season dashboard</p>
        <h2 id="dashboard-title">Proof donors can trust.</h2>
        <p>
          Funding, need clarity, sponsor readiness, and season momentum in one compact operating
          view.
        </p>
      </div>

      <div className="ffPulseGrid" role="list" aria-label="Campaign pulse cards">
        {campaign.pulse.map((item) => (
          <article key={item.title} role="listitem">
            <p className="ffKicker">{item.eyebrow}</p>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <strong>{item.action}</strong>
          </article>
        ))}
      </div>
    </section>
  );
}

function StorySection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffStory ffShell" id="story" aria-labelledby="story-title">
      <article className="ffStory__copy">
        <p className="ffKicker">Program media feature</p>
        <h2 id="story-title">Inside the program.</h2>
        <p>
          FutureFunded should feel like a premium season command center: story, needs, media, and
          trust in a single product surface.
        </p>

        <div className="ffStoryStack" role="list" aria-label="Program support priorities">
          {storyStack.map((item) => (
            <span key={item.title} role="listitem">
              <strong>{item.title}</strong>
              {item.text}
            </span>
          ))}
        </div>
      </article>

      <CampaignMediaConsole media={campaign.media} eyebrow="Featured media story" />
    </section>
  );
}

function SponsorSection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffSponsors ffShell" id="sponsors" aria-labelledby="sponsors-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Sponsor marketplace</p>
        <h2 id="sponsors-title">Back the season with a sponsor package.</h2>
        <p>
          Designed like pricing, reviewed like a trust system, and flexible enough for local
          businesses.
        </p>
      </div>

      <div className="ffSponsorGrid" role="list" aria-label="Sponsor package options">
        {campaign.sponsorTiers.map((tier) => (
          <article
            key={tier.id}
            className={tier.featured ? "is-featured" : ""}
            role="listitem"
          >
            <p className="ffKicker">{tier.eyebrow}</p>
            <h3>{tier.name}</h3>
            <strong>{formatMoney(tier.amountCents)}</strong>
            <p>{tier.description}</p>

            <ul>
              {tier.benefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>

            <SponsorButton tier={tier} />
          </article>
        ))}
      </div>
    </section>
  );
}

function ShareSection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffShare ffShell" id="share" aria-labelledby="share-title">
      <div>
        <p className="ffKicker">Share distribution station</p>
        <h2 id="share-title">Share it with someone who believes in these kids.</h2>
        <p>
          Send the campaign to families, alumni, local businesses, neighbors, and community
          partners.
        </p>

        <div className="ffHero__actions" aria-label="Share section actions">
          <GiveButton label="Give securely" amountCents={defaultGiveAmountCents} />
          <ShareCampaignButton />
        </div>
      </div>

      <aside className="ffQR" aria-label="Campaign QR preview">
        <p className="ffKicker">Fast mobile giving</p>
        <div className="ffQR__code" aria-hidden="true">
          {Array.from({ length: 49 }).map((_, index) => (
            <i key={index} />
          ))}
        </div>
        <strong>Scan to give</strong>
        <span>{publicUrlLabelFor(campaign.publicUrl)}</span>
      </aside>
    </section>
  );
}

function FaqSection({ campaign }: CampaignOSProps) {
  return (
    <section className="ffFAQ ffShell" aria-labelledby="faq-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Questions before you give</p>
        <h2 id="faq-title">Quick answers.</h2>
      </div>

      <div className="ffFAQGrid">
        {campaign.faq.map((item) => (
          <details key={item.question}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function CampaignFooter({ campaign }: CampaignOSProps) {
  return (
    <footer className="ffFooter ffShell">
      <strong>{campaign.teamName}</strong>
      <span>
        {campaign.location} · Powered by FutureFunded
      </span>
      <p>
        FutureFunded Campaign OS — premium fundraising infrastructure for teams, schools, clubs,
        and nonprofits.
      </p>
    </footer>
  );
}

function Metric({ value, label }: MetricItem) {
  return (
    <article>
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}
