import Link from "next/link";
import styles from "./page.module.css";

const campaignUrl = "/c/connect-atx-elite";
const contactMail = "mailto:hello@getfuturefunded.com?subject=FutureFunded%20launch%20walkthrough";

const readiness = [
  { label: "Campaign page", detail: "Story, goal, giving path", score: "100%" },
  { label: "Sponsor path", detail: "Packages and recognition", score: "98%" },
  { label: "Donor confidence", detail: "Trust, proof, checkout route", score: "100%" },
  { label: "Organizer visibility", detail: "Ledger, activity, readiness", score: "99%" },
];

const productCards = [
  {
    eyebrow: "Public campaign hub",
    title: "A premium page families are proud to share.",
    copy: "Replace scattered links with one campaign surface built around story, credibility, giving, sponsors, and follow-up.",
  },
  {
    eyebrow: "Sponsor operating layer",
    title: "Turn vague sponsorship into clear packages.",
    copy: "Give businesses simple tiers, recognition language, and a credible reason to support the program locally.",
  },
  {
    eyebrow: "Organizer command center",
    title: "Know what is ready before launch day.",
    copy: "Track launch posture, donation activity, sponsor movement, and campaign readiness without digging through disconnected tools.",
  },
  {
    eyebrow: "Donor trust system",
    title: "Make the next step obvious.",
    copy: "Use strong hierarchy, transparent impact language, mobile-first CTAs, and checkout-ready flows to reduce donor hesitation.",
  },
];

const launchSteps = [
  {
    step: "01",
    title: "Package the campaign",
    copy: "Shape the goal, story, team context, sponsor ask, and launch message into one polished system.",
  },
  {
    step: "02",
    title: "Publish the trust layer",
    copy: "Show proof, impact, recognition, secure giving language, and share-ready content in one place.",
  },
  {
    step: "03",
    title: "Route donors and sponsors",
    copy: "Give families a simple donor path and businesses a clear sponsorship path without confusing the ask.",
  },
  {
    step: "04",
    title: "Track launch momentum",
    copy: "Keep organizers close to activity, receipts, sponsor follow-up, and readiness signals after launch.",
  },
];

const sponsorTiers = [
  {
    label: "Community",
    title: "Local Partner",
    price: "$250+",
    fit: "Families, small businesses, and neighborhood supporters",
    copy: "Entry-level recognition for supporters who want to help the campaign look active, local, and community-backed.",
    outcome: "Public thank-you placement with simple follow-up language.",
    items: ["Campaign recognition", "Supporter-facing thank you", "Simple sponsor follow-up"],
    cta: "Review option",
  },
  {
    label: "Featured",
    title: "Featured Sponsor",
    price: "$500+",
    fit: "Local brands that want a visible community tie-in",
    copy: "Higher-visibility placement for businesses that want a stronger connection to the program and a clearer sponsor story.",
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
    copy: "Premium support path for organizations that want season-level visibility and a more formal approval-friendly summary.",
    outcome: "Season-level positioning with custom recognition language.",
    items: ["Season-level positioning", "Custom recognition language", "Approval-friendly summary"],
    cta: "Discuss fit",
  },
];

const audiencePaths = [
  ["Teams", "Launch a credible fundraiser for team fees, travel, tournaments, uniforms, meals, and season needs."],
  ["Schools", "Give administrators and families a polished way to support clubs, activities, athletics, and student groups."],
  ["Nonprofits", "Turn mission, proof, giving, and sponsor support into one organized campaign experience."],
  ["Sponsors", "Show businesses exactly how support is recognized and why the campaign matters locally."],
];

const faqs = [
  ["Is FutureFunded only for sports teams?", "No. It is built for teams, schools, clubs, nonprofits, youth programs, and community campaigns."],
  ["Can sponsors support through the platform?", "Yes. Campaigns can present sponsor tiers, recognition language, and clear sponsor paths."],
  ["Does it replace a donation link?", "It replaces a lonely payment link with a full campaign experience: story, trust, sponsor paths, share tools, and operational follow-up."],
  ["Is the public page appropriate for families and sponsors?", "Yes. The page is designed to feel credible, mobile-first, and easy to understand before someone gives or shares."],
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
            <a href="#sponsors">Sponsors</a>
            <a href="#workflow">Workflow</a>
            <Link href={campaignUrl}>Demo</Link>
          </nav>

          <div className={styles.navActions}>
            <a className={styles.navGhost} href="#handoff">Contact</a>
            <Link className={styles.navCta} href={campaignUrl}>Live demo</Link>
          </div>
        </header>

        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Premium fundraising platform</p>
            <h1>Launch fundraising campaigns people trust.</h1>
            <p className={styles.lede}>
              FutureFunded helps teams, schools, clubs, and nonprofits turn fundraising into a polished campaign system with sponsor pathways, donor confidence, and operational clarity.
            </p>

            <div className={styles.heroActions}>
              <Link className={styles.primaryButton} href={campaignUrl}>View live campaign</Link>
              <a className={styles.secondaryButton} href="#platform">See platform</a>
              <a className={styles.textButton} href="#handoff">Book walkthrough</a>
            </div>

            <div className={styles.trustRail} aria-label="Platform trust signals">
              <span>Secure checkout path</span>
              <span>Sponsor-ready pages</span>
              <span>Mobile-first donor UX</span>
            </div>
          </div>

          <aside className={styles.commandCard} aria-label="FutureFunded campaign operating system preview">
            <div className={styles.commandTop}>
              <span>Campaign OS</span>
              <strong>One operating layer for launch, giving, sponsors, and follow-up.</strong>
            </div>

            <div className={styles.scoreCard}>
              <div>
                <span>Launch readiness</span>
                <strong>99%</strong>
              </div>
              <p>Public page, sponsor path, donor journey, and organizer visibility are aligned before the link goes out.</p>
            </div>

            <div className={styles.progressStack}>
              {readiness.map((item) => (
                <div className={styles.progressItem} key={item.label}>
                  <div>
                    <strong>{item.label}</strong>
                    <small>{item.detail}</small>
                  </div>
                  <span>{item.score}</span>
                  <i style={{ inlineSize: item.score }} />
                </div>
              ))}
            </div>

            <div className={styles.commandGrid}>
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

        <div className={styles.proofStrip} aria-label="FutureFunded positioning">
          <div className={styles.proofLead}>
            <strong>Built for organizers who need fundraising to look credible.</strong>
            <span>Families, directors, sponsors, and administrators need clarity before they commit.</span>
          </div>
          <div>
            <strong>1</strong>
            <span>Campaign hub instead of scattered links.</span>
          </div>
          <div>
            <strong>24/7</strong>
            <span>Mobile-ready access for supporters.</span>
          </div>
          <div>
            <strong>4</strong>
            <span>Core flows: donate, sponsor, share, follow up.</span>
          </div>
        </div>
      </section>

      <section className={styles.section} id="platform">
        <div className={styles.sectionHeader}>
          <p className={styles.kicker}>Platform architecture</p>
          <h2>A fundraising operating system, not another donation button.</h2>
          <p>
            FutureFunded turns grassroots fundraising into a coherent product surface: campaign page, sponsor marketplace, donor path, share system, and organizer workflow.
          </p>
        </div>

        <div className={styles.platformGrid}>
          <article className={styles.darkPanel}>
            <span>System of record</span>
            <h3>Every campaign starts with operational clarity.</h3>
            <p>
              A strong campaign should explain the need, show the goal, guide supporters, and give sponsors a credible path to participate.
            </p>
            <ul>
              <li>Campaign story, goal, proof, and giving path</li>
              <li>Sponsor tiers, recognition, and approval language</li>
              <li>Share prompts, QR-ready messaging, and follow-up</li>
            </ul>
          </article>

          <div className={styles.productGrid}>
            {productCards.map((item) => (
              <article className={styles.productCard} key={item.title}>
                <span>{item.eyebrow}</span>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.workflow} id="workflow">
        <div className={styles.workflowInner}>
          <p className={styles.kickerDark}>Launch workflow</p>
          <h2>From rough fundraiser to public-ready campaign.</h2>
          <p>
            FutureFunded is designed around the real handoff between organizers, families, sponsors, and donors.
          </p>

          <div className={styles.steps}>
            {launchSteps.map((item) => (
              <article key={item.step}>
                <span>{item.step}</span>
                <strong>{item.title}</strong>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} id="sponsors">
        <div className={styles.marketGrid}>
          <div className={styles.marketIntro}>
            <div>
              <p className={styles.kicker}>Sponsor marketplace</p>
              <h2>Make sponsorship easy to understand and approve.</h2>
              <p>
                Sponsorship should feel clear, respectful, and easy to support. FutureFunded turns partner asks into defined packages with value, recognition, and approval-friendly context.
              </p>
            </div>

            <div className={styles.marketProof} aria-label="Sponsor marketplace proof points">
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
                <span>{tier.label}</span>
                <h3>{tier.title}</h3>

                <div className={styles.sponsorPriceRow}>
                  <strong>{tier.price}</strong>
                  <small>{tier.fit}</small>
                </div>

                <p>{tier.copy}</p>

                <div className={styles.sponsorMeta}>
                  <span>Best outcome</span>
                  <strong>{tier.outcome}</strong>
                </div>

                <ul>
                  {tier.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <a href="#handoff">{tier.cta}</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.centerHeader}>
          <p className={styles.kicker}>Built for the fundraising ecosystem</p>
          <h2>Every stakeholder gets a clearer path.</h2>
          <p>The platform is structured for the people who decide, give, approve, share, and manage the campaign.</p>
        </div>

        <div className={styles.pathGrid}>
          {audiencePaths.map(([title, copy]) => (
            <article key={title}>
              <span>{title.slice(0, 2).toUpperCase()}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.walkthrough} id="handoff">
        <div className={styles.walkthroughPanel}>
          <p className={styles.kickerDark}>Private walkthrough</p>
          <h2>See how FutureFunded turns fundraising into a launch-ready system.</h2>
          <p>
            Bring a campaign goal, team or organization name, and the type of support you need. We will walk through the public campaign page, sponsor flow, donor path, and launch plan.
          </p>

          <div className={styles.handoffPills} aria-label="Walkthrough agenda">
            <span>Campaign story</span>
            <span>Sponsor path</span>
            <span>Donor trust</span>
            <span>Launch checklist</span>
          </div>

          <div className={styles.heroActions}>
            <Link className={styles.primaryButton} href={campaignUrl}>View live campaign</Link>
            <a className={styles.darkButton} href={contactMail}>Ask about sponsorship</a>
          </div>
        </div>

        <form className={styles.contactCard}>
          <div className={styles.contactHeader}>
            <span>Launch intake</span>
            <h3>Tell us what you are raising for.</h3>
            <p>Use this as the first step toward a polished public campaign and sponsor-ready launch plan.</p>
          </div>

          <div>
            <label htmlFor="name">Name</label>
            <input id="name" name="name" placeholder="Your name" />
          </div>
          <div>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="org">Organization</label>
            <input id="org" name="org" placeholder="Team, school, club, nonprofit" />
          </div>
          <div>
            <label htmlFor="timeline">Launch timeline</label>
            <select id="timeline" name="timeline" defaultValue="">
              <option value="" disabled>Select one</option>
              <option>This week</option>
              <option>This month</option>
              <option>Planning ahead</option>
            </select>
          </div>
          <label className={styles.fullField} htmlFor="details">
            What are you trying to fund?
            <textarea id="details" name="details" placeholder="Tell us about the campaign, sponsor needs, launch date, or platform goals." />
          </label>
          <a className={styles.formButton} href={contactMail}>Get launch support</a>
          <p>Sponsor-safe language, public campaign credibility, and secure payment flow are handled as one launch experience.</p>
        </form>
      </section>

      <section className={styles.section}>
        <div className={styles.centerHeader}>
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
          <h2>Launch with the credibility of a real product.</h2>
          <p>
            FutureFunded helps organizers replace scattered links with polished fundraising experiences families, donors, sponsors, and administrators can understand quickly.
          </p>
          <div className={styles.ctaProof} aria-label="Launch package includes">
            <span>Campaign page</span>
            <span>Sponsor package</span>
            <span>Donor path</span>
          </div>
        </div>
        <div>
          <Link className={styles.primaryButton} href={campaignUrl}>View live campaign</Link>
          <a className={styles.darkButton} href="#handoff">Book walkthrough</a>
        </div>
      </section>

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
          <a href="#handoff">Contact</a>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Refund policy</a>
        </nav>
      </footer>
    </main>
  );
}
