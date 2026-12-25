"use client";

import { useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import "./SignaturePlatform120.css";
import "./FlagshipEditions121.css";
import { usePathname } from "next/navigation";

const team = "/media/connect-atx-elite/";

const images = [
  "hero-team.webp",
  "archive-team-portrait.jpg",
  "archive-medal-team.avif",
  "kvue-feature-preview.webp"
];

const tour = [
  {
    name: "Create",
    label: "Campaign Studio",
    title: "Make it unmistakably yours.",
    description:
      "Bring your name, colors, photography and story together in a fundraising website your community recognizes."
  },
  {
    name: "Collect",
    label: "Giving experience",
    title: "Show what every gift can do.",
    description:
      "Connect contributions to meaningful outcomes. Let supporters understand what their generosity makes possible."
  },
  {
    name: "Engage",
    label: "Community engagement",
    title: "Bring people into your story.",
    description:
      "Share campaign photography, updates and a simple link that brings your community together."
  },
  {
    name: "Partner",
    label: "Sponsorships",
    title: "Give businesses a way to belong.",
    description:
      "Present sponsorship opportunities with clear recognition and a direct path to an inquiry."
  },
  {
    name: "Manage",
    label: "Organizer Studio",
    title: "See what happens behind every gift.",
    description:
      "Explore sample contribution activity, refunds and retained amounts in one organized workspace."
  }
];

const gifts = [
  {
    amount: 25,
    name: "Hydration & snacks",
    detail: "Water and snacks for athletes."
  },
  {
    amount: 75,
    name: "Game-day meals",
    detail: "Meals during tournament weekends."
  },
  {
    amount: 150,
    name: "Gym time",
    detail: "Court rentals for team practices."
  }
];

const partners = [
  {
    amount: "$300",
    name: "Supporting Sponsor",
    benefit: "Campaign website acknowledgment"
  },
  {
    amount: "$750",
    name: "Community Partner",
    benefit: "Business logo and website link"
  },
  {
    amount: "$1,500",
    name: "Season Partner",
    benefit: "Featured sponsorship placement"
  }
];

const questions = [
  [
    "How much does FutureFunded cost?",
    "Platform pricing and processing fees are pending confirmation. This creative preview does not collect money."
  ],
  [
    "Can I use my own branding?",
    "Try your campaign name and colors in Campaign Studio. Custom domains and removal of platform attribution require further verification."
  ],
  [
    "How are contributions processed?",
    "The current demonstration ends at gift review. Live payment processing is disabled."
  ],
  [
    "Who receives the funds?",
    "The Connect ATX Elite example supports one shared season fund. Recipient and payout details must be confirmed before activation."
  ],
  [
    "Can businesses sponsor a campaign?",
    "Organizations can present sponsorship opportunities and invite inquiries. The preview demonstrates three partnership levels."
  ],
  [
    "Can I start an individual fundraiser?",
    "The personal fundraising experience is currently a concept. You can explore a private sample draft without publishing."
  ]
];

export default function SignatureJourney({ edit, request }) {
  const edition = Number(
    usePathname()?.split("/").at(-1)
  ) || 10;

  const editorial = edition === 11;
  const enterprise = edition === 12;

  const [active, setActive] = useState(0);
  const [brand, setBrand] = useState("Connect ATX Elite");
  const [color, setColor] = useState("#A54808");
  const [gift, setGift] = useState(2);
  const [photo, setPhoto] = useState(0);
  const [partner, setPartner] = useState(0);
  const [filter, setFilter] = useState("All");
  const [personal, setPersonal] = useState(
    "Help me get to music camp"
  );
  const [message, setMessage] = useState("");
  const dialog = useRef(null);

  const current = tour[active];

  const rows = [
    ["FF-1048", "Received", 150],
    ["FF-1047", "Received", 75],
    ["FF-1046", "Refunded", 25],
    ["FF-1045", "Received", 150]
  ].filter(
    item => filter === "All" || item[1] === filter
  );

  const retained = rows.reduce(
    (sum, item) =>
      sum + (item[1] === "Received" ? item[2] : 0),
    0
  );

  function preview(value) {
    setMessage(value);
    dialog.current?.showModal();
  }

  function selectTour(index) {
    setActive(index);
    document.getElementById("r12-platform")
      ?.scrollIntoView({ block: "start" });
  }

  return (
    <div
      className={"r12 ff121 ff121-" + edition}
      style={{ "--r12-brand": color }}
    >
      <section id="r12-platform" className="r12-section">
        <div className="r12-heading">
          <div>
            <span className="r12-kicker">
              03 / The platform
            </span>

            <h2>
      {editorial
        ? <>A place for <em>every detail.</em></>
        : enterprise
        ? <>Your fundraising platform.<br/>Connected.</>
        : <>Everything your fundraiser needs.</>}
    </h2>
          </div>

          <p>
            From the first idea to the people who
            make it possible.
          </p>
        </div>

        <div
          className="r12-tabs"
          role="group"
          aria-label="Explore platform capabilities"
        >
          {tour.map((item, index) => (
            <button
              key={item.name}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
            >
              <strong>{item.name}</strong>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div
      className="r12-demo"
      data-tour-step={active}
      key={active}
    >
          <div className="r12-description">
      {editorial && (
        <div className="ff121-chapter">
          {String(active + 1).padStart(2,"0")}
          <i></i>
          05
        </div>
      )}
            <span className="r12-kicker">
              0{active + 1} / {current.label}
            </span>

            <h3>{current.title}</h3>
            <p>{current.description}</p>

            {active === 0 && (
              <>
                <label>
                  Campaign name
                  <input
                    value={brand}
                    maxLength={42}
                    onChange={e =>
                      setBrand(e.target.value)
                    }
                  />
                </label>

                <div className="r12-colors">
                  {[
                    "#A54808",
                    "#173E32",
                    "#293E87",
                    "#71384F",
                    "#25282C"
                  ].map(c => (
                    <button
                      key={c}
                      style={{ background: c }}
                      aria-label={"Choose color " + c}
                      aria-pressed={color === c}
                      onClick={() => setColor(c)}
                    >
                      {color === c ? "✓" : ""}
                    </button>
                  ))}
                </div>

                <button
                  className="r12-link"
                  onClick={() => edit("identity")}
                >
                  Open Campaign Studio ↗
                </button>
              </>
            )}

            {active === 1 && (
              <div className="r12-impact">
                <strong>
                  ${gifts[gift].amount}
                </strong>
                <p>{gifts[gift].detail}</p>
              </div>
            )}

            {active === 2 && (
              <button
                className="r12-link"
                onClick={() =>
                  preview(
                    "Season Journal — Sample update. Practice is underway in Austin. Our next priority is court time for the entire team."
                  )
                }
              >
                Read sample update ↗
              </button>
            )}

            {active === 3 && (
              <p>
                Explore the sponsorship options
                available in the Connect ATX Elite
                example.
              </p>
            )}

            {active === 4 && (
              <label>
                Contribution status
                <select
                  value={filter}
                  onChange={e =>
                    setFilter(e.target.value)
                  }
                >
                  <option>All</option>
                  <option>Received</option>
                  <option>Refunded</option>
                </select>
              </label>
            )}
          </div>

          <article className="r12-window">
      {enterprise && (
        <div className="ff121-product-header">
          <span>FutureFunded</span>
          <span>{current.label}</span>
          <span>Preview</span>
        </div>
      )}
            <div className="r12-window-bar">
              <strong>
                {brand || "Your organization"}
              </strong>

              <span>
                {active === 4
                  ? "Organizer Studio · Sample"
                  : "2026 season · Test mode"}
              </span>
            </div>

            {active < 2 && (
              <>
                <div className="r12-campaign-photo">
                  <img
                    src={team + images[0]}
                    alt="Connect ATX Elite basketball team"
                  />

                  <div>
                    <strong>
                      Fuel the season. Back every athlete.
                    </strong>

                    <span>
                      Help Austin families cover the
                      cost of AAU basketball.
                    </span>
                  </div>
                </div>

                <div className="r12-gifts">
                  {gifts.map((item, index) => (
                    <button
                      key={item.amount}
                      aria-pressed={gift === index}
                      onClick={() => {
                        setGift(index);
                        setActive(1);
                      }}
                    >
                      <strong>${item.amount}</strong>
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>

                <div className="r12-giving-footer">
                  <span>
                    {gifts[gift].detail}
                  </span>

                  <button
                    className="r12-pay"
                    onClick={() =>
                      preview(
                        "$" +
                        gifts[gift].amount +
                        " — " +
                        gifts[gift].name +
                        ". One shared season fund. Test gift only. No money collected."
                      )
                    }
                  >
                    Review ${gifts[gift].amount} test gift →
                  </button>
                </div>
              </>
            )}

            {active === 2 && (
              <>
                <div className="r12-campaign-photo">
                  <img
                    src={team + images[photo]}
                    alt="Connect ATX Elite program archive"
                  />

                  <div>
                    <strong>
                      {[
                        "Team huddle",
                        "Players & coaches",
                        "Medals & memories",
                        "KVUE feature preview"
                      ][photo]}
                    </strong>
                  </div>
                </div>

                <div className="r12-share">
                  <button
                    onClick={() =>
                      setPhoto((photo + 1) % images.length)
                    }
                  >
                    Next photo {photo + 1}/4 →
                  </button>

                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          window.location.href
                        );
                        preview("Local preview link copied.");
                      } catch {
                        preview(window.location.href);
                      }
                    }}
                  >
                    Copy link
                  </button>

                  <QRCodeSVG
                    size={80}
                    value={
                      typeof window === "undefined"
                        ? "Local preview"
                        : window.location.href
                    }
                  />
                </div>
              </>
            )}

            {active === 3 && (
              <div className="r12-panel">
                <span className="r12-kicker">
                  Season partnerships
                </span>

                <h3>Help families afford the season.</h3>

                {partners.map((item, index) => (
                  <button
                    key={item.name}
                    className="r12-partner"
                    aria-pressed={partner === index}
                    onClick={() => setPartner(index)}
                  >
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.benefit}</small>
                    </span>

                    <strong>{item.amount}</strong>
                  </button>
                ))}

                <button
                  className="r12-pay"
                  onClick={() =>
                    preview(
                      "Sample inquiry — I would like to discuss the " +
                      partners[partner].name +
                      " opportunity for " +
                      brand +
                      ". No inquiry has been sent."
                    )
                  }
                >
                  Preview partnership inquiry →
                </button>
              </div>
            )}

            {active === 4 && (
              <div className="r12-panel">
                <span className="r12-kicker">
                  Retained after refunds
                </span>

                <h3>${retained.toLocaleString("en-US")}</h3>

                <div className="r12-ledger">
                  {rows.map(row => (
                    <div key={row[0]}>
                      <span>{row[0]}</span>
                      <span>{row[1]}</span>
                      <strong>${row[2]}</strong>
                    </div>
                  ))}
                </div>

                <small>
                  Illustrative transactions · No live data
                </small>
              </div>
            )}
          </article>
        </div>
      </section>

      <section
        className="r12-section r12-solutions"
        id="r12-solutions"
      >
        <span className="r12-kicker">
          04 / Solutions
        </span>

        <h2>
      {editorial
        ? <>Different journeys. <em>Shared purpose.</em></>
        : enterprise
        ? <>Two ways to fundraise.<br/>One connected platform.</>
        : <>One platform. Two ways to fundraise.</>}
    </h2>

        <div className="r12-split">
          <article id="r12-organizations">
            <img
              src={team + images[1]}
              alt="Connect ATX Elite players and coaches"
            />

            <span className="r12-kicker">
              For organizations
            </span>

            <h3>Your brand. Your fundraising website.</h3>

            <p>
              Bring your identity, story, giving options
              and sponsorships together in a campaign
              your community recognizes.
            </p>

            <button
              className="r12-primary"
              onClick={() => selectTour(0)}
            >
              Explore organization tools →
            </button>
          </article>

          <article id="r12-individuals">
            <img
              src="/media/futurefunded/home/flagship/arts-violin.webp"
              alt="Individual music education fundraiser concept"
            />

            <span className="r12-kicker">
              For individuals · Concept
            </span>

            <h3>A personal page for your purpose.</h3>

            <label>
              Try a fundraiser title

              <input
                value={personal}
                maxLength={60}
                onChange={e =>
                  setPersonal(e.target.value)
                }
              />
            </label>

            <button
              className="r12-primary"
              onClick={() =>
                preview(
                  (personal || "My fundraiser") +
                  " — Sample goal $800. Tuition and travel for music camp. This private concept has not been published."
                )
              }
            >
              Preview your fundraiser →
            </button>
          </article>
        </div>
      </section>

      <section
        className="r12-section r12-infrastructure"
        id="r12-infrastructure"
      >
        <div>
          <span className="r12-kicker">
            05 / Infrastructure & trust
          </span>

          <h2>
      {editorial
        ? <>Your identity.<br/><em>Beautifully supported.</em></>
        : enterprise
        ? <>Infrastructure behind<br/>every contribution.</>
        : <>Your brand.<br/>Our infrastructure.</>}
    </h2>

          <p>
            Understand campaign customization,
            contribution handling and organizer
            controls before you launch.
          </p>

          <button
            className="r12-outline"
            onClick={() => selectTour(4)}
          >
            Explore sample reporting →
          </button>
        </div>

        <div className="r12-faq">
      <div className="ff121-capabilities">
        <span>Brand identity</span>
        <span>Giving experience</span>
        <span>Organizer tools</span>
        <span>Campaign sharing</span>
      </div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="r12-section r12-closing">
        <div>
          <span className="r12-kicker">
            06 / Get started
          </span>

          <h2>
      {editorial
        ? <>Make your mission <em>matter.</em></>
        : enterprise
        ? <>Put your platform to work.</>
        : <>Make your mission possible.</>}
    </h2>
        </div>

        <div className="r12-actions">
          <button
            className="r12-primary"
            onClick={() => edit("identity")}
          >
            Try Campaign Studio →
          </button>

          <button
            className="r12-outline"
            onClick={() =>
              request("Request a walkthrough")
            }
          >
            Request a walkthrough ↗
          </button>
        </div>
      </section>

      <footer className="r12-footer">
        <div>
          <strong>FutureFunded</strong>

          <p>
            Branded fundraising for organizations
            and individuals.
          </p>
        </div>

        <div>
          <strong>Platform</strong>

          {tour.map((item, index) => (
            <button
              key={item.name}
              onClick={() => selectTour(index)}
            >
              {item.name}
            </button>
          ))}
        </div>

        <div>
          <strong>Solutions</strong>
          <a href="#r12-organizations">Organizations</a>
          <a href="#r12-individuals">Individuals</a>
          <a href="#community-experience">
            Campaign examples
          </a>
        </div>

        <div>
          <strong>Resources</strong>
          <a href="#r12-infrastructure">Pricing & FAQ</a>
          <a href="mailto:support@getfuturefunded.com">
            Contact
          </a>
          <a href="#flagship">Back to top ↑</a>
        </div>
      </footer>

      <dialog
        ref={dialog}
        className="r12-dialog"
        aria-label="FutureFunded preview"
      >
        <span className="r12-kicker">
          FutureFunded / Preview
        </span>

        <p>{message}</p>

        <button
          className="r12-primary"
          onClick={() => dialog.current?.close()}
        >
          Close
        </button>
      </dialog>
    </div>
  );
}
