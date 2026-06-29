import Link from "next/link";
import styles from "./page.module.css";

const operatingCards = [
  {
    number: "01",
    title: "Campaign hub",
    text: "A premium public page that explains the ask, the goal, and the path to trust.",
  },
  {
    number: "02",
    title: "Sponsor path",
    text: "Local businesses get clear packages, recognition, and a simple next step.",
  },
  {
    number: "03",
    title: "Share-ready",
    text: "Families can share a polished campaign link that feels credible on mobile.",
  },
  {
    number: "04",
    title: "Operator clarity",
    text: "Organizers know what to check before and after launch.",
  },
];

const workflow = [
  ["Package", "Shape the campaign story, sponsor path, and urgency into a shareable launch plan."],
  ["Publish", "Give donors and sponsors one polished page with clear next steps."],
  ["Route", "Move families, sponsors, and organizers into the right action quickly."],
  ["Track", "Keep activity, receipts, sponsor follow-up, and readiness signals organized."],
];

const sponsorTiers = [
  {
    tier: "Community",
    price: "$250+",
    title: "Local recognition for families and small businesses.",
    points: ["Campaign recognition", "Sponsor-ready language", "Simple follow-up path"],
  },
  {
    tier: "Featured",
    price: "$500+",
    title: "Higher-visibility sponsor placement with campaign recognition.",
    points: ["Sponsor card", "Campaign placement", "Follow-up workflow"],
  },
  {
    tier: "Season",
    price: "$1,000+",
    title: "Premium sponsor position for partners supporting the larger season.",
    points: ["Season-level placement", "Sponsor recognition", "Simple launch path"],
  },
];

const proofStats = [
  ["1 page", "Campaign, sponsor, giving, and follow-up"],
  ["4 flows", "Donate, sponsor, share, and operator clarity"],
  ["0 clutter", "One public story supporters can understand"],
];

const faqs = [
  "Who is FutureFunded built for?",
  "Is this different from a donation link?",
  "Can sponsors use it?",
  "Is the campaign page still separate?",
];

export default function Home() {
  return (
    <main
      className={styles.page}
      data-ff-homepage-v16i="true"
      data-ff-homepage-source-v17d="true"
    >
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="FutureFunded homepage">
          <span className={styles.brandMark}>FF</span>
          <span className={styles.brandText}>
            <strong>FutureFunded</strong>
            <span>Fundraising infrastructure</span>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Homepage navigation">
          <a href="#platform">Platform</a>
          <a href="#sponsors">Sponsors</a>
          <a href="#workflow">Workflow</a>
          <Link href="/c/connect-atx-elite">Live demo</Link>
        </nav>

        <div className={styles.headerActions}>
          <a href="#launch">Contact</a>
          <Link className={styles.headerCta} href="/c/connect-atx-elite">
            View campaign
          </Link>
        </div>
      </header>

      <section className={styles.hero} id="platform" aria-labelledby="homepage-hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>Premium fundraising platform</p>
          <h1 id="homepage-hero-title">Campaign pages that make giving feel obvious.</h1>
          <p className={styles.heroLead}>
            FutureFunded turns a team, school, club, or nonprofit fundraiser into a polished
            launch system supporters can understand, sponsors can trust, and organizers can run.
          </p>

          <div className={styles.heroActions}>
            <Link className={styles.primaryCta} href="/c/connect-atx-elite">
              View live campaign
            </Link>
            <a className={styles.secondaryCta} href="#workflow">
              See the system
            </a>
            <a className={styles.textCta} href="#launch">
              Plan your launch
            </a>
          </div>

          <div className={styles.trustStrip} aria-label="Platform trust highlights">
            <span>Secure checkout ready</span>
            <span>Sponsor-ready packages</span>
            <span>Mobile-first share UX</span>
          </div>
        </div>

        <aside className={styles.commandCenter} aria-label="Campaign operating layer preview">
          <div className={styles.commandGlow} />
          <div className={styles.commandHeader}>
            <span>Campaign operating layer</span>
            <strong>Live-ready</strong>
          </div>
          <h2>One operating layer for pages, sponsors, giving, and follow-up.</h2>

          <div className={styles.readiness}>
            <div>
              <span>Launch readiness</span>
              <strong>99%</strong>
            </div>
            <i aria-hidden="true" />
          </div>

          <div className={styles.commandTabs} aria-label="Operating layer tabs">
            <span>Page</span>
            <span>Sponsor</span>
            <span>Ledger</span>
            <span>Share</span>
          </div>

          <div className={styles.commandGrid}>
            <div>
              <strong>Public page</strong>
              <span>Story, proof, goal, and giving path.</span>
            </div>
            <div>
              <strong>Sponsors</strong>
              <span>Defined packages with recognition.</span>
            </div>
            <div>
              <strong>Family</strong>
              <span>Shareable link for people ready to help.</span>
            </div>
            <div>
              <strong>Admin</strong>
              <span>Launch clarity for organizers.</span>
            </div>
          </div>
        </aside>
      </section>

      <section className={styles.operatingCards} aria-label="Platform outcomes">
        {operatingCards.map((card) => (
          <article key={card.number} className={styles.operatingCard}>
            <span>{card.number}</span>
            <h2>{card.title}</h2>
            <p>{card.text}</p>
          </article>
        ))}
      </section>

      <section className={styles.why} aria-labelledby="why-title">
        <p className={styles.sectionKicker}>Why this exists</p>
        <h2 id="why-title">Trust disappears when fundraising feels improvised.</h2>
        <p>
          FutureFunded gives every campaign a clearer story, stronger proof, cleaner sponsor
          path, and a page supporters can understand fast.
        </p>
      </section>

      <section className={styles.architecture} aria-label="Platform architecture">
        <article className={styles.architectureLead}>
          <p>Platform architecture</p>
          <h2>A fundraising operating layer, not another donation button.</h2>
          <div>
            <span>Campaign page: story, goal, proof, media, giving path</span>
            <span>Sponsor system: clear packages, recognition, approval language</span>
            <span>Organizer workflow: readiness, activity, ledger movement, follow-up</span>
          </div>
        </article>

        <div className={styles.architectureGrid}>
          <article>
            <h3>Campaign pages</h3>
            <p>Launch with story, proof, goal clarity, secure giving, and sponsor context in one public experience.</p>
          </article>
          <article>
            <h3>Sponsor packages</h3>
            <p>Turn sponsorship into a clear, approval-friendly offer for local businesses and community partners.</p>
          </article>
          <article>
            <h3>Launch workflow</h3>
            <p>Give families, coaches, and organizers a simple path to share, verify, and follow up.</p>
          </article>
          <article>
            <h3>Operator handoff</h3>
            <p>Document the exact links, first-donation checklist, and safe rollback notes before going public.</p>
          </article>
        </div>
      </section>

      <section className={styles.liveSurface} aria-label="Live campaign surface">
        <div>
          <p className={styles.sectionKicker}>Live campaign surface</p>
          <h2>The campaign becomes the product.</h2>
          <p>
            The public page is where the campaign becomes real: clear enough for families,
            credible enough for sponsors, and simple enough for mobile donors.
          </p>
          <Link className={styles.primaryCta} href="/c/connect-atx-elite">
            Open live campaign
          </Link>
        </div>

        <div className={styles.pulseCard}>
          <span>Live season pulse</span>
          <strong>Families are helping close the gap.</strong>
          <div className={styles.pulseStats}>
            <span><b>$11,850</b> raised so far</span>
            <span><b>$8,150</b> still needed</span>
            <span><b>59%</b> funded</span>
          </div>
          <i aria-hidden="true" />
        </div>
      </section>

      <section className={styles.workflow} id="workflow" aria-labelledby="workflow-title">
        <p className={styles.darkKicker}>Launch workflow</p>
        <h2 id="workflow-title">From rough fundraiser to public-ready launch.</h2>
        <div className={styles.workflowGrid}>
          {workflow.map(([title, text], index) => (
            <article key={title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.sponsors} id="sponsors" aria-labelledby="sponsors-title">
        <div className={styles.sponsorIntro}>
          <p className={styles.sectionKicker}>Sponsor marketplace</p>
          <h2 id="sponsors-title">Turn sponsorship into a package businesses can approve.</h2>
          <p>Give businesses a clear price, defined recognition, local context, and an easy reason to say yes.</p>
        </div>

        <div className={styles.tierGrid}>
          {sponsorTiers.map((tier) => (
            <article key={tier.tier} className={styles.tierCard}>
              <span>{tier.tier}</span>
              <strong>{tier.price}</strong>
              <h3>{tier.title}</h3>
              <ul>
                {tier.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <Link href="/c/connect-atx-elite">View sponsor flow</Link>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.launchSystem} id="launch" aria-label="Launch intake">
        <article className={styles.walkthrough}>
          <p>Private walkthrough</p>
          <h2>See how FutureFunded turns fundraising into a launch-ready system.</h2>
          <span>
            Bring the campaign goal, organization name, and support needs. We will walk through
            the campaign page, sponsor packages, giving path, and launch plan.
          </span>
          <div>
            <Link className={styles.primaryCta} href="/c/connect-atx-elite">View campaign</Link>
            <a className={styles.darkButton} href="#sponsors">Discuss sponsors</a>
          </div>
        </article>

        <form className={styles.intakeCard}>
          <p className={styles.sectionKicker}>Launch intake</p>
          <h2>Tell us what you are raising for.</h2>

          <div className={styles.formGrid}>
            <label>
              Name
              <input name="name" placeholder="Your name" />
            </label>
            <label>
              Email
              <input name="email" type="email" placeholder="you@example.com" />
            </label>
            <label>
              Organization
              <input name="organization" placeholder="Team, school, club, nonprofit" />
            </label>
            <label>
              Launch timeline
              <select name="timeline" defaultValue="">
                <option value="" disabled>Select one</option>
                <option>This week</option>
                <option>This month</option>
                <option>Exploring options</option>
              </select>
            </label>
          </div>

          <label>
            What are you trying to fund?
            <textarea name="goal" placeholder="Share the campaign goal, sponsor needs, launch date, or branch plan." />
          </label>

          <button type="button">Start launch plan</button>
        </form>
      </section>

      <section className={styles.proofBand} aria-label="Proof metrics">
        {proofStats.map(([value, label]) => (
          <article key={value}>
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>

      <section className={styles.faq} aria-labelledby="faq-title">
        <p className={styles.sectionKicker}>Buyer confidence</p>
        <h2 id="faq-title">Questions serious organizers ask before they share the link.</h2>
        <div>
          {faqs.map((faq) => (
            <details key={faq}>
              <summary>{faq}</summary>
              <p>
                FutureFunded is built to make the campaign easier to understand, easier to share,
                and easier to operate before and after launch.
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.finalCta}>
        <div>
          <p>Launch with trust</p>
          <h2>Launch the campaign with product-level credibility.</h2>
          <span>
            FutureFunded helps organizers replace scattered links with a campaign experience
            families, sponsors, donors, and administrators can understand quickly.
          </span>
        </div>
        <div>
          <Link className={styles.primaryCta} href="/c/connect-atx-elite">View campaign</Link>
          <a className={styles.darkButton} href="#launch">Plan launch</a>
        </div>
      </section>

      <footer className={styles.footer}>
        <strong>FutureFunded</strong>
        <span>Premium fundraising infrastructure for teams, schools, clubs, nonprofits, and community programs.</span>
        <nav aria-label="Footer navigation">
          <a href="#platform">Platform</a>
          <Link href="/c/connect-atx-elite">Live example</Link>
          <a href="#launch">Contact</a>
        </nav>
      </footer>
    </main>
  );
}
