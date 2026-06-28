import Link from "next/link";
import styles from "./page.module.css";

const campaignUrl = "/c/connect-atx-elite";

const readiness = [
  ["Campaign readiness", "Live operations", "100%"],
  ["Payout and ledger", "Donation recordkeeping", "99%"],
  ["Sponsor packages", "Recognition ready", "98%"],
  ["Share readiness", "Family + sponsor links", "100%"],
];

const operatingSystem = [
  {
    eyebrow: "Campaign pages",
    title: "Launch-ready pages",
    copy:
      "Polished fundraising pages with clear giving paths, sponsor recognition, mobile-first sections, and trust-first storytelling.",
  },
  {
    eyebrow: "Sponsor system",
    title: "Packages that make sense",
    copy:
      "Turn local businesses into visible supporters with clear tiers, recognition language, and sponsor-ready follow-up.",
  },
  {
    eyebrow: "Internal command center",
    title: "Know what is happening",
    copy:
      "Track readiness, campaign activity, ledger movement, and launch posture without digging through scattered tools.",
  },
  {
    eyebrow: "Family workflow",
    title: "Simple enough to share",
    copy:
      "Give families, coaches, and organizers one clean link with the language and proof they need to confidently send it out.",
  },
];

const launchSteps = [
  "Build the campaign foundation",
  "Shape the public trust layer",
  "Route sponsors to the right package",
  "Track what happens after launch",
];

const stakeholderPaths = [
  ["Teams and clubs", "Launch a polished fundraising page for team fees, travel, tournaments, uniforms, and season needs."],
  ["Schools and programs", "Give administrators a clear, credible way to support activities, clubs, athletics, and student groups."],
  ["Nonprofits", "Turn mission, proof, giving, and sponsor support into one organized campaign experience."],
  ["Sponsors", "Show businesses exactly how their support will be recognized and why it matters locally."],
];

const faqs = [
  ["Is FutureFunded only for sports teams?", "No. The platform is built for youth programs, schools, clubs, nonprofits, and community campaigns."],
  ["Can sponsors support through the platform?", "Yes. Campaigns can present sponsor tiers, sponsor language, and recognition paths so businesses understand where they fit."],
  ["Does it replace a donation link?", "It replaces the lonely payment link with a full campaign experience: story, trust, sponsor paths, share tools, and operational follow-up."],
  ["Is the public page appropriate for families and sponsors?", "Yes. The page is designed to feel credible, mobile-first, and easy to understand before someone gives or shares."],
];

export default function Home() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.nav}>
          <Link className={styles.brand} href="/">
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
            <a className={styles.ghostButton} href="#handoff">Contact</a>
            <Link className={styles.orangeButton} href={campaignUrl}>Launch</Link>
          </div>
        </div>

        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Premium fundraising platform</p>
            <h1>Fundraising that earns trust before the first gift.</h1>
            <p className={styles.lede}>
              FutureFunded helps teams, schools, clubs, and community programs launch polished fundraising campaigns with sponsor pathways, donor confidence, and operational clarity.
            </p>

            <div className={styles.heroActions}>
              <Link className={styles.orangeButtonLarge} href={campaignUrl}>Start campaign</Link>
              <a className={styles.whiteButton} href="#platform">See the platform</a>
              <a className={styles.textButton} href="#handoff">Book walkthrough</a>
            </div>

            <div className={styles.trustRail} aria-label="Platform trust signals">
              <span>Secure checkout ready</span>
              <span>Sponsor-ready pages</span>
              <span>Mobile-first launch</span>
            </div>
          </div>

          <aside className={styles.commandCard} aria-label="Campaign operations preview">
            <div className={styles.commandHeader}>
              <span>Campaign operating layer</span>
              <strong>One system for the full fundraising motion.</strong>
            </div>

            <div className={styles.progressStack}>
              {readiness.map(([label, detail, value]) => (
                <div className={styles.progressItem} key={label}>
                  <div>
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </div>
                  <span>{value}</span>
                  <i style={{ inlineSize: value }} />
                </div>
              ))}
            </div>

            <div className={styles.commandGrid}>
              <div>
                <span>01</span>
                <strong>Launch page</strong>
                <p>Story, goal, sponsor packages, and payment path ready.</p>
              </div>
              <div>
                <span>02</span>
                <strong>Sponsor clarity</strong>
                <p>Families see purpose and partners see a real ask.</p>
              </div>
              <div>
                <span>03</span>
                <strong>Share playbook</strong>
                <p>Mobile-ready links for family, donors, and sponsors.</p>
              </div>
              <div>
                <span>04</span>
                <strong>Track momentum</strong>
                <p>Progress, activity, receipts, and follow-up visibility.</p>
              </div>
            </div>
          </aside>
        </div>

        <div className={styles.proofStrip}>
          <div>
            <strong>Built for the people who need fundraising to look organized.</strong>
            <span>Families, directors, sponsors, and administrators all need clarity before they commit.</span>
          </div>
          <div>
            <strong>1</strong>
            <span>Public campaign hub instead of scattered links.</span>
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
            FutureFunded turns the messy parts of grassroots fundraising into a coherent product surface: a campaign page, sponsor marketplace, donor path, share system, and organizer workflow.
          </p>
        </div>

        <div className={styles.osGrid}>
          <div className={styles.darkPanel}>
            <span>System of record</span>
            <h3>Every campaign starts with operational clarity.</h3>
            <p>
              Campaigns should explain the need, show the goal, guide supporters, and give sponsors a credible path to participate.
            </p>
            <ul>
              <li>Campaign page: story, media, goal, giving path</li>
              <li>Sponsor workflow: packages, recognition, requests</li>
              <li>Share engine: supporter links, QR prompts, outreach copy</li>
            </ul>
          </div>

          <div className={styles.osCards}>
            {operatingSystem.map((item) => (
              <article className={styles.osCard} key={item.title}>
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
          <h2>From rough fundraiser to public-ready launch.</h2>
          <p>
            FutureFunded is designed around the real handoff between organizers, families, sponsors, and donors.
          </p>

          <div className={styles.steps}>
            {launchSteps.map((step, index) => (
              <article key={step}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{step}</strong>
                <p>
                  {index === 0 && "Define the program, goal, donor story, media, and urgent need."}
                  {index === 1 && "Present the campaign with trust, sponsor context, and share-ready copy."}
                  {index === 2 && "Give businesses a clear path to support with recognition and follow-up."}
                  {index === 3 && "Keep organizers aware of campaign activity, readiness, and next steps."}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} id="sponsors">
        <div className={styles.marketGrid}>
          <div className={styles.sectionHeaderLeft}>
            <p className={styles.kicker}>Sponsor marketplace</p>
            <h2>Make sponsorship easy to understand and approve.</h2>
            <p>
              Sponsorship should feel clear, respectful, and easy to support. FutureFunded helps organizations present partner opportunities with defined value, recognition expectations, and a clean sponsor path.
            </p>
          </div>

          <article className={styles.sponsorCard}>
            <span>Community</span>
            <h3>Local Partner</h3>
            <p>Entry-level recognition for small businesses, families, and community supporters.</p>
            <ul>
              <li>Campaign recognition</li>
              <li>Supporter-facing thank you placement</li>
              <li>Simple follow-up workflow</li>
            </ul>
            <a href="#handoff">Review option</a>
          </article>

          <article className={`${styles.sponsorCard} ${styles.featuredSponsor}`}>
            <span>Featured</span>
            <h3>Featured Sponsor</h3>
            <p>Higher-visibility placement for businesses that want a clear connection to the program.</p>
            <ul>
              <li>Featured sponsor card</li>
              <li>Recognition on campaign page</li>
              <li>Local sponsor CTA</li>
            </ul>
            <a href="#handoff">Explore package</a>
          </article>

          <article className={styles.sponsorCard}>
            <span>Season</span>
            <h3>Season Partner</h3>
            <p>Premium support path for larger partners, annual programs, or multi-team campaigns.</p>
            <ul>
              <li>Season-level positioning</li>
              <li>Custom recognition language</li>
              <li>Professional approval-friendly summary</li>
            </ul>
            <a href="#handoff">Discuss fit</a>
          </article>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.centerHeader}>
          <p className={styles.kicker}>Built for the fundraising ecosystem</p>
          <h2>Every stakeholder gets a clearer path.</h2>
          <p>The platform is structured for the people who actually decide, give, approve, share, and manage the campaign.</p>
        </div>

        <div className={styles.pathGrid}>
          {stakeholderPaths.map(([title, copy]) => (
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
            Bring a campaign goal, team or organization name, and the type of support you need. We will walk through the campaign page, sponsor flow, donor path, and launch plan.
          </p>
          <div className={styles.heroActions}>
            <Link className={styles.orangeButtonLarge} href={campaignUrl}>Start campaign</Link>
            <a className={styles.whiteButtonDark} href="mailto:hello@getfuturefunded.com">Ask about sponsorship</a>
          </div>
        </div>

        <form className={styles.contactCard}>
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
          <button type="button">Get launch support</button>
          <p>Sponsor-safe language, public campaign credibility, and secure payment flow are handled as one launch experience.</p>
        </form>
      </section>

      <section className={styles.section}>
        <div className={styles.centerHeader}>
          <p className={styles.kicker}>Buyer confidence</p>
          <h2>Questions teams, schools, sponsors, and organizers ask before they launch.</h2>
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
        </div>
        <div>
          <Link className={styles.orangeButtonLarge} href={campaignUrl}>Start campaign</Link>
          <a className={styles.whiteButtonDark} href="#handoff">Book walkthrough</a>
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
          <a href="#workflow">Live example</a>
          <a href="#handoff">Contact</a>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Refund policy</a>
        </nav>
      </footer>
    </main>
  );
}
