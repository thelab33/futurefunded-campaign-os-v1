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

export function CampaignOS({ campaign }: { campaign: Campaign }) {
  const progressStyle = {
    "--ff-progress": `${campaign.progress}%`,
  } as CSSProperties;

  return (
    <CampaignUIProvider campaign={campaign}>
      <div className="ffPage">
        <header className="ffTopbar">
          <a className="ffBrand" href={`/c/${campaign.slug}`} aria-label={`${campaign.teamName} campaign home`}>
            <span>FF</span>
            <strong>
              {campaign.teamName}
              <small>{campaign.location} · {campaign.season}</small>
            </strong>
          </a>

          <nav className="ffNav" aria-label="Campaign sections">
            <a href="#give">Give</a>
            <a href="#dashboard">Dashboard</a>
            <a href="#story">Story</a>
            <a href="#sponsors">Sponsor</a>
            <a href="#share">Share</a>
          </nav>

          <div className="ffTopbar__actions">
            <GiveButton label="Give securely" amountCents={5_000} />
            <ShareCampaignButton />
          </div>
        </header>

        <main>
          <section className="ffHero ffShell" aria-labelledby="hero-title">
            <div className="ffHero__story">
              <span className="ffVerify">Verified season campaign</span>
              <p className="ffKicker">Campaign Operating System</p>
              <h1 id="hero-title">
                {campaign.title}
                <span>{campaign.accentTitle}</span>
              </h1>
              <p>{campaign.description}</p>

              <div className="ffHero__actions">
                <GiveButton label="Give securely" amountCents={5_000} />
                <ShareCampaignButton />
              </div>

              <div className="ffMetrics" aria-label="Campaign progress metrics">
                <Metric value={formatMoney(campaign.raisedCents, true)} label="Raised" />
                <Metric value={formatMoney(campaign.stillNeededCents, true)} label="Still needed" />
                <Metric value={String(campaign.supporters)} label="Families backing" />
                <Metric value={`${campaign.progress}%`} label="Funded" />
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

          <section className="ffTrustStrip ffShell" aria-label="Campaign trust summary">
            <span>Secure Stripe checkout</span>
            <span>Test checkout wired</span>
            <span>Sponsor requests next</span>
            <span>Campaign OS V1.2</span>
          </section>

          <section className="ffGiving ffShell" id="give" aria-labelledby="giving-title">
            <div className="ffSectionHead">
              <p className="ffKicker">Secure giving system</p>
              <h2 id="giving-title">Choose your impact.</h2>
              <p>
                Every gift maps to a real season need, so families and sponsors understand
                exactly what they are helping cover.
              </p>
            </div>

            <div className="ffGiving__grid">
              <article className="ffProgressCard">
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

              <div className="ffImpactGrid">
                {campaign.impact.map((item) => (
                  <article key={item.id} className="ffImpactCard">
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

          <section className="ffDashboard ffShell" id="dashboard" aria-labelledby="dashboard-title">
            <div className="ffSectionHead ffSectionHead--center">
              <p className="ffKicker">Live season dashboard</p>
              <h2 id="dashboard-title">Proof donors can trust.</h2>
              <p>
                Funding, need clarity, sponsor readiness, and season momentum in one compact operating view.
              </p>
            </div>

            <div className="ffPulseGrid">
              {campaign.pulse.map((item) => (
                <article key={item.title}>
                  <p className="ffKicker">{item.eyebrow}</p>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <strong>{item.action}</strong>
                </article>
              ))}
            </div>
          </section>

          <section className="ffLedger ffShell" aria-labelledby="ledger-title">
            <div className="ffSectionHead">
              <p className="ffKicker">Verified support ledger</p>
              <h2 id="ledger-title">Recent support, ready for verified webhooks.</h2>
              <p>
                V1.3 will only count gifts after Stripe confirms payment through a verified webhook.
                This keeps campaign totals honest and donor trust protected.
              </p>
            </div>

            <div className="ffLedgerGrid">
              {campaign.recentSupport.map((item) => (
                <article key={item.id}>
                  <div>
                    <strong>{item.anonymous ? "Anonymous supporter" : item.displayName}</strong>
                    <span>{item.when} · {item.focus}</span>
                  </div>
                  <b>{formatMoney(item.amountCents)}</b>
                  <p>{item.note}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="ffStory ffShell" id="story" aria-labelledby="story-title">
            <article className="ffStory__copy">
              <p className="ffKicker">Program media feature</p>
              <h2 id="story-title">Inside the program.</h2>
              <p>
                FutureFunded should feel like a premium season command center:
                story, needs, media, and trust in a single product surface.
              </p>

              <div className="ffStoryStack">
                <span><strong>Mission focus</strong>Back athletes with clear season support.</span>
                <span><strong>Access</strong>Help remove cost pressure for families.</span>
                <span><strong>Trust</strong>Show donors exactly where support goes.</span>
              </div>
            </article>

            <CampaignMediaConsole media={campaign.media} eyebrow="Featured media story" />
          </section>

          <section className="ffSponsors ffShell" id="sponsors" aria-labelledby="sponsors-title">
            <div className="ffSectionHead">
              <p className="ffKicker">Sponsor marketplace</p>
              <h2 id="sponsors-title">Back the season with a sponsor package.</h2>
              <p>
                Designed like pricing, reviewed like a trust system, and flexible enough for local businesses.
              </p>
            </div>

            <div className="ffSponsorGrid">
              {campaign.sponsorTiers.map((tier) => (
                <article key={tier.id} className={tier.featured ? "is-featured" : ""}>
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

          <section className="ffShare ffShell" id="share" aria-labelledby="share-title">
            <div>
              <p className="ffKicker">Share distribution station</p>
              <h2 id="share-title">Share it with someone who believes in these kids.</h2>
              <p>
                Send the campaign to families, alumni, local businesses, neighbors, and community partners.
              </p>
              <div className="ffHero__actions">
                <GiveButton label="Give securely" amountCents={5_000} />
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
              <span>{campaign.publicUrl.replace("https://", "")}</span>
            </aside>
          </section>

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
        </main>

        <footer className="ffFooter ffShell">
          <strong>{campaign.teamName}</strong>
          <span>{campaign.location} · Powered by FutureFunded</span>
          <p>FutureFunded Campaign OS V1.1 — premium fundraising infrastructure for teams, schools, clubs, and nonprofits.</p>
        </footer>

        <MobileDonateDock />
      </div>
    </CampaignUIProvider>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <article>
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}
