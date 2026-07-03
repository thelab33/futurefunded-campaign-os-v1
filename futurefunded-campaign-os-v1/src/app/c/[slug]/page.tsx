/* eslint-disable @next/next/no-img-element */

type ImpactOption = {
  amount: string;
  title: string;
  body: string;
};

type ProofCard = {
  icon: string;
  title: string;
  body: string;
};

type Supporter = {
  initials: string;
  name: string;
  note: string;
  amount: string;
  when: string;
};

type GalleryItem = {
  title: string;
  caption: string;
  src?: string;
  tone?: "navy" | "orange" | "light";
};

const campaign = {
  teamName: "Connect ATX Elite",
  location: "Austin, TX",
  goal: 20_000,
  raised: 11_850,
  stillNeeded: 8_150,
  families: 143,
  fundedPercent: 59,
  recentGifts: 3,
  averageGift: 83,
};

const impactOptions: ImpactOption[] = [
  {
    amount: "$10",
    title: "Hydration",
    body: "Hydration, recovery drinks, and quick snacks for long tournament days.",
  },
  {
    amount: "$25",
    title: "Meals",
    body: "Game-day meals that keep athletes fueled between brackets and road games.",
  },
  {
    amount: "$50",
    title: "Gear gap",
    body: "Uniform help, training items, bags, and player essentials.",
  },
  {
    amount: "$100",
    title: "Gym time",
    body: "Court rental and practice access that protects weekly development.",
  },
  {
    amount: "$250",
    title: "Travel boost",
    body: "Hotels, gas, meals, and travel relief for tournament weekends.",
  },
  {
    amount: "$500",
    title: "Season anchor",
    body: "Anchors a larger season need so the schedule stays stable.",
  },
];

const proofCards: ProofCard[] = [
  {
    icon: "V",
    title: "Verified funding picture",
    body: "Real photos, clear totals, and a story donors can understand fast.",
  },
  {
    icon: "C",
    title: "Contribution clarity",
    body: "Each gift option maps to a specific campaign need.",
  },
  {
    icon: "S",
    title: "Sponsor lane",
    body: "Businesses get an approval-friendly path to participate.",
  },
];

const trustCards: ProofCard[] = [
  {
    icon: "S",
    title: "Secure & encrypted checkout",
    body: "Donations are processed through a protected checkout flow.",
  },
  {
    icon: "V",
    title: "Verified support ledger",
    body: "Every gift supports a clear campaign need.",
  },
  {
    icon: "B",
    title: "Sponsor-ready packages",
    body: "Built for local businesses to support with confidence.",
  },
  {
    icon: "M",
    title: "Mobile share tools",
    body: "QR codes, links, and social sharing built in.",
  },
];

const supporters: Supporter[] = [
  {
    initials: "AF",
    name: "ATX family",
    note: "Helping keep athletes equipped for the season.",
    amount: "$50",
    when: "recent",
  },
  {
    initials: "CS",
    name: "Community sponsor",
    note: "Supporting road weekends, meals, and travel.",
    amount: "$250",
    when: "recent",
  },
  {
    initials: "PS",
    name: "Program supporter",
    note: "Backing practice access and court time.",
    amount: "$100",
    when: "recent",
  },
];


function svgDataUri(svg: string) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function teamArt(title: string, caption: string, seed = 0) {
  const accent = seed % 2 === 0 ? "#ff521b" : "#ffb21a";
  const jersey = seed % 2 === 0 ? "#f6b31a" : "#ffbf22";
  const court = seed % 3 === 0 ? "#e7b36c" : "#d99c56";

  return svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 1440 960" role="img">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff9f1"/>
          <stop offset="46%" stop-color="#f1e4d1"/>
          <stop offset="100%" stop-color="#071a3a"/>
        </linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${court}"/>
          <stop offset="100%" stop-color="#9f6230"/>
        </linearGradient>
        <radialGradient id="glow" cx="76%" cy="14%" r="62%">
          <stop offset="0%" stop-color="${accent}" stop-opacity=".54"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#071a3a" stop-opacity="0"/>
          <stop offset="100%" stop-color="#071a3a" stop-opacity=".9"/>
        </linearGradient>
      </defs>

      <rect width="1440" height="960" rx="58" fill="url(#wall)"/>
      <rect width="1440" height="960" rx="58" fill="url(#glow)"/>

      <g opacity=".2">
        <rect x="90" y="92" width="1260" height="430" rx="34" fill="#ffffff"/>
        <path d="M110 190h1220M110 290h1220M110 390h1220M110 490h1220" stroke="#071a3a" stroke-width="2"/>
        <path d="M280 105v400M520 105v400M760 105v400M1000 105v400M1240 105v400" stroke="#071a3a" stroke-width="2"/>
      </g>

      <g opacity=".24">
        <rect x="150" y="132" width="132" height="54" rx="14" fill="#071a3a"/>
        <rect x="318" y="132" width="132" height="54" rx="14" fill="${accent}"/>
        <rect x="486" y="132" width="132" height="54" rx="14" fill="#071a3a"/>
        <rect x="654" y="132" width="132" height="54" rx="14" fill="${accent}"/>
        <rect x="822" y="132" width="132" height="54" rx="14" fill="#071a3a"/>
        <rect x="990" y="132" width="132" height="54" rx="14" fill="${accent}"/>
      </g>

      <rect x="0" y="520" width="1440" height="440" fill="url(#floor)"/>
      <path d="M0 660h1440M0 820h1440M180 520v440M420 520v440M660 520v440M900 520v440M1140 520v440" stroke="#fff3df" stroke-width="3" opacity=".28"/>
      <circle cx="720" cy="742" r="158" fill="none" stroke="#fff3df" stroke-width="6" opacity=".36"/>
      <path d="M430 520c82 62 178 94 290 94s208-32 290-94" fill="none" stroke="#fff3df" stroke-width="6" opacity=".28"/>

      <g transform="translate(260 238)">
        <g transform="translate(0 48)">
          <rect x="0" y="88" width="126" height="300" rx="54" fill="${jersey}"/>
          <rect x="24" y="168" width="78" height="168" rx="22" fill="#071a3a" opacity=".14"/>
          <circle cx="63" cy="44" r="43" fill="#704626"/>
          <rect x="38" y="136" width="50" height="42" rx="12" fill="#071a3a" opacity=".95"/>
        </g>

        <g transform="translate(154 0)">
          <rect x="0" y="96" width="134" height="352" rx="58" fill="${jersey}"/>
          <rect x="26" y="188" width="82" height="182" rx="24" fill="#071a3a" opacity=".14"/>
          <circle cx="67" cy="46" r="46" fill="#7b4a27"/>
          <rect x="41" y="146" width="52" height="44" rx="12" fill="#071a3a" opacity=".95"/>
        </g>

        <g transform="translate(322 38)">
          <rect x="0" y="94" width="128" height="316" rx="56" fill="${jersey}"/>
          <rect x="25" y="176" width="78" height="166" rx="22" fill="#071a3a" opacity=".14"/>
          <circle cx="64" cy="46" r="44" fill="#7a4a28"/>
          <rect x="39" y="144" width="50" height="42" rx="12" fill="#071a3a" opacity=".95"/>
        </g>

        <g transform="translate(482 -10)">
          <rect x="0" y="100" width="138" height="370" rx="60" fill="${jersey}"/>
          <rect x="27" y="196" width="84" height="190" rx="24" fill="#071a3a" opacity=".14"/>
          <circle cx="69" cy="48" r="48" fill="#724523"/>
          <rect x="42" y="152" width="54" height="46" rx="13" fill="#071a3a" opacity=".95"/>
        </g>

        <g transform="translate(658 56)">
          <rect x="0" y="90" width="126" height="292" rx="54" fill="${jersey}"/>
          <rect x="24" y="166" width="78" height="158" rx="22" fill="#071a3a" opacity=".14"/>
          <circle cx="63" cy="44" r="43" fill="#7a4a28"/>
          <rect x="38" y="136" width="50" height="42" rx="12" fill="#071a3a" opacity=".95"/>
        </g>
      </g>

      <g transform="translate(1068 562)">
        <circle cx="92" cy="92" r="90" fill="${accent}"/>
        <circle cx="92" cy="92" r="58" fill="none" stroke="#ffffff" stroke-width="10" opacity=".88"/>
        <path d="M8 92h168M92 8v168" stroke="#ffffff" stroke-width="10" opacity=".88"/>
      </g>

      <rect y="548" width="1440" height="412" fill="url(#shade)"/>

      <g transform="translate(84 690)">
        <rect width="650" height="172" rx="30" fill="#071a3a" opacity=".96"/>
        <text x="36" y="58" fill="#ff521b" font-family="Arial, sans-serif" font-size="24" font-weight="900" letter-spacing="3">
          CONNECT ATX ELITE
        </text>
        <text x="36" y="116" fill="#ffffff" font-family="Arial, sans-serif" font-size="56" font-weight="900">
          ${title}
        </text>
        <text x="36" y="150" fill="#dce7f5" font-family="Arial, sans-serif" font-size="24" font-weight="800">
          ${caption}
        </text>
      </g>
    </svg>
  `);
}

const heroArt = teamArt("Connect ATX Elite", "Live season status", 1);

const gallery: GalleryItem[] = [
  {
    title: "6th Grade Gold",
    caption: "Development squad",
    src: teamArt("6th Grade Gold", "Development squad", 1),
  },
  {
    title: "7th Grade Gold",
    caption: "Tournament-ready",
    src: teamArt("7th Grade Gold", "Tournament-ready", 2),
  },
  {
    title: "7th Grade Black",
    caption: "Road weekends",
    src: teamArt("7th Grade Black", "Road weekends", 3),
  },
  {
    title: "8th Grade Black",
    caption: "Compete together",
    src: teamArt("8th Grade Black", "Compete together", 4),
  },
  {
    title: "8th Grade Gold",
    caption: "Season growth",
    src: teamArt("8th Grade Gold", "Season growth", 5),
  },
  {
    title: "Community backing",
    caption: "Local partners & fans",
    tone: "navy",
  },
  {
    title: "Funding progress",
    caption: "59% funded",
    tone: "light",
  },
];

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ConnectATXCampaignPage() {
  return (
    <main className="ffPage ffPage--singleAuthority">
      <style dangerouslySetInnerHTML={{ __html: styles }} />

      <header className="ffHeader">
        <div className="ffShell ffHeader__inner">
          <a className="ffBrand" href="#" aria-label="Connect ATX Elite campaign home">
            <span className="ffBrand__mark" aria-hidden="true">
              FF
            </span>
            <span>
              <strong>Connect ATX Elite</strong>
              <small>Powered by FutureFunded</small>
            </span>
          </a>

          <nav className="ffNav" aria-label="Campaign navigation">
            <a href="#give">Give</a>
            <a href="#impact">Impact</a>
            <a href="#sponsors">Sponsors</a>
            <a href="#updates">Updates</a>
            <a href="#about">About</a>
          </nav>

          <div className="ffHeader__actions">
            <a className="ffSecure" href="#give">
              <span aria-hidden="true">⌂</span> Secure checkout
            </a>
            <a className="ffButton ffButton--primary" href="#give">
              <span aria-hidden="true">▣</span> Give securely
            </a>
          </div>
        </div>
      </header>

      <section className="ffShell ffHero" aria-labelledby="campaign-title">
        <div className="ffHero__copy">
          <div className="ffBadgeStack">
            <span className="ffBadge ffBadge--green">✓ Verified season campaign</span>
            <span className="ffMiniSource">
              <span>F</span> Powered by FutureFunded
            </span>
          </div>

          <h1 id="campaign-title">
            Fund the season.
            <span>Back the athletes.</span>
          </h1>

          <p>
            A verified Austin youth basketball campaign helping families, sponsors, alumni,
            and neighbors cover gym time, tournament fees, meals, gear, and travel.
          </p>

          <div className="ffHero__buttons">
            <a className="ffButton ffButton--primary ffButton--large" href="#give">
              <span aria-hidden="true">▣</span> Give securely
            </a>
            <a className="ffButton ffButton--ghost ffButton--large" href="#share">
              Share campaign
            </a>
          </div>
        </div>

        <div className="ffHero__mediaCard">
          <img
            src={heroArt}
            alt="Connect ATX Elite athletes standing together after a basketball event"
          />
          <div className="ffMediaCaption">
            <span>Live season status</span>
            <strong>Connect ATX Elite</strong>
          </div>
        </div>

        <aside className="ffHub" aria-label="Campaign hub">
          <h2>Campaign hub</h2>

          <div className="ffHubItem">
            <span>P</span>
            <div>
              <strong>Preparation</strong>
              <small>Equip & train</small>
            </div>
          </div>

          <div className="ffHubItem">
            <span>R</span>
            <div>
              <strong>Road weekends</strong>
              <small>Travel & compete</small>
            </div>
          </div>

          <div className="ffHubItem">
            <span>C</span>
            <div>
              <strong>Community backing</strong>
              <small>Local support</small>
            </div>
          </div>

          <div className="ffHubProgress">
            <small>Funding progress</small>
            <strong>{campaign.fundedPercent}% funded</strong>
            <div
              className="ffProgress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={campaign.fundedPercent}
            >
              <span style={{ width: `${campaign.fundedPercent}%` }} />
            </div>
          </div>
        </aside>
      </section>

      <section className="ffShell ffStats" aria-label="Campaign stats">
        <article className="ffStatCard">
          <span>$</span>
          <div>
            <strong>$11.8K</strong>
            <small>Raised</small>
          </div>
        </article>

        <article className="ffStatCard">
          <span>S</span>
          <div>
            <strong>$8.2K</strong>
            <small>Still needed</small>
          </div>
        </article>

        <article className="ffStatCard">
          <span>F</span>
          <div>
            <strong>{campaign.families}</strong>
            <small>Families backing</small>
          </div>
        </article>

        <article className="ffStatCard ffStatCard--active">
          <span>F</span>
          <div>
            <strong>{campaign.fundedPercent}%</strong>
            <small>Funded</small>
          </div>
        </article>
      </section>

      <section className="ffShell ffTrustStrip" aria-label="Trust signals">
        {trustCards.map((card) => (
          <article className="ffTrustStrip__item" key={card.title}>
            <span>{card.icon}</span>
            <div>
              <strong>{card.title}</strong>
              <p>{card.body}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="ffShell ffImpactLayout" id="impact">
        <aside className="ffPulse">
          <p>Live season pulse</p>
          <h2>Families are helping close the gap.</h2>
          <span>
            The fund is already covering pieces of the season. The next wave helps protect the
            schedule so athletes can show up prepared, supported, and focused.
          </span>

          <div className="ffPulse__amount">
            <strong>$11.8k</strong>
            <small>raised so far</small>
          </div>

          <div className="ffPulse__bar">
            <span />
          </div>

          <dl>
            <div>
              <dt>Still needed</dt>
              <dd>$8,150</dd>
            </div>
            <div>
              <dt>Funded</dt>
              <dd>59%</dd>
            </div>
            <div>
              <dt>Families</dt>
              <dd>143</dd>
            </div>
          </dl>
        </aside>

        <div className="ffImpact" id="give">
          <p className="ffEyebrow">Choose your impact</p>
          <h2>Choose your impact.</h2>
          <p className="ffSectionLead">
            Clean options, clear outcomes, and a faster path from interest to action.
          </p>

          <div className="ffImpactGrid">
            {impactOptions.map((option) => (
              <article className="ffImpactCard" key={option.title}>
                <small>{option.amount}</small>
                <h3>{option.title}</h3>
                <p>{option.body}</p>
                <a href="#give" className="ffButton ffButton--primary ffButton--pill">
                  <span aria-hidden="true">▣</span> Give now
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ffShell ffProof" aria-label="Donor trust">
        {proofCards.map((card) => (
          <article className="ffProofCard" key={card.title}>
            <span>{card.icon}</span>
            <div>
              <strong>{card.title}</strong>
              <p>{card.body}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="ffShell ffDashboard" id="updates">
        <article className="ffPanel ffTotals">
          <p className="ffPanelKicker">Verified campaign totals</p>
          <h2>Campaign progress at a glance.</h2>

          <dl className="ffTotals__rows">
            <div>
              <dt>Goal</dt>
              <dd>{money(campaign.goal)}</dd>
            </div>
            <div>
              <dt>Raised</dt>
              <dd>{money(campaign.raised)}</dd>
            </div>
            <div>
              <dt>Still needed</dt>
              <dd>{money(campaign.stillNeeded)}</dd>
            </div>
          </dl>

          <div className="ffProgress ffProgress--large" aria-hidden="true">
            <span style={{ width: `${campaign.fundedPercent}%` }} />
          </div>

          <div className="ffMiniStats">
            <div>
              <strong>{campaign.families}</strong>
              <small>Families backing</small>
            </div>
            <div>
              <strong>{campaign.recentGifts}</strong>
              <small>Recent gifts</small>
            </div>
            <div>
              <strong>${campaign.averageGift}</strong>
              <small>Average gift</small>
            </div>
          </div>
        </article>

        <article className="ffPanel ffLedger">
          <div className="ffPanelHeader">
            <div>
              <p className="ffPanelKicker">Recent support ledger</p>
              <h2>Latest supporters</h2>
            </div>
            <a href="#updates">View all</a>
          </div>

          <div className="ffLedger__list">
            {supporters.map((supporter) => (
              <article className="ffLedgerRow" key={supporter.name}>
                <span>{supporter.initials}</span>
                <strong>{supporter.name}</strong>
                <p>{supporter.note}</p>
                <b>{supporter.amount}</b>
                <small>{supporter.when}</small>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="ffShell ffProgramGrid" id="about">
        <article className="ffPanel ffProgram">
          <p className="ffPanelKicker ffPanelKicker--blue">Inside the program</p>
          <h2>Built around real season needs.</h2>
          <p>
            A premium fundraising page should make the program feel organized, specific, and easy to
            support from any phone.
          </p>

          <div className="ffProgram__list">
            <div>
              <span>P</span>
              <strong>Player development</strong>
              <small>Focused practice access, coaching time, and skill-building support.</small>
            </div>
            <div>
              <span>T</span>
              <strong>Team culture</strong>
              <small>Building leaders, not just athletes.</small>
            </div>
            <div>
              <span>C</span>
              <strong>Competition</strong>
              <small>Road weekends, tournament play, travel, meals, and hotels.</small>
            </div>
            <div>
              <span>C</span>
              <strong>Community</strong>
              <small>Rooted in Austin and powered by families, sponsors, and supporters.</small>
            </div>
          </div>
        </article>

        <article className="ffPanel ffGallery">
          <div className="ffGallery__header">
            <div>
              <p className="ffPanelKicker">Campaign gallery</p>
              <h2>Connect ATX Elite</h2>
            </div>
            <span>59% funded</span>
          </div>

          <div className="ffGalleryGrid">
            {gallery.map((item) => (
              <article
                className={`ffGalleryCard ${item.tone ? `ffGalleryCard--${item.tone}` : ""}`}
                key={item.title}
              >
                {item.src ? (
                  <img src={item.src} alt={`${item.title} campaign moment`} />
                ) : null}
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.caption}</small>
                </div>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="ffShell ffSponsors" id="sponsors">
        <p className="ffEyebrow">Sponsor packages</p>
        <h2>Back the season with a sponsor package.</h2>
        <p className="ffSectionLead">
          Approval-friendly packages for local businesses that want visible community impact.
        </p>

        <div className="ffSponsorGrid">
          <article className="ffSponsorCard">
            <p>Community</p>
            <h3>Community Partner</h3>
            <strong>$300</strong>
            <span>Support visible weekly needs like meals, hydration, gym access, and family relief.</span>
            <ul>
              <li>Sponsor wall recognition</li>
              <li>Campaign placement</li>
              <li>Family-safe thank-you follow-up</li>
            </ul>
            <a href="#give">Select this tier</a>
          </article>

          <article className="ffSponsorCard ffSponsorCard--featured">
            <em>Most popular</em>
            <p>Most helpful</p>
            <h3>Featured Sponsor</h3>
            <strong>$750</strong>
            <span>
              Help cover tournament fees, travel needs, and team essentials with higher campaign
              visibility.
            </span>
            <ul>
              <li>Featured sponsor card</li>
              <li>Reviewed sponsor recognition</li>
              <li>Sponsor follow-up workflow</li>
            </ul>
            <a href="#give">Select this tier</a>
          </article>

          <article className="ffSponsorCard">
            <p>Season</p>
            <h3>Season Sponsor</h3>
            <strong>$1,500</strong>
            <span>
              Anchor a major season need and help protect access for athletes across multiple
              squads.
            </span>
            <ul>
              <li>Higher-visibility recognition</li>
              <li>Season-level placement</li>
              <li>Custom sponsor spotlight</li>
            </ul>
            <a href="#give">Select this tier</a>
          </article>
        </div>
      </section>

      <section className="ffShell ffShare" id="share">
        <div>
          <p>Share the mission</p>
          <h2>Share it with someone who believes in these kids.</h2>
        </div>

        <div className="ffShare__actions" aria-label="Share options">
          <a href="#">Copy link</a>
          <a href="#">Text</a>
          <a href="#">Email</a>
          <a href="#">Social</a>
          <a className="ffButton ffButton--primary" href="#give">
            ▣ Give securely
          </a>
          <a href="#">Share campaign</a>
        </div>

        <div className="ffQr" aria-label="Campaign QR placeholder">
          <span>▦</span>
          <small>
            Scan to share
            <br />
            getfuturefunded.co
          </small>
        </div>
      </section>

      <section className="ffShell ffFaq">
        <p className="ffEyebrow">Questions? We’ve got answers.</p>
        <h2>Quick answers.</h2>

        <div className="ffFaqGrid">
          <details>
            <summary>Is checkout secure?</summary>
            <p>Yes. Donations move through a protected checkout flow designed for donor trust.</p>
          </details>
          <details>
            <summary>Where does support go?</summary>
            <p>Support helps cover gym time, travel, meals, gear, tournament costs, and season needs.</p>
          </details>
          <details>
            <summary>Can businesses sponsor?</summary>
            <p>Yes. Local sponsors can choose a package and receive clear recognition options.</p>
          </details>
          <details>
            <summary>Will I get a receipt?</summary>
            <p>Checkout and confirmation flows can provide receipt details after a completed gift.</p>
          </details>
        </div>
      </section>

      <footer className="ffFooter">
        <div className="ffShell ffFooter__inner">
          <div>
            <strong>Connect ATX Elite</strong>
            <small>Austin, TX</small>
          </div>

          <p>
            FutureFunded — premium fundraising infrastructure for teams, schools, clubs, nonprofits,
            and sponsors.
          </p>

          <nav aria-label="Footer navigation">
            <a href="#give">Give</a>
            <a href="#impact">Impact</a>
            <a href="#updates">Updates</a>
            <a href="#sponsors">Sponsors</a>
            <a href="#share">Share</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}

const styles = `
.ffPage.ffPage--singleAuthority {
  --ff-bg: #fbf7ef;
  --ff-bg-soft: #fffaf3;
  --ff-surface: rgba(255, 255, 255, 0.92);
  --ff-surface-strong: #ffffff;
  --ff-navy: #071a3a;
  --ff-navy-2: #0b2348;
  --ff-orange: #ff4f16;
  --ff-orange-2: #ff6a2a;
  --ff-green: #25a55a;
  --ff-mint: #dff8ea;
  --ff-line: rgba(7, 26, 58, 0.12);
  --ff-line-strong: rgba(7, 26, 58, 0.18);
  --ff-text: #061735;
  --ff-muted: #536070;
  --ff-faint: #7b8494;
  --ff-shadow: 0 20px 60px rgba(7, 26, 58, 0.12);
  --ff-shadow-soft: 0 12px 30px rgba(7, 26, 58, 0.09);
  --ff-radius: 24px;
  --ff-radius-lg: 34px;
  --ff-radius-sm: 16px;
  --ff-shell: 1280px;
  --ff-font: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.ffPage.ffPage--singleAuthority,
.ffPage.ffPage--singleAuthority * {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

.ffPage.ffPage--singleAuthority {
  margin: 0;
  background:
    radial-gradient(circle at 20% -10%, rgba(255, 79, 22, 0.12), transparent 32rem),
    radial-gradient(circle at 85% 15%, rgba(7, 26, 58, 0.08), transparent 28rem),
    var(--ff-bg);
  color: var(--ff-text);
  font-family: var(--ff-font);
  text-rendering: geometricPrecision;
}

.ffPage.ffPage--singleAuthority a {
  color: inherit;
  text-decoration: none;
}

.ffPage.ffPage--singleAuthority img {
  display: block;
  width: 100%;
  max-width: 100%;
}

.ffPage {
  min-height: 100vh;
  overflow-x: clip;
}

.ffShell {
  width: min(calc(100% - 40px), var(--ff-shell));
  margin-inline: auto;
}

.ffHeader {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(255, 255, 255, 0.82);
  border-bottom: 1px solid var(--ff-line);
  backdrop-filter: blur(18px);
}

.ffHeader__inner {
  min-height: 72px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 28px;
}

.ffBrand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-width: max-content;
}

.ffBrand__mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: #fff;
  color: var(--ff-navy);
  border: 2px solid var(--ff-navy);
  font-weight: 950;
  font-size: 12px;
  letter-spacing: -0.04em;
}

.ffBrand strong,
.ffBrand small {
  display: block;
  line-height: 1.05;
}

.ffBrand strong {
  font-size: 16px;
  text-transform: uppercase;
  letter-spacing: -0.03em;
}

.ffBrand small {
  margin-top: 2px;
  color: var(--ff-muted);
  font-size: 11px;
  font-weight: 750;
}

.ffNav {
  display: flex;
  justify-content: center;
  gap: clamp(18px, 3vw, 54px);
  font-weight: 900;
  font-size: 13px;
}

.ffNav a {
  opacity: 0.94;
}

.ffNav a:hover {
  color: var(--ff-orange);
}

.ffHeader__actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
}

.ffSecure {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--ff-muted);
  font-size: 13px;
  font-weight: 800;
}

.ffButton {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border-radius: 12px;
  padding: 0 20px;
  font-size: 13px;
  font-weight: 950;
  letter-spacing: -0.01em;
  border: 1px solid transparent;
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}

.ffButton:hover {
  transform: translateY(-1px);
}

.ffButton--primary {
  color: #fff;
  background: linear-gradient(135deg, var(--ff-orange), var(--ff-orange-2));
  box-shadow: 0 14px 30px rgba(255, 79, 22, 0.28);
}

.ffButton--ghost {
  background: var(--ff-surface-strong);
  border-color: var(--ff-line-strong);
  box-shadow: var(--ff-shadow-soft);
}

.ffButton--large {
  min-height: 58px;
  padding-inline: 34px;
  border-radius: 14px;
  font-size: 15px;
}

.ffButton--pill {
  min-height: 34px;
  width: 100%;
  border-radius: 999px;
  font-size: 12px;
}

.ffHero {
  display: grid;
  grid-template-columns: minmax(280px, 1.05fr) minmax(360px, 0.92fr) 220px;
  gap: 28px;
  align-items: center;
  padding-block: 58px 28px;
}

.ffHero__copy {
  max-width: 620px;
}

.ffBadgeStack {
  display: grid;
  justify-items: start;
  gap: 9px;
  margin-bottom: 22px;
}

.ffBadge,
.ffMiniSource {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 900;
  line-height: 1;
}

.ffBadge {
  padding: 8px 12px;
}

.ffBadge--green {
  color: #0f6732;
  background: var(--ff-mint);
}

.ffMiniSource {
  color: var(--ff-navy);
}

.ffMiniSource span {
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: #fff;
  background: #61b7d8;
  font-size: 11px;
  font-weight: 950;
}

.ffHero h1 {
  margin: 0;
  color: var(--ff-navy);
  font-size: clamp(56px, 8vw, 96px);
  line-height: 0.9;
  letter-spacing: -0.085em;
  font-weight: 1000;
}

.ffHero h1 span {
  display: block;
  color: var(--ff-orange);
}

.ffHero__copy p {
  max-width: 560px;
  margin: 22px 0 0;
  color: var(--ff-muted);
  font-size: clamp(16px, 1.7vw, 19px);
  line-height: 1.75;
  font-weight: 650;
}

.ffHero__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 34px;
}

.ffHero__mediaCard {
  position: relative;
  overflow: hidden;
  min-height: 360px;
  border-radius: 24px;
  border: 1px solid rgba(7, 26, 58, 0.16);
  background: var(--ff-navy);
  box-shadow: var(--ff-shadow);
}

.ffHero__mediaCard img {
  height: 100%;
  min-height: 360px;
  object-fit: cover;
}

.ffMediaCaption {
  position: absolute;
  inset-inline: 18px;
  bottom: 18px;
  padding: 20px 22px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(135deg, rgba(7, 26, 58, 0.94), rgba(7, 26, 58, 0.78));
  backdrop-filter: blur(12px);
}

.ffMediaCaption span,
.ffMediaCaption strong {
  display: block;
}

.ffMediaCaption span {
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  font-weight: 850;
}

.ffMediaCaption strong {
  margin-top: 4px;
  font-size: 17px;
  font-weight: 950;
}

.ffHub {
  align-self: stretch;
  display: grid;
  gap: 13px;
  padding: 18px;
  border: 1px solid var(--ff-line);
  border-radius: 24px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffHub h2 {
  margin: 0 0 2px;
  font-size: 15px;
  letter-spacing: -0.03em;
}

.ffHubItem,
.ffHubProgress {
  border: 1px solid var(--ff-line);
  background: var(--ff-surface-strong);
  border-radius: 16px;
  padding: 16px;
}

.ffHubItem {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ffHubItem > span {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  background: var(--ff-navy);
  font-weight: 950;
}

.ffHubItem strong,
.ffHubItem small {
  display: block;
}

.ffHubItem strong {
  font-size: 13px;
  font-weight: 950;
}

.ffHubItem small,
.ffHubProgress small {
  color: var(--ff-muted);
  font-size: 12px;
  font-weight: 700;
}

.ffHubProgress strong {
  display: block;
  margin: 4px 0 12px;
  font-size: 16px;
  font-weight: 950;
}

.ffProgress {
  overflow: hidden;
  height: 9px;
  border-radius: 999px;
  background: rgba(7, 26, 58, 0.14);
}

.ffProgress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--ff-orange), var(--ff-orange-2));
}

.ffStats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  padding-block: 0 20px;
}

.ffStatCard {
  min-height: 104px;
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 22px 24px;
  border: 1px solid var(--ff-line);
  border-radius: 18px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffStatCard > span {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 18px;
  color: #fff;
  background: linear-gradient(135deg, var(--ff-orange), var(--ff-orange-2));
  font-weight: 1000;
}

.ffStatCard strong,
.ffStatCard small {
  display: block;
}

.ffStatCard strong {
  font-size: 34px;
  line-height: 0.95;
  letter-spacing: -0.06em;
}

.ffStatCard small {
  margin-top: 8px;
  font-weight: 900;
}

.ffStatCard--active {
  border-color: rgba(37, 165, 90, 0.72);
  box-shadow: 0 18px 40px rgba(37, 165, 90, 0.08), var(--ff-shadow-soft);
}

.ffTrustStrip,
.ffProof {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0;
  overflow: hidden;
  border: 1px solid var(--ff-line);
  border-radius: 18px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffTrustStrip__item {
  display: flex;
  gap: 18px;
  padding: 22px 24px;
  border-right: 1px solid var(--ff-line);
}

.ffTrustStrip__item:last-child {
  border-right: 0;
}

.ffTrustStrip__item > span,
.ffProofCard > span {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 12px;
  color: #fff;
  background: var(--ff-navy);
  font-size: 13px;
  font-weight: 1000;
}

.ffTrustStrip strong,
.ffProofCard strong {
  display: block;
  font-size: 13px;
  line-height: 1.2;
  font-weight: 950;
}

.ffTrustStrip p,
.ffProofCard p {
  margin: 4px 0 0;
  color: var(--ff-muted);
  font-size: 13px;
  line-height: 1.45;
  font-weight: 650;
}

.ffImpactLayout {
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 30px;
  align-items: stretch;
  padding-block: 62px 24px;
}

.ffPulse {
  display: flex;
  flex-direction: column;
  min-height: 412px;
  padding: 30px;
  border-radius: 24px;
  color: #fff;
  background:
    radial-gradient(circle at 100% 0%, rgba(255, 79, 22, 0.28), transparent 18rem),
    linear-gradient(145deg, #101333, #052452 62%, #061735);
  box-shadow: var(--ff-shadow);
}

.ffPulse > p,
.ffEyebrow,
.ffPanelKicker {
  margin: 0 0 10px;
  color: var(--ff-orange);
  font-size: 12px;
  font-weight: 1000;
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.ffPulse h2,
.ffImpact h2,
.ffSponsors h2,
.ffFaq h2 {
  margin: 0;
  color: var(--ff-navy);
  font-size: clamp(30px, 3.2vw, 46px);
  line-height: 0.98;
  letter-spacing: -0.065em;
  font-weight: 1000;
}

.ffPulse h2 {
  color: #fff;
  max-width: 300px;
}

.ffPulse > span {
  display: block;
  margin-top: 22px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  line-height: 1.7;
  font-weight: 650;
}

.ffPulse__amount {
  margin-top: auto;
  padding-top: 26px;
}

.ffPulse__amount strong,
.ffPulse__amount small {
  display: block;
}

.ffPulse__amount strong {
  font-size: 48px;
  letter-spacing: -0.07em;
  line-height: 0.95;
}

.ffPulse__amount small {
  margin-top: 6px;
  color: rgba(255, 255, 255, 0.72);
  font-weight: 850;
}

.ffPulse__bar {
  overflow: hidden;
  height: 8px;
  margin-top: 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.24);
}

.ffPulse__bar span {
  display: block;
  width: 59%;
  height: 100%;
  border-radius: inherit;
  background: var(--ff-orange);
}

.ffPulse dl {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin: 24px 0 0;
}

.ffPulse dt,
.ffPulse dd {
  margin: 0;
}

.ffPulse dt {
  color: rgba(255, 255, 255, 0.66);
  font-size: 11px;
  font-weight: 850;
}

.ffPulse dd {
  margin-top: 5px;
  color: #fff;
  font-size: 16px;
  font-weight: 950;
}

.ffSectionLead {
  margin: 8px 0 0;
  color: var(--ff-muted);
  font-size: 15px;
  line-height: 1.6;
  font-weight: 650;
}

.ffImpactGrid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 22px;
}

.ffImpactCard {
  display: flex;
  flex-direction: column;
  min-height: 202px;
  padding: 20px;
  border: 1px solid var(--ff-line);
  border-radius: 18px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffImpactCard small {
  color: var(--ff-orange);
  font-size: 13px;
  font-weight: 1000;
}

.ffImpactCard h3 {
  margin: 7px 0 8px;
  color: var(--ff-navy);
  font-size: 23px;
  line-height: 1;
  letter-spacing: -0.055em;
  font-weight: 1000;
}

.ffImpactCard p {
  margin: 0 0 18px;
  color: var(--ff-muted);
  font-size: 13px;
  line-height: 1.5;
  font-weight: 650;
}

.ffImpactCard .ffButton {
  margin-top: auto;
}

.ffProof {
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  overflow: visible;
  border: 0;
  background: transparent;
  box-shadow: none;
  padding-block: 14px 28px;
}

.ffProofCard {
  display: flex;
  gap: 18px;
  padding: 22px;
  border: 1px solid var(--ff-line);
  border-radius: 18px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffDashboard {
  display: grid;
  grid-template-columns: 0.78fr 1.22fr;
  gap: 24px;
  padding-block: 0 42px;
}

.ffPanel {
  border: 1px solid var(--ff-line);
  border-radius: 20px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffTotals {
  padding: 26px;
}

.ffPanelKicker {
  margin-bottom: 8px;
  color: var(--ff-orange);
}

.ffPanelKicker--blue {
  color: var(--ff-navy);
}

.ffPanel h2 {
  margin: 0;
  color: var(--ff-navy);
  font-size: 23px;
  line-height: 1.05;
  letter-spacing: -0.045em;
  font-weight: 1000;
}

.ffTotals__rows {
  display: grid;
  gap: 14px;
  margin: 24px 0 22px;
}

.ffTotals__rows div {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--ff-line);
}

.ffTotals__rows dt,
.ffTotals__rows dd {
  margin: 0;
  font-size: 13px;
  font-weight: 900;
}

.ffTotals__rows dd {
  color: var(--ff-navy);
}

.ffProgress--large {
  height: 10px;
}

.ffMiniStats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 16px;
}

.ffMiniStats div {
  padding: 16px;
  border-radius: 14px;
  background: rgba(7, 26, 58, 0.04);
}

.ffMiniStats strong,
.ffMiniStats small {
  display: block;
}

.ffMiniStats strong {
  font-size: 18px;
  font-weight: 1000;
}

.ffMiniStats small {
  margin-top: 5px;
  color: var(--ff-muted);
  font-size: 12px;
  line-height: 1.25;
  font-weight: 800;
}

.ffLedger {
  padding: 24px;
}

.ffPanelHeader {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 18px;
}

.ffPanelHeader a {
  color: var(--ff-navy);
  font-size: 12px;
  font-weight: 950;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.ffLedger__list {
  display: grid;
  gap: 8px;
  margin-top: 22px;
}

.ffLedgerRow {
  display: grid;
  grid-template-columns: 38px minmax(120px, 0.62fr) minmax(160px, 1fr) auto auto;
  gap: 14px;
  align-items: center;
  padding: 13px 0;
  border-bottom: 1px solid var(--ff-line);
}

.ffLedgerRow:last-child {
  border-bottom: 0;
}

.ffLedgerRow span {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  color: #fff;
  background: var(--ff-navy);
  font-size: 11px;
  font-weight: 1000;
}

.ffLedgerRow strong {
  font-size: 13px;
  font-weight: 950;
}

.ffLedgerRow p {
  overflow: hidden;
  margin: 0;
  color: var(--ff-muted);
  font-size: 13px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ffLedgerRow b {
  color: var(--ff-navy);
  font-size: 13px;
  font-weight: 1000;
}

.ffLedgerRow small {
  color: var(--ff-faint);
  font-size: 12px;
  font-weight: 850;
}

.ffProgramGrid {
  display: grid;
  grid-template-columns: 0.8fr 2.1fr;
  gap: 24px;
  padding-block: 0 72px;
}

.ffProgram {
  padding: 26px;
}

.ffProgram > p:not(.ffPanelKicker) {
  color: var(--ff-muted);
  font-size: 14px;
  line-height: 1.65;
  font-weight: 650;
}

.ffProgram__list {
  display: grid;
  gap: 10px;
  margin-top: 24px;
}

.ffProgram__list div {
  display: grid;
  grid-template-columns: 36px 1fr;
  gap: 10px 14px;
  padding: 16px;
  border-radius: 16px;
  background: rgba(7, 26, 58, 0.04);
}

.ffProgram__list span {
  grid-row: span 2;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  background: var(--ff-navy);
  font-size: 12px;
  font-weight: 1000;
}

.ffProgram__list strong {
  font-size: 13px;
  font-weight: 1000;
}

.ffProgram__list small {
  color: var(--ff-muted);
  font-size: 12px;
  line-height: 1.35;
  font-weight: 750;
}

.ffGallery {
  padding: 26px;
}

.ffGallery__header {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 16px;
}

.ffGallery__header > span {
  border-radius: 999px;
  padding: 7px 11px;
  color: #16924c;
  background: #e2f8eb;
  font-size: 12px;
  font-weight: 950;
}

.ffGalleryGrid {
  display: grid;
  grid-template-columns: 1.65fr 1fr 1fr;
  grid-auto-rows: 132px;
  gap: 14px;
  margin-top: 26px;
}

.ffGalleryCard {
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  background: linear-gradient(180deg, #fff, #d9dbe0);
  box-shadow: inset 0 0 0 1px var(--ff-line);
}

.ffGalleryCard:first-child {
  grid-row: span 2;
}

.ffGalleryCard img {
  height: 100%;
  object-fit: cover;
}

.ffGalleryCard::after {
  content: "";
  position: absolute;
  inset: 35% 0 0;
  background: linear-gradient(180deg, transparent, rgba(7, 26, 58, 0.86));
}

.ffGalleryCard div {
  position: absolute;
  inset-inline: 16px;
  bottom: 14px;
  z-index: 2;
  color: #fff;
}

.ffGalleryCard strong,
.ffGalleryCard small {
  display: block;
}

.ffGalleryCard strong {
  font-size: 15px;
  line-height: 1.05;
  font-weight: 1000;
}

.ffGalleryCard small {
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.78);
  font-size: 12px;
  font-weight: 800;
}

.ffGalleryCard--navy {
  background: linear-gradient(145deg, #071a3a, #08285a);
}

.ffGalleryCard--navy::after,
.ffGalleryCard--light::after {
  display: none;
}

.ffGalleryCard--light {
  background: #fff;
}

.ffGalleryCard--light div {
  color: var(--ff-navy);
}

.ffGalleryCard--light small {
  color: var(--ff-muted);
}

.ffSponsors {
  padding-block: 0 72px;
}

.ffSponsorGrid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-top: 26px;
}

.ffSponsorCard {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 330px;
  padding: 28px;
  border: 1px solid var(--ff-line);
  border-radius: 22px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffSponsorCard--featured {
  border-color: var(--ff-orange);
  box-shadow: 0 20px 60px rgba(255, 79, 22, 0.14), var(--ff-shadow-soft);
}

.ffSponsorCard em {
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  min-width: 210px;
  border-radius: 999px;
  padding: 7px 14px;
  color: #fff;
  background: var(--ff-orange);
  text-align: center;
  font-size: 11px;
  font-style: normal;
  font-weight: 1000;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ffSponsorCard p {
  margin: 0 0 12px;
  color: var(--ff-muted);
  font-size: 12px;
  font-weight: 1000;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

.ffSponsorCard h3 {
  margin: 0;
  color: var(--ff-navy);
  font-size: 24px;
  line-height: 1;
  letter-spacing: -0.055em;
  font-weight: 1000;
}

.ffSponsorCard > strong {
  display: block;
  margin-top: 12px;
  color: var(--ff-orange);
  font-size: 34px;
  line-height: 1;
  letter-spacing: -0.06em;
  font-weight: 1000;
}

.ffSponsorCard > span {
  display: block;
  margin-top: 18px;
  color: var(--ff-muted);
  font-size: 14px;
  line-height: 1.55;
  font-weight: 650;
}

.ffSponsorCard ul {
  display: grid;
  gap: 9px;
  margin: 22px 0 24px;
  padding: 0;
  list-style: none;
}

.ffSponsorCard li {
  color: var(--ff-text);
  font-size: 13px;
  font-weight: 850;
}

.ffSponsorCard li::before {
  content: "✓";
  margin-right: 8px;
  color: #759100;
  font-weight: 1000;
}

.ffSponsorCard a {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  margin-top: auto;
  border-radius: 9px;
  color: #fff;
  background: var(--ff-navy);
  font-size: 13px;
  font-weight: 950;
}

.ffShare {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto auto;
  gap: 28px;
  align-items: center;
  min-height: 172px;
  padding: 34px 42px;
  border-radius: 24px;
  color: #fff;
  background:
    radial-gradient(circle at 82% 30%, rgba(255, 79, 22, 0.22), transparent 20rem),
    linear-gradient(135deg, #071a3a, #08285a);
  box-shadow: var(--ff-shadow);
}

.ffShare p {
  margin: 0 0 9px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
  font-weight: 1000;
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.ffShare h2 {
  margin: 0;
  max-width: 520px;
  color: #fff;
  font-size: clamp(30px, 4vw, 52px);
  line-height: 0.95;
  letter-spacing: -0.065em;
  font-weight: 1000;
}

.ffShare__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.ffShare__actions a:not(.ffButton) {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 0 18px;
  color: var(--ff-navy);
  background: #fff;
  font-size: 12px;
  font-weight: 950;
}

.ffQr {
  display: grid;
  justify-items: center;
  gap: 8px;
}

.ffQr span {
  width: 82px;
  height: 82px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: var(--ff-navy);
  background: #fff;
  font-size: 58px;
  line-height: 1;
}

.ffQr small {
  color: rgba(255, 255, 255, 0.78);
  text-align: center;
  font-size: 11px;
  font-weight: 850;
}

.ffFaq {
  padding-block: 54px 72px;
}

.ffFaqGrid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
  margin-top: 24px;
}

.ffFaq details {
  border: 1px solid var(--ff-line);
  border-radius: 16px;
  background: var(--ff-surface);
  box-shadow: var(--ff-shadow-soft);
}

.ffFaq summary {
  cursor: pointer;
  padding: 18px 22px;
  color: var(--ff-navy);
  font-size: 14px;
  font-weight: 950;
  list-style: none;
}

.ffFaq summary::-webkit-details-marker {
  display: none;
}

.ffFaq summary::after {
  content: "+";
  float: right;
  color: var(--ff-navy);
}

.ffFaq details[open] summary::after {
  content: "–";
}

.ffFaq details p {
  margin: 0;
  padding: 0 22px 20px;
  color: var(--ff-muted);
  font-size: 14px;
  line-height: 1.6;
  font-weight: 650;
}

.ffFooter {
  border-top: 1px solid var(--ff-line);
  background: rgba(255, 255, 255, 0.46);
}

.ffFooter__inner {
  display: grid;
  grid-template-columns: 180px 1fr auto;
  gap: 34px;
  align-items: center;
  padding-block: 36px;
}

.ffFooter strong,
.ffFooter small {
  display: block;
}

.ffFooter strong {
  font-size: 13px;
  font-weight: 1000;
}

.ffFooter small,
.ffFooter p {
  color: var(--ff-muted);
  font-size: 12px;
  line-height: 1.55;
  font-weight: 700;
}

.ffFooter p {
  margin: 0;
}

.ffFooter nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 20px;
  font-size: 12px;
  font-weight: 950;
}

@media (max-width: 1180px) {
  .ffHero {
    grid-template-columns: 1fr 1fr;
  }

  .ffHub {
    grid-column: 1 / -1;
    grid-template-columns: repeat(4, 1fr);
    align-items: stretch;
  }

  .ffHub h2 {
    grid-column: 1 / -1;
  }

  .ffStats,
  .ffTrustStrip {
    grid-template-columns: repeat(2, 1fr);
  }

  .ffTrustStrip__item {
    border-right: 0;
    border-bottom: 1px solid var(--ff-line);
  }

  .ffTrustStrip__item:nth-last-child(-n + 2) {
    border-bottom: 0;
  }

  .ffImpactLayout,
  .ffDashboard,
  .ffProgramGrid {
    grid-template-columns: 1fr;
  }

  .ffPulse {
    min-height: 0;
  }

  .ffShare {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .ffShare h2 {
    margin-inline: auto;
  }
}

@media (max-width: 900px) {
  .ffShell {
    width: min(calc(100% - 28px), var(--ff-shell));
  }

  .ffHeader__inner {
    grid-template-columns: 1fr auto;
    min-height: 68px;
  }

  .ffNav {
    display: none;
  }

  .ffSecure {
    display: none;
  }

  .ffHero {
    grid-template-columns: 1fr;
    padding-block-start: 38px;
  }

  .ffHero h1 {
    font-size: clamp(52px, 16vw, 78px);
  }

  .ffHero__mediaCard,
  .ffHero__mediaCard img {
    min-height: 300px;
  }

  .ffHub {
    grid-template-columns: 1fr;
  }

  .ffStats,
  .ffTrustStrip,
  .ffProof,
  .ffImpactGrid,
  .ffSponsorGrid,
  .ffFaqGrid {
    grid-template-columns: 1fr;
  }

  .ffTrustStrip__item,
  .ffTrustStrip__item:nth-last-child(-n + 2) {
    border-bottom: 1px solid var(--ff-line);
  }

  .ffTrustStrip__item:last-child {
    border-bottom: 0;
  }

  .ffStatCard {
    min-height: 96px;
  }

  .ffGalleryGrid {
    grid-template-columns: 1fr 1fr;
  }

  .ffLedgerRow {
    grid-template-columns: 38px 1fr auto;
  }

  .ffLedgerRow p,
  .ffLedgerRow small {
    display: none;
  }

  .ffFooter__inner {
    grid-template-columns: 1fr;
  }

  .ffFooter nav {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .ffHeader__actions .ffButton {
    padding-inline: 14px;
    font-size: 12px;
  }

  .ffBrand small {
    display: none;
  }

  .ffHero__buttons {
    display: grid;
  }

  .ffButton--large {
    width: 100%;
  }

  .ffHero__mediaCard,
  .ffHero__mediaCard img {
    min-height: 260px;
  }

  .ffImpactLayout {
    padding-block-start: 34px;
  }

  .ffPulse,
  .ffTotals,
  .ffLedger,
  .ffProgram,
  .ffGallery,
  .ffSponsorCard,
  .ffShare {
    padding: 22px;
  }

  .ffMiniStats,
  .ffPulse dl {
    grid-template-columns: 1fr;
  }

  .ffGalleryGrid {
    grid-template-columns: 1fr;
    grid-auto-rows: 160px;
  }

  .ffGalleryCard:first-child {
    grid-row: span 1;
  }

  .ffShare__actions {
    display: grid;
  }

  .ffShare__actions a,
  .ffShare__actions .ffButton {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition: none !important;
  }
}

/* Single-page campaign authority guard */
.ffPage.ffPage--singleAuthority {
  isolation: isolate;
  min-height: 100vh;
  background:
    radial-gradient(circle at 20% -10%, rgba(255, 79, 22, 0.12), transparent 32rem),
    radial-gradient(circle at 85% 15%, rgba(7, 26, 58, 0.08), transparent 28rem),
    var(--ff-bg);
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard,
.ffPage.ffPage--singleAuthority .ffGalleryCard {
  transform: translateZ(0);
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard img,
.ffPage.ffPage--singleAuthority .ffGalleryCard img {
  background: linear-gradient(145deg, #fff7ed, #071a3a);
  filter: saturate(1.08) contrast(1.02);
}

/* Page polish start */

.ffPage.ffPage--singleAuthority {
  --ff-shell: 1320px;
  --ff-surface: rgba(255, 255, 255, 0.94);
  --ff-line: rgba(7, 26, 58, 0.105);
  --ff-shadow: 0 24px 80px rgba(7, 26, 58, 0.13);
  --ff-shadow-soft: 0 14px 38px rgba(7, 26, 58, 0.09);
  background:
    radial-gradient(circle at 10% -8%, rgba(255, 79, 22, 0.12), transparent 30rem),
    radial-gradient(circle at 90% 8%, rgba(7, 26, 58, 0.08), transparent 30rem),
    linear-gradient(180deg, #fffaf4 0%, #f4eee5 46%, #fbf7ef 100%);
}

.ffPage.ffPage--singleAuthority .ffShell {
  width: min(calc(100% - clamp(2rem, 5vw, 5.5rem)), var(--ff-shell));
}

.ffPage.ffPage--singleAuthority .ffHeader {
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 1px 0 rgba(7, 26, 58, 0.05);
}

.ffPage.ffPage--singleAuthority .ffHeader__inner {
  min-height: 78px;
}

.ffPage.ffPage--singleAuthority .ffBrand__mark {
  border-radius: 999px;
  box-shadow: 0 10px 26px rgba(7, 26, 58, 0.1);
}

.ffPage.ffPage--singleAuthority .ffHero {
  grid-template-columns:
    minmax(21rem, 0.92fr)
    minmax(31rem, 1.08fr)
    minmax(14rem, 0.42fr);
  gap: clamp(1.4rem, 2.4vw, 2.35rem);
  align-items: center;
  padding-block: clamp(3.2rem, 6vw, 5.4rem) clamp(1.8rem, 3vw, 2.6rem);
}

.ffPage.ffPage--singleAuthority .ffHero h1 {
  max-width: 9.2ch;
  font-size: clamp(4.65rem, 7.7vw, 7.25rem);
  line-height: 0.86;
  letter-spacing: -0.095em;
}

.ffPage.ffPage--singleAuthority .ffHero__copy p {
  max-width: 35rem;
  margin-top: 1.45rem;
  color: #4f5c6e;
  font-size: clamp(1rem, 1.28vw, 1.2rem);
  line-height: 1.72;
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard {
  min-height: clamp(25rem, 34vw, 31rem);
  border-radius: 1.65rem;
  box-shadow:
    0 30px 80px rgba(7, 26, 58, 0.15),
    0 0 0 1px rgba(255, 255, 255, 0.6) inset;
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
  min-height: clamp(25rem, 34vw, 31rem);
  object-fit: cover;
  filter: saturate(1.08) contrast(1.03);
}

.ffPage.ffPage--singleAuthority .ffMediaCaption {
  right: 1.25rem;
  bottom: 1.25rem;
  left: 1.25rem;
  padding: 1.15rem 1.25rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 18px 44px rgba(7, 26, 58, 0.24);
}

.ffPage.ffPage--singleAuthority .ffHub {
  align-self: stretch;
  border-radius: 1.55rem;
  box-shadow: 0 26px 60px rgba(7, 26, 58, 0.11);
}

.ffPage.ffPage--singleAuthority .ffHubItem,
.ffPage.ffPage--singleAuthority .ffHubProgress {
  box-shadow: 0 10px 24px rgba(7, 26, 58, 0.055);
}

.ffPage.ffPage--singleAuthority .ffStats {
  gap: clamp(0.9rem, 1.6vw, 1.25rem);
}

.ffPage.ffPage--singleAuthority .ffStatCard {
  min-height: 7.15rem;
  border-radius: 1.25rem;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(255, 255, 255, 0.86));
}

.ffPage.ffPage--singleAuthority .ffStatCard > span {
  width: 4rem;
  height: 4rem;
  border-radius: 1.25rem;
}

.ffPage.ffPage--singleAuthority .ffTrustStrip {
  border-radius: 1.35rem;
  background: rgba(255, 255, 255, 0.9);
}

.ffPage.ffPage--singleAuthority .ffImpactLayout {
  grid-template-columns: minmax(19.5rem, 0.72fr) minmax(0, 1.6fr);
  gap: clamp(1.35rem, 2.3vw, 2rem);
  padding-block: clamp(4.25rem, 7vw, 6rem) 2rem;
}

.ffPage.ffPage--singleAuthority .ffPulse {
  min-height: 27.25rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 28px 80px rgba(7, 26, 58, 0.18),
    0 0 0 1px rgba(255, 255, 255, 0.055) inset;
}

.ffPage.ffPage--singleAuthority .ffImpactGrid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.05rem;
}

.ffPage.ffPage--singleAuthority .ffImpactCard {
  min-height: 13rem;
  border-radius: 1.22rem;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(255, 255, 255, 0.9));
}

.ffPage.ffPage--singleAuthority .ffImpactCard h3 {
  font-size: 1.45rem;
}

.ffPage.ffPage--singleAuthority .ffProof {
  gap: 1rem;
  padding-block: 1.25rem 2.25rem;
}

.ffPage.ffPage--singleAuthority .ffProofCard {
  border-radius: 1.2rem;
}

.ffPage.ffPage--singleAuthority .ffDashboard {
  grid-template-columns: minmax(19rem, 0.76fr) minmax(0, 1.42fr);
  gap: clamp(1.1rem, 2vw, 1.6rem);
  padding-bottom: 3.4rem;
}

.ffPage.ffPage--singleAuthority .ffPanel {
  border-radius: 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffLedgerRow {
  grid-template-columns: 2.4rem minmax(9rem, 0.58fr) minmax(12rem, 1fr) auto auto;
}

.ffPage.ffPage--singleAuthority .ffProgramGrid {
  grid-template-columns: minmax(18rem, 0.78fr) minmax(0, 2.15fr);
  gap: clamp(1.1rem, 2vw, 1.6rem);
  padding-bottom: 5.4rem;
}

.ffPage.ffPage--singleAuthority .ffGallery {
  min-height: 31rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryGrid {
  grid-template-columns: minmax(14rem, 1.45fr) minmax(9rem, 0.85fr) minmax(9rem, 0.85fr);
  grid-auto-rows: clamp(8rem, 10vw, 10rem);
  gap: 0.95rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard {
  border-radius: 1rem;
  box-shadow:
    0 18px 34px rgba(7, 26, 58, 0.1),
    inset 0 0 0 1px rgba(7, 26, 58, 0.08);
}

.ffPage.ffPage--singleAuthority .ffGalleryCard:first-child {
  grid-row: span 2;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard img {
  height: 100%;
  object-fit: cover;
  filter: saturate(1.08) contrast(1.03);
}

.ffPage.ffPage--singleAuthority .ffSponsors {
  padding-bottom: 5.2rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorGrid {
  gap: clamp(1.15rem, 2vw, 1.6rem);
}

.ffPage.ffPage--singleAuthority .ffSponsorCard {
  min-height: 22.5rem;
  border-radius: 1.4rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard--featured {
  transform: translateY(-0.25rem);
}

.ffPage.ffPage--singleAuthority .ffShare {
  grid-template-columns: minmax(24rem, 0.96fr) minmax(25rem, 1.1fr) auto;
  gap: clamp(1.4rem, 3vw, 2.5rem);
  min-height: 13.25rem;
  border-radius: 1.55rem;
  padding: clamp(2rem, 4vw, 3rem);
  box-shadow:
    0 34px 90px rgba(7, 26, 58, 0.2),
    0 0 0 1px rgba(255, 255, 255, 0.07) inset;
}

.ffPage.ffPage--singleAuthority .ffShare h2 {
  max-width: 14.5ch;
  font-size: clamp(3.1rem, 5.2vw, 5rem);
  line-height: 0.88;
}

.ffPage.ffPage--singleAuthority .ffShare__actions {
  align-items: center;
  justify-content: center;
}

.ffPage.ffPage--singleAuthority .ffQr span {
  width: 6rem;
  height: 6rem;
}

.ffPage.ffPage--singleAuthority .ffFaq {
  padding-block: 4.5rem 5.5rem;
}

@media (max-width: 1180px) {
  .ffPage.ffPage--singleAuthority .ffHero {
    grid-template-columns: minmax(0, 1fr) minmax(23rem, 0.95fr);
  }

  .ffPage.ffPage--singleAuthority .ffHub {
    grid-column: 1 / -1;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .ffPage.ffPage--singleAuthority .ffHub h2 {
    grid-column: 1 / -1;
  }

  .ffPage.ffPage--singleAuthority .ffImpactLayout,
  .ffPage.ffPage--singleAuthority .ffDashboard,
  .ffPage.ffPage--singleAuthority .ffProgramGrid,
  .ffPage.ffPage--singleAuthority .ffShare {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffShare {
    text-align: center;
  }

  .ffPage.ffPage--singleAuthority .ffShare h2 {
    margin-inline: auto;
  }
}

@media (max-width: 820px) {
  .ffPage.ffPage--singleAuthority .ffShell {
    width: min(calc(100% - 1.5rem), 34rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero {
    grid-template-columns: 1fr;
    padding-block: 2.4rem 1.5rem;
  }

  .ffPage.ffPage--singleAuthority .ffHero h1 {
    max-width: 9.4ch;
    font-size: clamp(4.15rem, 16vw, 5.8rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero__mediaCard,
  .ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
    min-height: 21rem;
  }

  .ffPage.ffPage--singleAuthority .ffHub,
  .ffPage.ffPage--singleAuthority .ffStats,
  .ffPage.ffPage--singleAuthority .ffTrustStrip,
  .ffPage.ffPage--singleAuthority .ffProof,
  .ffPage.ffPage--singleAuthority .ffImpactGrid,
  .ffPage.ffPage--singleAuthority .ffSponsorGrid,
  .ffPage.ffPage--singleAuthority .ffFaqGrid {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryGrid {
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 10rem;
  }

  .ffPage.ffPage--singleAuthority .ffShare {
    text-align: left;
  }

  .ffPage.ffPage--singleAuthority .ffShare h2 {
    max-width: 9.5ch;
    margin-inline: 0;
  }
}

@media (max-width: 560px) {
  .ffPage.ffPage--singleAuthority .ffHeader__inner {
    min-height: 4.35rem;
  }

  .ffPage.ffPage--singleAuthority .ffHeader__actions .ffButton {
    min-height: 2.65rem;
    padding-inline: 0.9rem;
  }

  .ffPage.ffPage--singleAuthority .ffHero__buttons {
    display: grid;
  }

  .ffPage.ffPage--singleAuthority .ffHero__mediaCard,
  .ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
    min-height: 18.5rem;
  }

  .ffPage.ffPage--singleAuthority .ffPulse,
  .ffPage.ffPage--singleAuthority .ffTotals,
  .ffPage.ffPage--singleAuthority .ffLedger,
  .ffPage.ffPage--singleAuthority .ffProgram,
  .ffPage.ffPage--singleAuthority .ffGallery,
  .ffPage.ffPage--singleAuthority .ffSponsorCard,
  .ffPage.ffPage--singleAuthority .ffShare {
    padding: 1.25rem;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryGrid {
    grid-template-columns: 1fr;
    grid-auto-rows: 10.5rem;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryCard:first-child {
    grid-row: span 1;
  }

  .ffPage.ffPage--singleAuthority .ffShare__actions {
    display: grid;
  }

  .ffPage.ffPage--singleAuthority .ffShare__actions a,
  .ffPage.ffPage--singleAuthority .ffShare__actions .ffButton {
    width: 100%;
  }
}

/* Page polish end */

/* Page polish V3 start */

.ffPage.ffPage--singleAuthority {
  --ff-shell: 1296px;
  --ff-orange: #ff4d16;
  --ff-orange-2: #ff6a21;
  --ff-navy: #061a3a;
  --ff-muted: #4f5b6d;
  --ff-line: rgba(6, 26, 58, 0.105);
  --ff-shadow: 0 26px 82px rgba(6, 26, 58, 0.14);
  --ff-shadow-soft: 0 16px 42px rgba(6, 26, 58, 0.095);
}

.ffPage.ffPage--singleAuthority .ffHeader {
  border-bottom-color: rgba(6, 26, 58, 0.08);
}

.ffPage.ffPage--singleAuthority .ffHeader__inner {
  min-height: 70px;
}

.ffPage.ffPage--singleAuthority .ffBrand strong {
  letter-spacing: -0.045em;
}

.ffPage.ffPage--singleAuthority .ffButton--primary {
  color: #fff;
  text-shadow: 0 1px 1px rgba(6, 26, 58, 0.2);
}

.ffPage.ffPage--singleAuthority .ffHero {
  grid-template-columns:
    minmax(20rem, 0.88fr)
    minmax(29rem, 1.02fr)
    minmax(13rem, 0.38fr);
  gap: clamp(1.25rem, 2.2vw, 2rem);
  padding-block: clamp(3rem, 5.2vw, 4.6rem) clamp(1.6rem, 2.8vw, 2.25rem);
}

.ffPage.ffPage--singleAuthority .ffHero h1 {
  font-size: clamp(4.2rem, 7.2vw, 6.85rem);
  max-width: 9.05ch;
}

.ffPage.ffPage--singleAuthority .ffHero__copy p {
  max-width: 33.5rem;
  margin-top: 1.25rem;
  font-size: clamp(0.98rem, 1.18vw, 1.12rem);
}

.ffPage.ffPage--singleAuthority .ffHero__buttons {
  margin-top: 1.9rem;
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard {
  min-height: clamp(24rem, 31vw, 28rem);
  border-radius: 1.45rem;
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), transparent 34%),
    radial-gradient(circle at 80% 76%, rgba(255, 79, 22, 0.18), transparent 12rem);
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
  min-height: clamp(24rem, 31vw, 28rem);
}

.ffPage.ffPage--singleAuthority .ffMediaCaption {
  z-index: 2;
}

.ffPage.ffPage--singleAuthority .ffHub {
  max-width: 14.5rem;
  justify-self: end;
  padding: 1rem;
}

.ffPage.ffPage--singleAuthority .ffHubItem,
.ffPage.ffPage--singleAuthority .ffHubProgress {
  padding: 0.95rem;
}

.ffPage.ffPage--singleAuthority .ffStats {
  padding-block: 0 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffStatCard {
  min-height: 6.35rem;
  padding: 1.15rem 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffStatCard strong {
  font-size: clamp(1.7rem, 2.5vw, 2.45rem);
}

.ffPage.ffPage--singleAuthority .ffStatCard > span {
  width: 3.55rem;
  height: 3.55rem;
}

.ffPage.ffPage--singleAuthority .ffTrustStrip__item {
  padding: 1.15rem 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffImpactLayout {
  padding-block: clamp(3.75rem, 6vw, 5.3rem) 2rem;
}

.ffPage.ffPage--singleAuthority .ffPulse {
  min-height: 26rem;
}

.ffPage.ffPage--singleAuthority .ffPulse h2 {
  font-size: clamp(2rem, 3.2vw, 2.7rem);
}

.ffPage.ffPage--singleAuthority .ffImpactCard {
  min-height: 12.35rem;
}

.ffPage.ffPage--singleAuthority .ffImpactCard .ffButton {
  color: #fff;
  font-weight: 1000;
}

.ffPage.ffPage--singleAuthority .ffDashboard {
  padding-bottom: 3rem;
}

.ffPage.ffPage--singleAuthority .ffLedger {
  min-height: 15.75rem;
}

.ffPage.ffPage--singleAuthority .ffProgramGrid {
  align-items: stretch;
  padding-bottom: 4.8rem;
}

.ffPage.ffPage--singleAuthority .ffProgram,
.ffPage.ffPage--singleAuthority .ffGallery {
  height: 100%;
}

.ffPage.ffPage--singleAuthority .ffGallery {
  min-height: 30rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryGrid {
  grid-template-columns: minmax(15rem, 1.55fr) repeat(2, minmax(9rem, 0.85fr));
  grid-auto-rows: 9.15rem;
  gap: 0.82rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard:first-child {
  grid-row: span 2;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--navy,
.ffPage.ffPage--singleAuthority .ffGalleryCard--light {
  min-height: 9.15rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light {
  background:
    radial-gradient(circle at 18% 18%, rgba(255, 79, 22, 0.08), transparent 8rem),
    #fff;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light::before {
  content: "";
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  left: 1rem;
  height: 0.55rem;
  border-radius: 999px;
  background: rgba(6, 26, 58, 0.12);
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light::after {
  content: "";
  position: absolute;
  bottom: 1rem;
  left: 1rem;
  display: block;
  width: 59%;
  height: 0.55rem;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--ff-orange), var(--ff-orange-2));
}

.ffPage.ffPage--singleAuthority .ffSponsors h2 {
  max-width: 18ch;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard {
  min-height: 21.75rem;
  padding: 1.65rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard a {
  position: relative;
  z-index: 2;
  color: #ffffff !important;
  background: var(--ff-navy);
  opacity: 1 !important;
  visibility: visible;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.22);
}

.ffPage.ffPage--singleAuthority .ffSponsorCard a:hover {
  background: #0a2552;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard--featured {
  transform: translateY(-0.2rem);
}

.ffPage.ffPage--singleAuthority .ffShare {
  grid-template-columns: minmax(23rem, 0.9fr) minmax(27rem, 1.2fr) auto;
  min-height: 12.35rem;
  padding: clamp(2rem, 3.6vw, 2.8rem);
}

.ffPage.ffPage--singleAuthority .ffShare h2 {
  max-width: 13.6ch;
  font-size: clamp(3rem, 4.9vw, 4.65rem);
}

.ffPage.ffPage--singleAuthority .ffShare__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.78rem;
}

.ffPage.ffPage--singleAuthority .ffShare__actions a:not(.ffButton) {
  color: var(--ff-navy);
  background: #fff;
  box-shadow: 0 10px 22px rgba(6, 26, 58, 0.13);
}

.ffPage.ffPage--singleAuthority .ffQr span {
  width: 5.5rem;
  height: 5.5rem;
  font-size: 4rem;
}

.ffPage.ffPage--singleAuthority .ffFooter__inner {
  padding-block: 2rem;
}

@media (max-width: 1180px) {
  .ffPage.ffPage--singleAuthority .ffHero {
    grid-template-columns: minmax(0, 0.94fr) minmax(24rem, 1fr);
  }

  .ffPage.ffPage--singleAuthority .ffHub {
    max-width: none;
    justify-self: stretch;
  }

  .ffPage.ffPage--singleAuthority .ffShare {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .ffPage.ffPage--singleAuthority .ffHeader__inner {
    grid-template-columns: 1fr auto;
  }

  .ffPage.ffPage--singleAuthority .ffHero {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffHero h1 {
    font-size: clamp(4rem, 15vw, 5.55rem);
  }

  .ffPage.ffPage--singleAuthority .ffStats,
  .ffPage.ffPage--singleAuthority .ffTrustStrip,
  .ffPage.ffPage--singleAuthority .ffProof,
  .ffPage.ffPage--singleAuthority .ffImpactGrid,
  .ffPage.ffPage--singleAuthority .ffSponsorGrid,
  .ffPage.ffPage--singleAuthority .ffFaqGrid {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffStatCard {
    min-height: 5.85rem;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryGrid {
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 9.75rem;
  }

  .ffPage.ffPage--singleAuthority .ffShare {
    text-align: left;
  }

  .ffPage.ffPage--singleAuthority .ffShare h2 {
    max-width: 10ch;
    margin-inline: 0;
  }
}

@media (max-width: 560px) {
  .ffPage.ffPage--singleAuthority .ffShell {
    width: min(calc(100% - 1.25rem), 32rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero h1 {
    font-size: clamp(3.75rem, 17vw, 5rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero__mediaCard,
  .ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
    min-height: 18rem;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryGrid {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryCard:first-child {
    grid-row: span 1;
  }

  .ffPage.ffPage--singleAuthority .ffShare h2 {
    font-size: clamp(2.85rem, 14vw, 3.8rem);
  }
}

/* Page polish V3 end */

/* Page polish V4 start */

.ffPage.ffPage--singleAuthority {
  --ff-shell: 1264px;
  --ff-orange: #ff4d16;
  --ff-orange-2: #ff6b22;
  --ff-navy: #061a3a;
  --ff-line: rgba(6, 26, 58, 0.105);
  --ff-shadow: 0 26px 82px rgba(6, 26, 58, 0.14);
  --ff-shadow-soft: 0 16px 42px rgba(6, 26, 58, 0.095);
  background:
    radial-gradient(circle at 8% 0%, rgba(255, 79, 22, 0.13), transparent 28rem),
    radial-gradient(circle at 82% 5%, rgba(6, 26, 58, 0.08), transparent 31rem),
    linear-gradient(180deg, #fffaf4 0%, #f6efe5 45%, #fbf7ef 100%);
}

.ffPage.ffPage--singleAuthority .ffShell {
  width: min(calc(100% - clamp(2rem, 5vw, 5rem)), var(--ff-shell));
}

.ffPage.ffPage--singleAuthority .ffHeader {
  background: rgba(255, 255, 255, 0.92);
  border-bottom-color: rgba(6, 26, 58, 0.08);
}

.ffPage.ffPage--singleAuthority .ffHeader__inner {
  min-height: 66px;
}

.ffPage.ffPage--singleAuthority .ffBrand__mark {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  font-size: 11px;
}

.ffPage.ffPage--singleAuthority .ffBrand strong {
  font-size: 14px;
  letter-spacing: -0.045em;
}

.ffPage.ffPage--singleAuthority .ffBrand small {
  font-size: 10px;
}

.ffPage.ffPage--singleAuthority .ffNav {
  gap: clamp(1.6rem, 3vw, 3rem);
  font-size: 12px;
}

.ffPage.ffPage--singleAuthority .ffHeader__actions .ffButton {
  min-height: 40px;
  border-radius: 10px;
}

.ffPage.ffPage--singleAuthority .ffButton--primary {
  color: #fff;
  text-shadow: 0 1px 1px rgba(6, 26, 58, 0.2);
}

.ffPage.ffPage--singleAuthority .ffHero {
  grid-template-columns:
    minmax(19.5rem, 0.86fr)
    minmax(31rem, 1.08fr)
    minmax(12.5rem, 0.36fr);
  gap: clamp(1.25rem, 2.4vw, 2rem);
  padding-block: clamp(3rem, 5vw, 4.25rem) 1.7rem;
}

.ffPage.ffPage--singleAuthority .ffHero__copy {
  max-width: 35.5rem;
}

.ffPage.ffPage--singleAuthority .ffBadgeStack {
  margin-bottom: 1.1rem;
}

.ffPage.ffPage--singleAuthority .ffHero h1 {
  max-width: 9ch;
  font-size: clamp(4.15rem, 7vw, 6.55rem);
  line-height: 0.86;
}

.ffPage.ffPage--singleAuthority .ffHero__copy p {
  max-width: 32rem;
  margin-top: 1.15rem;
  font-size: clamp(0.95rem, 1.12vw, 1.08rem);
  line-height: 1.68;
}

.ffPage.ffPage--singleAuthority .ffHero__buttons {
  margin-top: 1.65rem;
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard {
  justify-self: center;
  width: min(100%, 33.75rem);
  min-height: clamp(23rem, 29vw, 26.5rem);
  border-radius: 1.35rem;
  box-shadow:
    0 28px 74px rgba(6, 26, 58, 0.16),
    0 0 0 1px rgba(255, 255, 255, 0.56) inset;
}

.ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
  min-height: clamp(23rem, 29vw, 26.5rem);
}

.ffPage.ffPage--singleAuthority .ffMediaCaption {
  right: 1rem;
  bottom: 1rem;
  left: 1rem;
  z-index: 2;
  padding: 1rem 1.1rem;
  border-radius: 0.95rem;
}

.ffPage.ffPage--singleAuthority .ffHub {
  max-width: 13.35rem;
  justify-self: end;
  padding: 0.9rem;
  border-radius: 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffHubItem,
.ffPage.ffPage--singleAuthority .ffHubProgress {
  padding: 0.9rem;
  border-radius: 0.9rem;
}

.ffPage.ffPage--singleAuthority .ffStats {
  gap: 0.95rem;
  padding-bottom: 1.2rem;
}

.ffPage.ffPage--singleAuthority .ffStatCard {
  min-height: 5.95rem;
  padding: 1rem 1.15rem;
  border-radius: 1.05rem;
}

.ffPage.ffPage--singleAuthority .ffStatCard > span {
  width: 3.25rem;
  height: 3.25rem;
  border-radius: 1rem;
}

.ffPage.ffPage--singleAuthority .ffStatCard strong {
  font-size: clamp(1.55rem, 2.25vw, 2.1rem);
}

.ffPage.ffPage--singleAuthority .ffTrustStrip__item {
  padding: 1rem 1.15rem;
}

.ffPage.ffPage--singleAuthority .ffImpactLayout {
  grid-template-columns: minmax(18.5rem, 0.68fr) minmax(0, 1.58fr);
  gap: 1.2rem;
  padding-block: clamp(3.25rem, 5.4vw, 4.7rem) 1.85rem;
}

.ffPage.ffPage--singleAuthority .ffPulse {
  min-height: 25rem;
  padding: 1.6rem;
  border-radius: 1.25rem;
}

.ffPage.ffPage--singleAuthority .ffPulse h2 {
  font-size: clamp(1.85rem, 3vw, 2.45rem);
}

.ffPage.ffPage--singleAuthority .ffImpactGrid {
  gap: 0.9rem;
}

.ffPage.ffPage--singleAuthority .ffImpactCard {
  min-height: 11.65rem;
  padding: 1.1rem;
  border-radius: 1rem;
}

.ffPage.ffPage--singleAuthority .ffImpactCard h3 {
  font-size: 1.28rem;
}

.ffPage.ffPage--singleAuthority .ffImpactCard p {
  font-size: 0.78rem;
}

.ffPage.ffPage--singleAuthority .ffProof {
  gap: 0.85rem;
  padding-block: 1rem 1.9rem;
}

.ffPage.ffPage--singleAuthority .ffProofCard {
  padding: 1.05rem;
  border-radius: 1rem;
}

.ffPage.ffPage--singleAuthority .ffDashboard {
  grid-template-columns: minmax(18.25rem, 0.74fr) minmax(0, 1.46fr);
  gap: 1.1rem;
  padding-bottom: 2.9rem;
}

.ffPage.ffPage--singleAuthority .ffTotals,
.ffPage.ffPage--singleAuthority .ffLedger {
  padding: 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffLedgerRow {
  grid-template-columns: 2.25rem minmax(8rem, 0.54fr) minmax(12rem, 1fr) auto auto;
  gap: 0.85rem;
}

.ffPage.ffPage--singleAuthority .ffProgramGrid {
  grid-template-columns: minmax(17.25rem, 0.7fr) minmax(0, 2.05fr);
  gap: 1.1rem;
  align-items: start;
  padding-bottom: 4.25rem;
}

.ffPage.ffPage--singleAuthority .ffProgram,
.ffPage.ffPage--singleAuthority .ffGallery {
  padding: 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffGallery {
  min-height: auto !important;
}

.ffPage.ffPage--singleAuthority .ffGalleryGrid {
  grid-template-columns: minmax(15rem, 1.5fr) repeat(2, minmax(9rem, 0.85fr));
  grid-auto-rows: clamp(7.6rem, 9vw, 8.8rem);
  gap: 0.8rem;
  margin-top: 1.25rem;
  align-content: start;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard:first-child {
  grid-row: span 2;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard {
  border-radius: 0.95rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard strong {
  font-size: 0.88rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard small {
  font-size: 0.72rem;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--navy,
.ffPage.ffPage--singleAuthority .ffGalleryCard--light {
  min-height: clamp(7.6rem, 9vw, 8.8rem);
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light {
  background:
    radial-gradient(circle at 20% 15%, rgba(255, 79, 22, 0.08), transparent 7rem),
    #fff;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light div {
  top: 1rem;
  bottom: auto;
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light::before {
  content: "";
  position: absolute;
  right: 1rem;
  bottom: 1.15rem;
  left: 1rem;
  height: 0.55rem;
  border-radius: 999px;
  background: rgba(6, 26, 58, 0.12);
}

.ffPage.ffPage--singleAuthority .ffGalleryCard--light::after {
  content: "";
  position: absolute;
  bottom: 1.15rem;
  left: 1rem;
  display: block;
  width: 59%;
  height: 0.55rem;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--ff-orange), var(--ff-orange-2));
}

.ffPage.ffPage--singleAuthority .ffSponsors {
  padding-bottom: 4.3rem;
}

.ffPage.ffPage--singleAuthority .ffSponsors h2 {
  max-width: 17ch;
  font-size: clamp(2.15rem, 3.2vw, 3rem);
}

.ffPage.ffPage--singleAuthority .ffSponsorGrid {
  gap: 1rem;
  margin-top: 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard {
  min-height: 20.75rem;
  padding: 1.45rem;
  border-radius: 1.15rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard h3 {
  font-size: 1.3rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard > strong {
  font-size: 2rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard > span,
.ffPage.ffPage--singleAuthority .ffSponsorCard li {
  font-size: 0.78rem;
}

.ffPage.ffPage--singleAuthority .ffSponsorCard a {
  min-height: 2.55rem;
  color: #fff !important;
  background: #061a3a;
  opacity: 1 !important;
}

.ffPage.ffPage--singleAuthority .ffShare {
  grid-template-columns: minmax(22rem, 0.86fr) minmax(26rem, 1.16fr) auto;
  gap: 1.5rem;
  min-height: 11.75rem;
  padding: clamp(1.8rem, 3.2vw, 2.55rem);
  border-radius: 1.35rem;
}

.ffPage.ffPage--singleAuthority .ffShare h2 {
  max-width: 13.2ch;
  font-size: clamp(2.75rem, 4.55vw, 4.35rem);
}

.ffPage.ffPage--singleAuthority .ffShare__actions {
  justify-content: center;
}

.ffPage.ffPage--singleAuthority .ffQr span {
  width: 5.15rem;
  height: 5.15rem;
  font-size: 3.6rem;
}

.ffPage.ffPage--singleAuthority .ffFaq {
  padding-block: 4rem 5rem;
}

@media (max-width: 1180px) {
  .ffPage.ffPage--singleAuthority .ffHero {
    grid-template-columns: minmax(0, 0.95fr) minmax(23rem, 1fr);
  }

  .ffPage.ffPage--singleAuthority .ffHub {
    grid-column: 1 / -1;
    max-width: none;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .ffPage.ffPage--singleAuthority .ffHub h2 {
    grid-column: 1 / -1;
  }

  .ffPage.ffPage--singleAuthority .ffImpactLayout,
  .ffPage.ffPage--singleAuthority .ffDashboard,
  .ffPage.ffPage--singleAuthority .ffProgramGrid,
  .ffPage.ffPage--singleAuthority .ffShare {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .ffPage.ffPage--singleAuthority .ffShell {
    width: min(calc(100% - 1.5rem), 34rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero {
    grid-template-columns: 1fr;
    padding-block: 2.25rem 1.4rem;
  }

  .ffPage.ffPage--singleAuthority .ffHero h1 {
    max-width: 9.35ch;
    font-size: clamp(4rem, 15vw, 5.45rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero__mediaCard {
    width: 100%;
  }

  .ffPage.ffPage--singleAuthority .ffStats,
  .ffPage.ffPage--singleAuthority .ffTrustStrip,
  .ffPage.ffPage--singleAuthority .ffProof,
  .ffPage.ffPage--singleAuthority .ffImpactGrid,
  .ffPage.ffPage--singleAuthority .ffSponsorGrid,
  .ffPage.ffPage--singleAuthority .ffFaqGrid {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffHub {
    grid-template-columns: 1fr;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryGrid {
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 9.25rem;
  }
}

@media (max-width: 560px) {
  .ffPage.ffPage--singleAuthority .ffShell {
    width: min(calc(100% - 1.1rem), 32rem);
  }

  .ffPage.ffPage--singleAuthority .ffBrand small,
  .ffPage.ffPage--singleAuthority .ffSecure {
    display: none;
  }

  .ffPage.ffPage--singleAuthority .ffHero h1 {
    font-size: clamp(3.6rem, 16.5vw, 4.85rem);
  }

  .ffPage.ffPage--singleAuthority .ffHero__buttons {
    display: grid;
  }

  .ffPage.ffPage--singleAuthority .ffHero__mediaCard,
  .ffPage.ffPage--singleAuthority .ffHero__mediaCard img {
    min-height: 17.5rem;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryGrid {
    grid-template-columns: 1fr;
    grid-auto-rows: 10rem;
  }

  .ffPage.ffPage--singleAuthority .ffGalleryCard:first-child {
    grid-row: span 1;
  }

  .ffPage.ffPage--singleAuthority .ffShare h2 {
    font-size: clamp(2.65rem, 13vw, 3.65rem);
  }

  .ffPage.ffPage--singleAuthority .ffShare__actions {
    display: grid;
  }

  .ffPage.ffPage--singleAuthority .ffShare__actions a,
  .ffPage.ffPage--singleAuthority .ffShare__actions .ffButton {
    width: 100%;
  }
}

/* Page polish V4 end */

`;
