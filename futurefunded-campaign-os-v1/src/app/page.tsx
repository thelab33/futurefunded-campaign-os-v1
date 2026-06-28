import Link from "next/link";
import styles from "./page.module.css";

const campaignUrl = "/c/connect-atx-elite";
const contactMail =
  "mailto:hello@getfuturefunded.com?subject=FutureFunded%20launch%20walkthrough";

const commandSignals = [
  ["Campaign story", "Ready", "100%"],
  ["Sponsor package", "Pricing + recognition", "98%"],
  ["Donor path", "Trust + checkout route", "100%"],
  ["Launch follow-up", "Ledger + activity visibility", "99%"],
];

const proofStats = [
  {
    value: "1",
    label: "Campaign hub",
    copy: "One polished page instead of scattered payment links, texts, PDFs, and screenshots.",
  },
  {
    value: "4",
    label: "Core paths",
    copy: "Donate, sponsor, share, and follow up from one organized fundraising surface.",
  },
  {
    value: "24/7",
    label: "Mobile access",
    copy: "Families, donors, and sponsors can understand the ask from any device.",
  },
  {
    value: "OS",
    label: "Operational layer",
    copy: "A front door, sponsor system, donor journey, and readiness workflow in one product.",
  },
];

const problems = [
  {
    title: "The ask feels scattered.",
    copy: "Donation links, PDFs, group texts, screenshots, and sponsor asks usually live in different places.",
  },
  {
    title: "Sponsors need clarity.",
    copy: "Businesses need a clear price, recognition path, local story, and reason to approve the support.",
  },
  {
    title: "Families need share-ready language.",
    copy: "The campaign has to be easy to explain before it spreads through texts, group chats, emails, and QR codes.",
  },
];

const platformModules = [
  {
    eyebrow: "Public campaign hub",
    title: "A premium campaign page donors can trust.",
    copy: "Show the story, goal, impact, proof, sponsor path, and giving flow in one clean mobile-first experience.",
  },
  {
    eyebrow: "Sponsor marketplace",
    title: "Packages with pricing, fit, and outcome.",
    copy: "Turn vague sponsorship asks into clear tiers with recognition language and approval-friendly positioning.",
  },
  {
    eyebrow: "Organizer command center",
    title: "Launch posture without scattered tools.",
    copy: "Give campaign owners the confidence to understand readiness, activity, ledger movement, and follow-up.",
  },
  {
    eyebrow: "Share system",
    title: "One link families can confidently send.",
    copy: "Give supporters a polished page, clear language, and a credible reason to share the campaign.",
  },
];

const liveMetrics = [
  ["Raised", "$11,850"],
  ["Funded", "59%"],
  ["Still needed", "$8,150"],
];

const sponsorTiers = [
  {
    label: "Community",
    title: "Local Partner",
    price: "$250+",
    fit: "Families, small businesses, and neighborhood supporters",
    outcome: "Public thank-you placement with simple follow-up language.",
    items: ["Campaign recognition", "Supporter-facing thank you", "Simple sponsor follow-up"],
    cta: "Review option",
    featured: false,
  },
  {
    label: "Featured",
    title: "Featured Sponsor",
    price: "$500+",
    fit: "Local brands that want visible community connection",
    outcome: "Featured placement, stronger recognition, and sponsor-ready positioning.",
    items: ["Featured sponsor card", "Campaign-page recognition", "Local sponsor CTA"],
    cta: "Explore package",
    featured: true,
  },
  {
    label: "Season",
    title: "Season Partner",
    price: "$1,000+",
    fit: "Larger partners, annual programs, or multi-team campaigns",
    outcome: "Season-level positioning with custom recognition language.",
    items: ["Season-level positioning", "Custom recognition language", "Approval-friendly summary"],
    cta: "Discuss fit",
    featured: false,
  },
];

const workflowSteps = [
  {
    step: "01",
    title: "Package the campaign",
    copy: "Shape the goal, story, audience, sponsor ask, and urgency into a clear public-ready campaign.",
  },
  {
    step: "02",
    title: "Publish the trust layer",
    copy: "Give donors and sponsors the proof, impact language, recognition path, and secure next step.",
  },
  {
    step: "03",
    title: "Route every supporter",
    copy: "Move families, sponsors, donors, and organizers into the right action without confusing the ask.",
  },
  {
    step: "04",
    title: "Track launch momentum",
    copy: "Keep activity, receipts, sponsor follow-up, and readiness signals organized after the link goes out.",
  },
];

const audiences = [
  ["Teams", "Fund travel, tournaments, uniforms, gym time, meals, and season needs with a credible public page."],
  ["Schools", "Give administrators and families a polished way to support clubs, athletics, activities, and student groups."],
  ["Nonprofits", "Turn mission, proof, giving, and sponsor support into one organized campaign experience."],
  ["Sponsors", "Show businesses how support is recognized and why the campaign matters locally."],
];

const faqs = [
  [
    "Is FutureFunded only for sports teams?",
    "No. FutureFunded is designed for youth teams, schools, clubs, nonprofits, community programs, and local campaigns.",
  ],
  [
    "Can sponsors support through the platform?",
    "Yes. Campaigns can present sponsor tiers, pricing, recognition language, and a clear path for businesses to participate.",
  ],
  [
    "Does this replace a donation link?",
    "It replaces a lonely payment link with a full campaign experience: story, trust, sponsor paths, share tools, and follow-up.",
  ],
  [
    "Is the page appropriate for families and sponsors?",
    "Yes. The homepage and campaign experience are designed to feel credible, mobile-first, and easy to understand before someone gives or shares.",
  ],
];

export default function Home() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <header className={styles.nav}>
          <Link className={styles.brand} href="/" aria-label="FutureFunded homepage">
            <span className={styles.brandMark}>F</span>
            <span>
              <strong>FutureFunded</strong>
              <small>Fundraising infrastructure</small>
            </span>
          </Link>

          <nav aria-label="Primary navigation" className={styles.navLinks}>
            <a href="#platform">Platform</a>
            <a href="#campaigns">Campaigns</a>
            <a href="#sponsors">Sponsors</a>
            <a href="#workflow">Workflow</a>
            <Link href={campaignUrl}>Demo</Link>
          </nav>

          <div className={styles.navActions}>
            <a className={styles.navGhost} href="#walkthrough">
              Contact
            </a>
            <Link className={styles.navCta} href={campaignUrl}>
              Live demo
            </Link>
          </div>
        </header>

        <div className={styles.heroShell}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Fundraising OS for teams, schools, and nonprofits</p>
            <h1>Launch fundraising campaigns people trust.</h1>
            <p className={styles.heroLead}>
              FutureFunded gives teams, schools, clubs, and nonprofits one polished system for campaign pages, sponsor packages, donor trust, and launch visibility.
            </p>

            <div className={styles.heroActions}>
              <Link className={styles.primaryButton} href={campaignUrl}>
                View campaign
              </Link>
              <a className={styles.secondaryButton} href="#platform">
                See the system
              </a>
              <a className={styles.textButton} href="#walkthrough">
                Plan launch
              </a>
            </div>

            <div className={styles.trustChips} aria-label="FutureFunded trust signals">
              <span>Secure checkout path</span>
              <span>Sponsor-ready packages</span>
              <span>Mobile-first donor UX</span>
            </div>

            <p className={styles.heroMicrocopy}>
              Built for campaigns where families share, sponsors evaluate, and organizers need confidence before launch.
            </p>
          </div>

          <aside className={styles.commandPanel} aria-label="Campaign OS product preview">
            <div className={styles.commandGlow} />
            <div className={styles.commandTop}>
              <span>Campaign OS</span>
              <strong>One operating layer for campaign launch, sponsors, donations, and follow-up.</strong>
            </div>

            <div className={styles.commandStatus}>
              <div>
                <span>Launch readiness</span>
                <strong>99%</strong>
              </div>
              <p>Story, sponsor path, donor journey, and launch visibility stay aligned before the link goes out.</p>
            </div>

            <div className={styles.commandProductStrip} aria-label="Campaign OS core surfaces">
              <span>Page</span>
              <span>Sponsor</span>
              <span>Ledger</span>
              <span>Share</span>
            </div>

            <div className={styles.commandMeters}>
              {commandSignals.map(([label, detail, value]) => (
                <div className={styles.meterItem} key={label}>
                  <div>
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </div>
                  <span>{value}</span>
                  <i style={{ inlineSize: value }} />
                </div>
              ))}
            </div>

            <div className={styles.commandBoard}>
              <div>
                <span>Donor</span>
                <strong>Clear next step</strong>
                <p>Impact, trust, and giving flow stay visible.</p>
              </div>
              <div>
                <span>Sponsor</span>
                <strong>Defined package</strong>
                <p>Businesses know where they fit.</p>
              </div>
              <div>
                <span>Family</span>
                <strong>Shareable link</strong>
                <p>One page is easy to send and explain.</p>
              </div>
              <div>
                <span>Admin</span>
                <strong>Launch clarity</strong>
                <p>Readiness and activity stay organized.</p>
              </div>
            </div>
          </aside>
        </div>

        <div className={styles.proofBar}>
          {proofStats.map((item, index) => (
            <article className={index === 0 ? styles.proofLead : ""} key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={`${styles.section} ${styles.problemSection}`}>
        <div className={styles.sectionHeader}>
          <p className={styles.kicker}>Why this exists</p>
          <h2>Trust breaks when the fundraiser feels improvised.</h2>
          <p>
            FutureFunded helps organizers present the ask with the clarity, proof, and structure families and sponsors expect before they commit.
          </p>
        </div>

        <div className={styles.problemGrid}>
          {problems.map((item) => (
            <article className={styles.problemCard} key={item.title}>
              <span />
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={`${styles.section} ${styles.platformSection}`} id="platform">
        <div className={styles.platformGrid}>
          <article className={styles.darkFeature}>
            <p className={styles.kickerDark}>Platform architecture</p>
            <h2>A fundraising operating system, not another donation button.</h2>
            <p>
              The platform brings the public campaign, sponsor ask, donor path, share motion, and organizer workflow into one coherent launch surface.
            </p>
            <ul className={styles.featureList}>
              <li>Campaign page: story, goal, proof, media, giving path</li>
              <li>Sponsor system: tiers, pricing, recognition, approval language</li>
              <li>Organizer workflow: readiness, activity, ledger movement, follow-up</li>
            </ul>
          </article>

          <div className={styles.moduleGrid}>
            {platformModules.map((item) => (
              <article className={styles.moduleCard} key={item.title}>
                <span>{item.eyebrow}</span>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.liveSection}`} id="campaigns">
        <div className={styles.livePanel}>
          <div className={styles.liveCopy}>
            <p className={styles.kicker}>Live campaign surface</p>
            <h2>The campaign page is the product.</h2>
            <p>
              The public page is where trust is won. It has to feel credible to families, clear to sponsors, and effortless for mobile donors.
            </p>
            <div className={styles.liveMetrics}>
              {liveMetrics.map(([label, value]) => (
                <div key={label}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className={styles.liveProofLine}>
              <span>Story</span>
              <span>Impact</span>
              <span>Sponsor path</span>
              <span>Secure giving</span>
            </div>
          </div>

          <div className={styles.miniCampaign} aria-label="Campaign preview card">
            <div className={styles.campaignHeader}>
              <span>Live season pulse</span>
              <strong>Families are helping close the gap.</strong>
              <p>The next wave protects the schedule so athletes can show up prepared, supported, and focused.</p>
            </div>
            <div className={styles.campaignMeter}>
              <i />
            </div>
            <div className={styles.campaignImpact}>
              <div>
                <strong>$11,850</strong>
                <span>raised so far</span>
              </div>
              <div>
                <strong>$8,150</strong>
                <span>still needed</span>
              </div>
              <div>
                <strong>59%</strong>
                <span>funded</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.workflow}`} id="workflow">
        <div className={styles.workflowInner}>
          <p className={styles.kickerDark}>Launch workflow</p>
          <h2>From rough fundraiser to public-ready campaign.</h2>
          <p>
            FutureFunded is designed around the real handoff between organizers, families, sponsors, and donors.
          </p>

          <div className={styles.stepGrid}>
            {workflowSteps.map((item) => (
              <article className={styles.stepCard} key={item.step}>
                <span>{item.step}</span>
                <strong>{item.title}</strong>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sponsorSection}`} id="sponsors">
        <div className={styles.sponsorIntro}>
          <div>
            <p className={styles.kicker}>Sponsor marketplace</p>
            <h2>Turn sponsorship into a clear package.</h2>
            <p>
              Give businesses a price, fit, outcome, recognition path, and reason to say yes.
            </p>
          </div>

          <div className={styles.sponsorPills} aria-label="Sponsor system proof points">
            <span>Local-business friendly</span>
            <span>Recognition-first packages</span>
            <span>Approval-ready language</span>
          </div>
        </div>

        <div className={styles.sponsorDeck}>
          {sponsorTiers.map((tier) => (
            <article
              className={`${styles.sponsorCard} ${tier.featured ? styles.featuredSponsor : ""}`}
              key={tier.title}
            >
              <div className={styles.tierHead}>
                <span>{tier.label}</span>
                <h3>{tier.title}</h3>
              </div>

              <div className={styles.tierPrice}>
                <strong>{tier.price}</strong>
                <small>{tier.fit}</small>
              </div>

              <div className={styles.tierOutcome}>
                <span>Best outcome</span>
                <strong>{tier.outcome}</strong>
              </div>

              <ul className={styles.tierList}>
                {tier.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <a className={styles.tierCta} href="#walkthrough">
                {tier.cta}
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className={`${styles.section} ${styles.audienceSection}`}>
        <div className={styles.sectionHeader}>
          <p className={styles.kicker}>Built for the fundraising ecosystem</p>
          <h2>One campaign, clear paths for everyone.</h2>
          <p>
            The platform is structured for the people who decide, give, approve, share, and manage the campaign.
          </p>
        </div>

        <div className={styles.audienceGrid}>
          {audiences.map(([title, copy]) => (
            <article className={styles.audienceCard} key={title}>
              <span>{title.slice(0, 2).toUpperCase()}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.walkthrough} id="walkthrough">
        <div className={styles.walkthroughPanel}>
          <p className={styles.kickerDark}>Private walkthrough</p>
          <h2>See how FutureFunded turns fundraising into a launch-ready system.</h2>
          <p>
            Bring a campaign goal, team or organization name, and the type of support you need. We will walk through the public page, sponsor flow, donor path, and launch plan.
          </p>

          <div className={styles.agendaPills} aria-label="Walkthrough agenda">
            <span>Campaign story</span>
            <span>Sponsor package</span>
            <span>Donor trust</span>
            <span>Launch checklist</span>
          </div>

          <div className={styles.heroActions}>
            <Link className={styles.primaryButton} href={campaignUrl}>
              View campaign
            </Link>
            <a className={styles.darkButton} href={contactMail}>
              Ask about sponsorship
            </a>
          </div>
        </div>

        <form className={styles.intakeCard}>
          <div className={styles.contactHeader}>
            <span>Launch intake</span>
            <h3>Tell us what you are raising for.</h3>
            <p>Use this as the first step toward a polished public campaign and sponsor-ready launch plan.</p>
          </div>

          <div className={styles.field}>
            <label htmlFor="name">Name</label>
            <input id="name" name="name" placeholder="Your name" />
          </div>

          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" placeholder="you@example.com" />
          </div>

          <div className={styles.field}>
            <label htmlFor="org">Organization</label>
            <input id="org" name="org" placeholder="Team, school, club, nonprofit" />
          </div>

          <div className={styles.field}>
            <label htmlFor="timeline">Launch timeline</label>
            <select id="timeline" name="timeline" defaultValue="">
              <option value="" disabled>
                Select one
              </option>
              <option>This week</option>
              <option>This month</option>
              <option>Planning ahead</option>
            </select>
          </div>

          <div className={`${styles.field} ${styles.fullField}`}>
            <label htmlFor="details">What are you trying to fund?</label>
            <textarea
              id="details"
              name="details"
              placeholder="Tell us about the campaign, sponsor needs, launch date, or platform goals."
            />
          </div>

          <a className={styles.formButton} href={contactMail}>
            Get launch support
          </a>

          <p>
            Sponsor-safe language, public campaign credibility, and secure payment flow are handled as one launch experience.
          </p>
        </form>
      </section>

      <section className={`${styles.section} ${styles.faqSection}`}>
        <div className={styles.sectionHeader}>
          <p className={styles.kicker}>Buyer confidence</p>
          <h2>Questions teams, schools, sponsors, and organizers ask before launch.</h2>
        </div>

        <div className={styles.faqGrid}>
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.finalCta}>
        <div>
          <p className={styles.kickerDark}>Launch with trust</p>
          <h2>Launch every campaign like a real product.</h2>
          <p>
            FutureFunded helps organizers replace scattered links with polished fundraising experiences families, donors, sponsors, and administrators can understand quickly.
          </p>

          <div className={styles.ctaProof} aria-label="Launch package includes">
            <span>Campaign page</span>
            <span>Sponsor package</span>
            <span>Donor path</span>
          </div>
        </div>

        <div className={styles.finalActions}>
          <Link className={styles.primaryButton} href={campaignUrl}>
            View campaign
          </Link>
          <a className={styles.darkButton} href="#walkthrough">
            Plan launch
          </a>
        </div>
      </section>

      <div className={styles.mobileDock} aria-label="Primary mobile actions">
        <Link href={campaignUrl}>View campaign</Link>
        <a href="#walkthrough">Plan launch</a>
      </div>

      <footer className={styles.footer}>
        <Link className={styles.footerBrand} href="/">
          <span className={styles.brandMark}>F</span>
          <span>
            <strong>FutureFunded</strong>
            <small>Premium fundraising infrastructure for teams, schools, clubs, nonprofits, and community programs.</small>
          </span>
        </Link>

        <nav aria-label="Footer navigation">
          <a href="#platform">Platform</a>
          <Link href={campaignUrl}>Live example</Link>
          <a href="#walkthrough">Contact</a>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Refund policy</a>
        </nav>
      </footer>
    </main>
  );
}
