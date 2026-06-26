import type { CampaignData } from "@/lib/campaign";
import { CampaignActions } from "./CampaignActions";

type CampaignOSProps = {
  campaign: CampaignData;
};

function Progress({ value }: { value: number }) {
  return (
    <div className="ffos-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span style={{ width: `${value}%` }} />
    </div>
  );
}

export function CampaignOS({ campaign }: CampaignOSProps) {
  return (
    <main className="ffos" data-ff-campaign-os="v1">
      <header className="ffos-header">
        <a className="ffos-brand" href={`/c/${campaign.slug}`} aria-label={`${campaign.orgName} campaign home`}>
          <span className="ffos-brand__mark">FF</span>
          <span>
            <strong>{campaign.orgName}</strong>
            <small>{campaign.location} · {campaign.season}</small>
          </span>
        </a>
        <nav className="ffos-nav" aria-label="Campaign sections">
          <a href="#give">Give</a>
          <a href="#dashboard">Dashboard</a>
          <a href="#story">Story</a>
          <a href="#sponsors">Sponsor</a>
          <a href="#share">Share</a>
        </nav>
        <CampaignActions campaignUrl={campaign.publicUrl} orgName={campaign.orgName} />
      </header>

      <section className="ffos-hero" aria-labelledby="campaign-title">
        <div className="ffos-hero__story">
          <div className="ffos-status-pill">
            <span /> {campaign.status}
          </div>
          <p className="ffos-eyebrow">Campaign operating system</p>
          <h1 id="campaign-title">
            {campaign.title} <span>{campaign.accent}</span>
          </h1>
          <p className="ffos-lede">{campaign.subtitle}</p>
          <CampaignActions campaignUrl={campaign.publicUrl} orgName={campaign.orgName} />
          <div className="ffos-hero__metrics" aria-label="Campaign metrics">
            {campaign.metrics.map((metric) => (
              <article key={metric.label} data-tone={metric.tone || "default"}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </article>
            ))}
          </div>
          <div className="ffos-hero__progress">
            <div>
              <span>{campaign.raised} raised</span>
              <span>{campaign.goal} goal</span>
            </div>
            <Progress value={campaign.percent} />
          </div>
        </div>

        <div className="ffos-cinema" aria-label="Campaign media console">
          <div className="ffos-cinema__top">
            <span><i /> Live season cinema</span>
            <strong>{campaign.location}</strong>
          </div>
          <div className="ffos-cinema__frame">
            <img src="/images/campaign/team-cinema.svg" alt={`${campaign.orgName} team moment`} />
          </div>
          <div className="ffos-cinema__panel">
            <article>
              <span>Live season pulse</span>
              <strong>Families are helping close the gap.</strong>
            </article>
            <article>
              <span>Community backing</span>
              <strong>{campaign.supporters} supporters</strong>
            </article>
          </div>
          <div className="ffos-cinema__reel">
            {campaign.gallery.map((item) => (
              <figure key={item.title}>
                <img src={item.image} alt={item.label} />
                <figcaption>{item.title}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="ffos-console" id="give" aria-labelledby="giving-title">
        <div className="ffos-section-copy">
          <p className="ffos-eyebrow">Secure giving system</p>
          <h2 id="giving-title">Choose your impact.</h2>
          <p>Every gift maps to a real season need, so families and sponsors understand exactly what they are helping cover.</p>
        </div>
        <div className="ffos-giving-grid">
          <aside className="ffos-impact-card">
            <span>Campaign progress</span>
            <strong>{campaign.raised}</strong>
            <Progress value={campaign.percent} />
            <dl>
              <div><dt>Still needed</dt><dd>{campaign.stillNeeded}</dd></div>
              <div><dt>Supporters</dt><dd>{campaign.supporters}</dd></div>
            </dl>
          </aside>
          <div className="ffos-need-grid">
            {campaign.needs.map((need) => (
              <article key={need.title}>
                {need.badge ? <span className="ffos-card-badge">{need.badge}</span> : null}
                <strong>{need.amount}</strong>
                <h3>{need.title}</h3>
                <p>{need.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ffos-dashboard" id="dashboard" aria-labelledby="dashboard-title">
        <div className="ffos-section-copy ffos-section-copy--center">
          <p className="ffos-eyebrow">Live season dashboard</p>
          <h2 id="dashboard-title">Proof donors can trust.</h2>
          <p>Funding, need clarity, sponsor readiness, and season momentum in one compact operating view.</p>
        </div>
        <div className="ffos-dashboard-grid">
          {campaign.updates.map((update) => (
            <article key={update.title}>
              <span>{update.eyebrow}</span>
              <h3>{update.title}</h3>
              <p>{update.description}</p>
              <small>{update.meta}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="ffos-story" id="story" aria-labelledby="story-title">
        <div className="ffos-story__copy">
          <p className="ffos-eyebrow">Program media feature</p>
          <h2 id="story-title">Inside the program.</h2>
          <p>FutureFunded should feel like a premium season command center: story, needs, media, and trust in a single product surface.</p>
          <div className="ffos-story-list">
            <article><strong>Mission focus</strong><span>Back athletes with clear season support.</span></article>
            <article><strong>Access</strong><span>Help remove cost pressure for families.</span></article>
            <article><strong>Trust</strong><span>Show donors exactly where support goes.</span></article>
          </div>
        </div>
        <div className="ffos-media-grid">
          <figure className="ffos-media-grid__large">
            <img src="/images/campaign/team-cinema.svg" alt="Featured team story" />
            <figcaption>Featured story · championship weekend</figcaption>
          </figure>
          {campaign.gallery.slice(1).map((item) => (
            <figure key={item.title}>
              <img src={item.image} alt={item.label} />
              <figcaption>{item.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="ffos-sponsors" id="sponsors" aria-labelledby="sponsor-title">
        <div className="ffos-section-copy">
          <p className="ffos-eyebrow">Sponsor marketplace</p>
          <h2 id="sponsor-title">Back the season with a sponsor package.</h2>
          <p>Designed like pricing, reviewed like a trust system, and flexible enough for local businesses.</p>
        </div>
        <div className="ffos-tier-grid">
          {campaign.sponsorTiers.map((tier) => (
            <article key={tier.name} className={tier.featured ? "is-featured" : ""}>
              <span>{tier.eyebrow}</span>
              <h3>{tier.name}</h3>
              <strong>{tier.price}</strong>
              <p>{tier.description}</p>
              <ul>
                {tier.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
              </ul>
              <a href="#share">Select tier</a>
            </article>
          ))}
        </div>
      </section>

      <section className="ffos-share" id="share" aria-labelledby="share-title">
        <div>
          <p className="ffos-eyebrow">Share distribution station</p>
          <h2 id="share-title">Share it with someone who believes in these kids.</h2>
          <p>Send the campaign to families, alumni, local businesses, neighbors, and community partners.</p>
          <CampaignActions campaignUrl={campaign.publicUrl} orgName={campaign.orgName} />
        </div>
        <aside className="ffos-qr-card">
          <span>Fast mobile giving</span>
          <div className="ffos-qr" aria-hidden="true" />
          <strong>Scan to give</strong>
          <small>{campaign.publicUrl}</small>
        </aside>
      </section>

      <section className="ffos-faq" aria-labelledby="faq-title">
        <div className="ffos-section-copy">
          <p className="ffos-eyebrow">Questions before you give</p>
          <h2 id="faq-title">Quick answers.</h2>
        </div>
        <div className="ffos-faq-grid">
          {[
            ["Is checkout secure?", "Use Stripe Checkout Sessions or Payment Element before going live. Do not store card details."],
            ["Where does support go?", "Gym time, tournament fees, travel, meals, gear, and family relief."],
            ["Can businesses sponsor?", "Yes. Sponsors can choose a tier and receive reviewed recognition."],
            ["Will I get a receipt?", "Receipts should be handled automatically by your payment provider."],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="ffos-footer">
        <div>
          <strong>{campaign.orgName}</strong>
          <span>{campaign.location} · Powered by FutureFunded</span>
        </div>
        <p>FutureFunded Campaign OS V1 — premium fundraising infrastructure for teams, schools, clubs, and nonprofits.</p>
      </footer>
    </main>
  );
}
