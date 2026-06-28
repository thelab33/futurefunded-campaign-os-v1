import Link from "next/link";
import styles from "./page.module.css";

const campaignUrl = "/c/connect-atx-elite";
const contactMail =
  "mailto:hello@getfuturefunded.com?subject=FutureFunded%20campaign%20launch%20plan";

const commandSignals = [
  ["Campaign page", "Story + proof", "100%"],
  ["Sponsor path", "Pricing + recognition", "98%"],
  ["Giving flow", "Impact + checkout route", "100%"],
  ["Follow-up", "Ledger + activity visibility", "99%"],
];

const proofStats = [
  {
    value: "1",
    label: "Campaign hub",
    copy: "A polished campaign page that replaces payment links, PDFs, screenshots, and scattered texts.",
  },
  {
    value: "4",
    label: "Core paths",
    copy: "Clear paths for donors, sponsors, families, and organizers from one campaign surface.",
  },
  {
    value: "24/7",
    label: "Mobile access",
    copy: "Supporters can understand the ask, share the page, and act from any device.",
  },
  {
    value: "OS",
    label: "Operational layer",
    copy: "Public page, sponsor system, giving path, and follow-up workflow in one product.",
  },
];

const problems = [
  {
    title: "The campaign feels scattered.",
    copy: "Payment links, PDFs, screenshots, sponsor asks, and updates usually live in different places.",
  },
  {
    title: "Sponsors need the ask packaged.",
    copy: "Businesses need a clear price, recognition path, local story, and approval-ready reason to support.",
  },
  {
    title: "Families need a link they can explain.",
    copy: "The page has to explain the need quickly before it spreads through texts, group chats, email, and QR codes.",
  },
];

const platformModules = [
  {
    eyebrow: "Public campaign hub",
    title: "A premium public page for the real ask.",
    copy: "Present the story, goal, impact, proof, sponsor path, and giving flow in one mobile-first experience.",
  },
  {
    eyebrow: "Sponsor marketplace",
    title: "Sponsor packages that are easy to approve.",
    copy: "Turn vague sponsorship asks into clear tiers with pricing, recognition, outcomes, and local context.",
  },
  {
    eyebrow: "Organizer command center",
    title: "Organizer visibility after the link goes out.",
    copy: "Help organizers understand readiness, activity, ledger movement, and follow-up without chasing updates.",
  },
  {
    eyebrow: "Share system",
    title: "Share language built for families.",
    copy: "Give supporters a page that is simple to send, easy to explain, and credible enough to forward.",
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
    fit: "Families, alumni, small businesses, and neighborhood supporters",
    outcome: "A visible thank-you and a simple way to show community support.",
    items: ["Campaign recognition", "Supporter-facing thank you", "Simple sponsor follow-up"],
    cta: "Review tier",
    featured: false,
  },
  {
    label: "Featured",
    title: "Featured Sponsor",
    price: "$500+",
    fit: "Local brands that want visible community recognition",
    outcome: "Higher visibility, stronger recognition, and clearer sponsor value.",
    items: ["Featured sponsor card", "Campaign-page recognition", "Local sponsor CTA"],
    cta: "View featured tier",
    featured: true,
  },
  {
    label: "Season",
    title: "Season Partner",
    price: "$1,000+",
    fit: "Larger partners, season sponsors, and multi-team campaigns",
    outcome: "Premium recognition with custom positioning for larger support.",
    items: ["Season-level positioning", "Custom recognition language", "Approval-friendly summary"],
    cta: "Discuss season fit",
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
  ["Teams", "Package travel, tournaments, uniforms, gym time, meals, and season needs into a credible public campaign."],
  ["Schools", "Give administrators and families a cleaner way to support clubs, athletics, activities, and student groups."],
  ["Nonprofits", "Turn mission, proof, giving, sponsor support, and follow-up into one organized campaign experience."],
  ["Sponsors", "Show businesses what they are funding, how they are recognized, and why it matters locally."],
];

const faqs = [
  [
    "Who is FutureFunded built for?",
    "FutureFunded is built for youth teams, schools, clubs, nonprofits, community programs, and local campaigns that need a polished fundraising page.",
  ],
  [
    "How do sponsor packages work?",
    "Campaigns can show sponsor tiers, pricing, recognition language, and a clear path for businesses to choose the right level of support.",
  ],
  [
    "How is this different from a donation link?",
    "A donation link only collects payment. FutureFunded wraps the giving path with story, proof, sponsor options, share language, and follow-up context.",
  ],
  [
    "Is the page sponsor- and family-ready?",
    "Yes. The page is designed to feel credible, mobile-first, and easy to understand before someone gives, shares, or evaluates a sponsorship.",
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
              FutureFunded gives teams, schools, clubs, and nonprofits one polished system for public campaign pages, sponsor packages, secure giving, and organizer follow-up.
            </p>

            <div className={styles.heroActions}>
              <Link className={styles.primaryButton} href={campaignUrl}>
                View campaign
              </Link>
              <a className={styles.secondaryButton} href="#platform">
                See the system
              </a>
              <a className={styles.textButton} href="#walkthrough">
                Plan your launch
              </a>
            </div>

            <div className={styles.trustChips} aria-label="FutureFunded trust signals">
              <span>Secure checkout path</span>
              <span>Sponsor-ready packages</span>
              <span>Mobile-first donor UX</span>
            </div>

            <p className={styles.heroMicrocopy}>
              Built for campaigns where families share the link, businesses evaluate the ask, and organizers need confidence before launch.
            </p>
          </div>

          <aside className={styles.commandPanel} aria-label="Campaign OS product preview">
            <div className={styles.commandGlow} />
            <div className={styles.commandTop}>
              <span>Campaign OS</span>
              <strong>One operating layer for campaign pages, sponsors, giving, and follow-up.</strong>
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
            FutureFunded gives every campaign a clearer story, stronger proof, cleaner sponsor path, and a page supporters can understand fast.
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
              The public page is where the campaign becomes real: clear enough for families, credible enough for sponsors, and simple enough for mobile donors.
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
              Give businesses a clear price, defined recognition, local context, and an easy reason to say yes.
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
            The platform gives each audience a clear next step without forcing organizers to explain the campaign from scratch.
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
            Bring the campaign goal, organization name, and support needs. We will map the public page, sponsor package, giving path, and launch plan.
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
              Discuss sponsors
            </a>
          </div>
        </div>

        <form className={styles.intakeCard}>
          <div className={styles.contactHeader}>
            <span>Launch intake</span>
            <h3>Tell us what you are raising for.</h3>
            <p>Use this as the starting point for a polished public campaign and sponsor-ready rollout.</p>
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
              placeholder="Share the campaign goal, sponsor needs, timeline, or launch questions."
            />
          </div>

          <a className={styles.formButton} href={contactMail}>
            Start launch plan
          </a>

          <p>
            Campaign story, sponsor language, public credibility, and secure giving are handled as one launch experience.
          </p>
        </form>
      </section>

      <section className={`${styles.section} ${styles.faqSection}`}>
        <div className={styles.sectionHeader}>
          <p className={styles.kicker}>Buyer confidence</p>
          <h2>Questions serious organizers ask before they publish.</h2>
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
          <h2>Launch the campaign with product-grade clarity.</h2>
          <p>
            FutureFunded helps organizers replace scattered links with a campaign experience families, sponsors, donors, and administrators can understand quickly.
          </p>

          <div className={styles.ctaProof} aria-label="Launch package includes">
            <span>Campaign page</span>
            <span>Sponsor package</span>
            <span>Donor path</span>
          </div>

          <p className={styles.finalNote}>
            Built for campaigns that need to look credible before the first share.
          </p>
        </div>

        <div className={styles.finalActions}>
          <Link className={styles.primaryButton} href={campaignUrl}>
            View campaign
          </Link>
          <a className={styles.darkButton} href="#walkthrough">
            Plan your launch
          </a>
        </div>
      </section>

      <div className={styles.mobileDock} aria-label="Primary mobile actions">
        <Link href={campaignUrl}>View campaign</Link>
        <a href="#walkthrough">Plan your launch</a>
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
