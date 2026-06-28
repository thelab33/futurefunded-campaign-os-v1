import Link from "next/link";
import styles from "./page.module.css";

const campaignUrl = "/c/connect-atx-elite";

const proofCards = [
  ["Campaign hub", "A polished page that explains the ask before someone gives."],
  ["Sponsor path", "Local businesses can understand packages, recognition, and next steps."],
  ["Share-ready", "Families get a clean link that feels credible on mobile."],
  ["Operator clarity", "Organizers know what to check before and after launch."],
];

const platformCards = [
  {
    title: "Campaign pages",
    copy: "Launch with story, proof, goal clarity, secure giving, and sponsor context in one public experience.",
  },
  {
    title: "Sponsor packages",
    copy: "Turn sponsorship into a clear, approval-friendly offer for local businesses and community partners.",
  },
  {
    title: "Launch workflow",
    copy: "Give families, coaches, and organizers a simple path to share, verify, and follow up.",
  },
  {
    title: "Operator handoff",
    copy: "Document the exact links, first-donation checklist, and safe rollback notes before going public.",
  },
];

const sponsorTiers = [
  ["Community", "$250+", "Local recognition for families, small businesses, and supporters."],
  ["Featured", "$500+", "Higher-visibility sponsor placement with campaign recognition."],
  ["Season", "$1,000+", "Premium sponsor position for partners supporting the larger season."],
];

const faqs = [
  ["Who is FutureFunded built for?", "Teams, schools, clubs, nonprofits, and community programs that need a credible fundraising campaign."],
  ["Is this different from a donation link?", "Yes. It combines the story, sponsor path, secure giving, share tools, and operator handoff into one experience."],
  ["Can sponsors use it?", "Yes. Sponsors get clearer packages, recognition language, and a professional path to support."],
  ["Is the campaign page still separate?", "Yes. The platform homepage lives at / and the live campaign remains at /c/connect-atx-elite."],
];

export default function Home() {
  return (
    <main data-ff-homepage-v16f="true" className={styles.page}>
      <header className={styles.nav}>
        <Link className={styles.brand} href="/">
          <span>F</span>
          <strong>FutureFunded</strong>
          <small>Fundraising infrastructure</small>
        </Link>

        <nav aria-label="Homepage navigation">
          <a href="#platform">Platform</a>
          <a href="#sponsors">Sponsors</a>
          <a href="#workflow">Workflow</a>
          <Link href={campaignUrl}>Live demo</Link>
        </nav>

        <div className={styles.navActions}>
          <a href="mailto:hello@getfuturefunded.com">Contact</a>
          <Link href={campaignUrl}>View campaign</Link>
        </div>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>Premium fundraising platform</p>
          <h1>Launch fundraising campaigns people understand, trust, and share.</h1>
          <p>
            FutureFunded gives teams, schools, clubs, and nonprofits a polished launch system for public campaign pages, sponsor packages, secure giving, and operator handoff.
          </p>

          <div className={styles.actions}>
            <Link className={styles.primary} href={campaignUrl}>View live campaign</Link>
            <a className={styles.secondary} href="#platform">See the system</a>
            <a className={styles.textLink} href="mailto:hello@getfuturefunded.com">Plan your launch</a>
          </div>

          <div className={styles.trustRail}>
            <span>Secure checkout ready</span>
            <span>Sponsor-ready packages</span>
            <span>Mobile-first share UX</span>
          </div>
        </div>

        <aside className={styles.command}>
          <p>Campaign operating layer</p>
          <h2>One operating layer for campaign pages, sponsors, giving, and follow-up.</h2>

          <div className={styles.meter}>
            <div>
              <strong>Launch readiness</strong>
              <span>99%</span>
            </div>
            <i />
          </div>

          <div className={styles.commandTabs}>
            <span>Page</span>
            <span>Sponsor</span>
            <span>Ledger</span>
            <span>Share</span>
          </div>

          <div className={styles.commandGrid}>
            <article>
              <strong>Public page</strong>
              <small>Story, proof, goal, and giving path.</small>
            </article>
            <article>
              <strong>Sponsors</strong>
              <small>Defined packages with recognition.</small>
            </article>
            <article>
              <strong>Family</strong>
              <small>Shareable link for people ready to help.</small>
            </article>
            <article>
              <strong>Admin</strong>
              <small>Launch clarity for organizers.</small>
            </article>
          </div>
        </aside>
      </section>

      <section className={styles.proof}>
        {proofCards.map(([title, copy], index) => (
          <article key={title}>
            <span>{index + 1}</span>
            <strong>{title}</strong>
            <p>{copy}</p>
          </article>
        ))}
      </section>

      <section className={styles.centerSection}>
        <p className={styles.kicker}>Why this exists</p>
        <h2>Trust disappears when fundraising feels improvised.</h2>
        <p>
          FutureFunded gives every campaign a clearer story, stronger proof, cleaner sponsor path, and a page supporters can understand fast.
        </p>
      </section>

      <section className={styles.platform} id="platform">
        <div className={styles.darkPanel}>
          <p>Platform architecture</p>
          <h2>A fundraising operating layer, not another donation button.</h2>
          <ul>
            <li>Campaign page: story, goal, proof, media, giving path</li>
            <li>Sponsor system: clear package, recognition, approval language</li>
            <li>Organizer workflow: readiness, activity, ledger movement, follow-up</li>
          </ul>
        </div>

        <div className={styles.cardGrid}>
          {platformCards.map((card) => (
            <article key={card.title}>
              <h3>{card.title}</h3>
              <p>{card.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.campaignPreview}>
        <div>
          <p className={styles.kicker}>Live campaign surface</p>
          <h2>The campaign becomes the product.</h2>
          <p>
            The public page is where the campaign becomes real: clear enough for families, credible enough for sponsors, and simple enough for mobile donors.
          </p>
          <Link className={styles.primary} href={campaignUrl}>Open live campaign</Link>
        </div>

        <div className={styles.pulseCard}>
          <p>Live season pulse</p>
          <h3>Families are helping close the gap.</h3>
          <div className={styles.statGrid}>
            <span><strong>$11,850</strong>raised so far</span>
            <span><strong>$8,150</strong>still needed</span>
            <span><strong>59%</strong>funded</span>
          </div>
          <i />
        </div>
      </section>

      <section className={styles.workflow} id="workflow">
        <p className={styles.kickerDark}>Launch workflow</p>
        <h2>From rough fundraiser to public-ready launch.</h2>
        <div>
          {["Package the campaign", "Publish the page", "Route sponsors", "Track momentum"].map((step, index) => (
            <article key={step}>
              <span>0{index + 1}</span>
              <strong>{step}</strong>
              <p>
                {index === 0 && "Shape the goal, story, sponsor path, and urgency into a shareable launch plan."}
                {index === 1 && "Give donors and sponsors one polished page with clear next steps."}
                {index === 2 && "Move families, sponsors, donors, and organizers into the right action."}
                {index === 3 && "Keep activity, receipts, sponsor follow-up, and readiness signals organized."}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.sponsors} id="sponsors">
        <div>
          <p className={styles.kicker}>Sponsor marketplace</p>
          <h2>Turn sponsorship into a package businesses can approve.</h2>
          <p>
            Give businesses a clear price, defined recognition, local context, and an easy reason to say yes.
          </p>
        </div>

        {sponsorTiers.map(([name, price, copy]) => (
          <article key={name}>
            <span>{name}</span>
            <h3>{price}</h3>
            <p>{copy}</p>
            <ul>
              <li>Campaign recognition</li>
              <li>Sponsor-ready language</li>
              <li>Simple follow-up path</li>
            </ul>
            <Link href={campaignUrl}>View sponsor flow</Link>
          </article>
        ))}
      </section>

      <section className={styles.handoff}>
        <div className={styles.darkPanel}>
          <p>Private walkthrough</p>
          <h2>See how FutureFunded turns fundraising into a launch-ready system.</h2>
          <p>
            Bring the campaign goal, organization name, and support needs. We will walk through the campaign page, sponsor packages, giving path, and launch plan.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={campaignUrl}>View campaign</Link>
            <a className={styles.secondaryDark} href="mailto:hello@getfuturefunded.com">Discuss sponsors</a>
          </div>
        </div>

        <form className={styles.form}>
          <p className={styles.kicker}>Launch intake</p>
          <h3>Tell us what you are raising for.</h3>
          <label>
            Name
            <input placeholder="Your name" />
          </label>
          <label>
            Email
            <input type="email" placeholder="you@example.com" />
          </label>
          <label>
            Organization
            <input placeholder="Team, school, club, nonprofit" />
          </label>
          <label>
            Launch timeline
            <select defaultValue="">
              <option value="" disabled>Select one</option>
              <option>This week</option>
              <option>This month</option>
              <option>Planning ahead</option>
            </select>
          </label>
          <label className={styles.full}>
            What are you trying to fund?
            <textarea placeholder="Share the campaign goal, sponsor needs, launch date, or branch plan." />
          </label>
          <button type="button">Start launch plan</button>
        </form>
      </section>

      <section className={styles.faq}>
        <p className={styles.kicker}>Buyer confidence</p>
        <h2>Questions serious organizers ask before they share the link.</h2>
        <div>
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
          <h2>Launch the campaign with product-level credibility.</h2>
          <p>
            FutureFunded helps organizers replace scattered links with a campaign experience families, sponsors, donors, and administrators can understand quickly.
          </p>
        </div>
        <div className={styles.actions}>
          <Link className={styles.primary} href={campaignUrl}>View campaign</Link>
          <a className={styles.secondaryDark} href="mailto:hello@getfuturefunded.com">Plan launch</a>
        </div>
      </section>

      <footer className={styles.footer}>
        <strong>FutureFunded</strong>
        <span>Premium fundraising infrastructure for teams, schools, clubs, nonprofits, and community programs.</span>
        <nav>
          <a href="#platform">Platform</a>
          <Link href={campaignUrl}>Live example</Link>
          <a href="mailto:hello@getfuturefunded.com">Contact</a>
        </nav>
      </footer>
    </main>
  );
}
