"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import Image from "./HomeMedia";
import {
  ArrowRight,
  ArrowUpRight,
  Buildings,
  Check,
  CheckCircle,
  Newspaper,
  Palette,
  PencilSimple,
  ShieldCheck,
  Target,
} from "./HomeFlagshipIcons";
import { InquiryForm } from "./HomeConversion";
import { organizations, asset } from "./HomeFlagshipData";
import { sampleIds, workflows } from "./HomePlatformData";
import { validateDispatchDraft } from "@/domain/organizer/dispatch-rules";
import { CampaignUpdateCard } from "@/components/campaign/CampaignUpdateCard";
import styles from "./HomeExperience.module.css";
const cx = (value = "") =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .map((k) => styles[k] || k)
    .join(" ");
const icons = {
  story: PencilSimple,
  brand: Palette,
  priorities: Target,
  updates: Newspaper,
};
export const Arrow = () => <ArrowRight size={18} />;
export function Chapter({ number, children, light = false }) {
  return (
    <p className={cx(`chapter ${light ? "chapter-light" : ""}`)}>
      <span>{number}</span>
      {children}
    </p>
  );
}

function WorkflowTabs({ state, dispatch }) {
  function navigate(event) {
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    const index = workflows.findIndex((item) => item.id === state.workflow);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? 3
          : (index +
              (["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : 3)) %
            4;
    dispatch({ type: "workflow", id: workflows[next].id });
    document.getElementById(`workflow-${workflows[next].id}`)?.focus();
  }
  return (
    <div
      className={cx("workflow-tabs")}
      role="tablist"
      aria-label="Explore connected workflows"
    >
      {workflows.map((item) => {
        const Icon = icons[item.id];
        return (
          <button
            key={item.id}
            id={`workflow-${item.id}`}
            role="tab"
            aria-selected={state.workflow === item.id}
            aria-controls="workspace-editor"
            tabIndex={state.workflow === item.id ? 0 : -1}
            onKeyDown={navigate}
            onClick={() => dispatch({ type: "workflow", id: item.id })}
          >
            <Icon size={20} />
            <span>
              {item.label}
              <small>{item.description}</small>
            </span>
            <span className={cx("workflow-number")}>{item.number}</span>
          </button>
        );
      })}
    </div>
  );
}
export function IdentityEngine({ state, dispatch, compact = false }) {
  const sample = state.samples[state.selected];
  return (
    <div
      className={cx(`identity-controls ${compact ? "identity-compact" : ""}`)}
    >
      <label htmlFor={compact ? "gallery-name" : "workspace-name"}>
        Organization name
        <input
          id={compact ? "gallery-name" : "workspace-name"}
          value={sample.name}
          maxLength={60}
          onChange={(event) =>
            dispatch({ type: "edit", field: "name", value: event.target.value })
          }
        />
      </label>
      <fieldset>
        <legend>Accent direction</legend>
        <div className={cx("swatch-options")}>
          {[
            ["original", "Signature"],
            ["ember", "Ember"],
            ["ink", "Ink"],
          ].map(([value, label]) => (
            <label className={cx(`swatch swatch-${value}`)} key={value}>
              <input
                type="radio"
                name={compact ? "gallery-accent" : "workspace-accent"}
                checked={sample.accent === value}
                onChange={() => dispatch({ type: "accent", value })}
              />
              <span
                style={
                  value === "original"
                    ? { background: organizations[state.selected].color }
                    : undefined
                }
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
function CampaignOutput({ state }) {
  const org = organizations[state.selected];
  const sample = state.samples[state.selected];
  const Icon = org.icon;
  const accent =
    sample.accent === "original"
      ? { school: "#80602e", nonprofit: "#466148", arts: "#6b3c57" }[
          state.selected
        ]
      : sample.accent === "ember"
        ? "#a53726"
        : "#283b48";
  return (
    <article
      className={cx(`campaign-output output-${state.selected}`)}
      style={{ "--identity": accent, "--identity-soft": org.pale }}
      aria-label="Illustrative public campaign output"
    >
      <header className={cx("output-brand")}>
        <Icon size={23} />
        <span>{sample.name || org.name}</span>
        <span className={cx("output-word")}>CAMPAIGN</span>
      </header>
      <div className={cx("output-cover")}>
        <Image
          src={asset(org.image)}
          alt={org.alt}
          width={1200}
          height={900}
          sizes="(max-width: 760px) 90vw, 46vw"
        />
        <div className={cx("output-cover-copy")}>
          <span>{org.type}</span>
          <h3>{sample.headline || "Your headline goes here."}</h3>
        </div>
      </div>
      <div className={cx("output-content")}>
        <p className={cx("output-story")}>
          {sample.story || "Your campaign story will appear here."}
        </p>
        <h4>What your support makes possible</h4>
        <div className={cx("output-priorities")}>
          {sample.priorities.length ? (
            sample.priorities.map((item, index) => (
              <div key={item}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{item}</strong>
                  <small>{org.details[org.priorities.indexOf(item)]}</small>
                </div>
                <ArrowUpRight size={16} />
              </div>
            ))
          ) : (
            <p>Choose a priority to include it here.</p>
          )}
        </div>
        {sample.updates[0] && (
          <div className={cx("output-update")}>
            <Newspaper size={20} />
            <div>
              <span>SAMPLE UPDATE</span>
              <h4>{sample.updates[0].title}</h4>
              <p>{sample.updates[0].summary}</p>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
export function PlatformStage({ state, dispatch }) {
  const sample = state.samples[state.selected];
  const org = organizations[state.selected];
  const active = workflows.find((item) => item.id === state.workflow);
  const [notice, setNotice] = useState("");
  const edit = (field, value) => dispatch({ type: "edit", field, value });
  return (
    <section
      id="workspace"
      className={cx("platform-stage")}
      aria-label="Interactive platform design sample"
    >
      <div className={cx("stage-caption")}>
        <span>
          <span className={cx("live-dot")} /> EXPLORE THE CONNECTED EXPERIENCE
        </span>
        <span>Illustrative workspace · Session-only edits</span>
      </div>
      <div className={cx("stage-frame")}>
        <div className={cx("stage-top")}>
          <span className={cx("stage-brand")}>
            FutureFunded<span>.</span>
            <small>WORKSPACE</small>
          </span>
          <label className={cx("stage-org-select")}>
            <span className={cx("sr-only")}>Sample organization</span>
            <select
              value={state.selected}
              onChange={(event) =>
                dispatch({ type: "select", id: event.target.value })
              }
            >
              {sampleIds.map((id) => (
                <option key={id} value={id}>
                  {organizations[id].name}
                </option>
              ))}
            </select>
          </label>
          <button
            className={cx("stage-reset")}
            onClick={() => {
              dispatch({ type: "reset" });
              setNotice("All sample identities and content reset.");
            }}
          >
            Reset sample
          </button>
        </div>
        <div
          className={cx("stage-mobile-view")}
          role="group"
          aria-label="Workspace mobile panel"
        >
          <button
            aria-pressed={state.view === "edit"}
            onClick={() => dispatch({ type: "view", view: "edit" })}
          >
            Workspace
          </button>
          <button
            aria-pressed={state.view === "preview"}
            onClick={() => dispatch({ type: "view", view: "preview" })}
          >
            Campaign preview <ArrowUpRight size={15} />
          </button>
        </div>
        <div className={cx(`stage-body view-${state.view}`)}>
          <aside className={cx("stage-sidebar")}>
            <span className={cx("sidebar-label")}>CREATE & CONNECT</span>
            <WorkflowTabs state={state} dispatch={dispatch} />
            <div className={cx("sidebar-foot")}>
              <ShieldCheck size={19} />
              <p>
                A space for your organization.
                <br />A story for your community.
              </p>
            </div>
          </aside>
          <div
            className={cx("stage-editor")}
            role="tabpanel"
            id="workspace-editor"
            aria-labelledby={`workflow-${state.workflow}`}
            tabIndex={0}
          >
            <div className={cx("editor-heading")}>
              <span className={cx("small-label")}>
                DESIGN SAMPLE / {active.number}
              </span>
              <h2>{active.label}</h2>
              <p>{active.description}</p>
            </div>
            <div key={state.workflow} className={cx("editor-content")}>
              {state.workflow === "story" && (
                <>
                  <label htmlFor="mission-headline">
                    Campaign headline
                    <input
                      id="mission-headline"
                      maxLength={90}
                      value={sample.headline}
                      onChange={(event) => edit("headline", event.target.value)}
                    />
                  </label>
                  <label htmlFor="mission-story">
                    The story
                    <textarea
                      id="mission-story"
                      rows={5}
                      maxLength={600}
                      value={sample.story}
                      onChange={(event) => edit("story", event.target.value)}
                    />
                  </label>
                  <div className={cx("media-field")}>
                    <Image
                      src={asset(org.image)}
                      alt=""
                      width={1200}
                      height={900}
                      sizes="180px"
                    />
                    <span>
                      Campaign imagery<small>{org.type} · Sample asset</small>
                    </span>
                    <CheckCircle size={17} />
                  </div>
                </>
              )}
              {state.workflow === "brand" && (
                <>
                  <IdentityEngine state={state} dispatch={dispatch} />
                  <p className={cx("field-hint")}>
                    Name, accent, typography, and composition work as one
                    identity. Explore different organizations in the gallery
                    below.
                  </p>
                  <a href="#identity" className={cx("text-link")}>
                    Explore identity directions <Arrow />
                  </a>
                </>
              )}
              {state.workflow === "priorities" && (
                <fieldset className={cx("priority-fields")}>
                  <legend>Choose the priorities to show</legend>
                  {org.priorities.map((item, index) => (
                    <label key={item}>
                      <input
                        type="checkbox"
                        checked={sample.priorities.includes(item)}
                        onChange={(event) =>
                          dispatch({
                            type: "priority",
                            value: item,
                            checked: event.target.checked,
                          })
                        }
                      />
                      <span>
                        {item}
                        <small>{org.details[index]}</small>
                      </span>
                    </label>
                  ))}
                  <p className={cx("field-hint")}>
                    Make the purpose clear before asking for support.
                  </p>
                </fieldset>
              )}
              {state.workflow === "updates" && (
                <>
                  <p className={cx("field-hint")}>
                    Bring the next chapter into your public story. Compose a
                    sample update in the operations console below.
                  </p>
                  {sample.updates.length ? (
                    <div className={cx("stage-update-note")}>
                      <span className={cx("small-label")}>
                        LATEST SAMPLE DRAFT
                      </span>
                      <h3>{sample.updates[0].title}</h3>
                      <p>{sample.updates[0].summary}</p>
                    </div>
                  ) : (
                    <div className={cx("update-empty")}>
                      <Newspaper size={28} />
                      <h3>The next chapter starts here.</h3>
                      <p>
                        Your sample updates will appear alongside this campaign.
                      </p>
                    </div>
                  )}
                  <a href="#operations" className={cx("button dark-button")}>
                    Explore the update workflow <Arrow />
                  </a>
                </>
              )}
            </div>
            <div className={cx("editor-sync")}>
              <Check size={15} /> Sample changes appear in the preview
            </div>
          </div>
          <div className={cx("stage-preview")}>
            <div className={cx("preview-topline")}>
              <span>SUPPORTER EXPERIENCE</span>
              <span>
                Illustrative output <ArrowUpRight size={14} />
              </span>
            </div>
            <CampaignOutput state={state} />
          </div>
        </div>
        <div className={cx("stage-status")}>
          <span>
            <ShieldCheck size={15} /> Design preview. Nothing is saved or
            published.
          </span>
          <span role="status" aria-live="polite">
            {notice || "Your workspace → your campaign"}
          </span>
        </div>
      </div>
    </section>
  );
}
export function AudienceGallery({ state, dispatch }) {
  const current = organizations[state.selected];
  return (
    <section
      id="identity"
      className={cx("identity-chapter container")}
      aria-labelledby="identity-title"
    >
      <div className={cx("identity-heading")}>
        <div>
          <Chapter number="02">THE IDENTITY OF A MISSION</Chapter>
          <h2 id="identity-title">
            Different worlds.
            <br />
            <em>Unmistakably yours.</em>
          </h2>
        </div>
        <div>
          <p>
            One platform shouldn’t mean one look. Give every organization an
            identity its community recognizes.
          </p>
          <span className={cx("gallery-marginal")}>
            SAME SYSTEM / DISTINCT EXPRESSION
          </span>
        </div>
      </div>
      <div
        className={cx("identity-gallery")}
        role="group"
        aria-label="Choose a sample identity"
      >
        {sampleIds.map((id, index) => {
          const org = organizations[id];
          const sample = state.samples[id];
          return (
            <button
              className={cx(`identity-poster poster-${id}`)}
              aria-pressed={state.selected === id}
              onClick={() => dispatch({ type: "select", id })}
              key={id}
              style={{ "--identity": org.color }}
            >
              <div className={cx("poster-label")}>
                <span>
                  0{index + 1} / {org.label}
                </span>
                <span>
                  {state.selected === id ? "SELECTED" : "EXPLORE"}
                  <ArrowUpRight size={17} />
                </span>
              </div>
              <div className={cx("poster-image")}>
                <Image
                  src={asset(org.image)}
                  alt={org.alt}
                  width={1200}
                  height={900}
                  sizes="(max-width: 760px) 85vw, 30vw"
                />
              </div>
              <div className={cx("poster-copy")}>
                <span>{sample.name || org.name}</span>
                <h3>{sample.headline || org.headline}</h3>
                <p>{org.description}</p>
              </div>
            </button>
          );
        })}
      </div>
      <div className={cx("identity-lab")}>
        <div>
          <span className={cx("small-label")}>
            IDENTITY LAB / {current.label}
          </span>
          <h3>Make a mark of your own.</h3>
          <p>
            Your selection carries into the workspace above and the update
            preview below.
          </p>
        </div>
        <IdentityEngine compact state={state} dispatch={dispatch} />
        <a
          href="#workspace"
          onClick={() => {
            dispatch({ type: "workflow", id: "brand" });
            dispatch({ type: "view", view: "preview" });
          }}
          className={cx("identity-lab-link")}
        >
          View your identity
          <br />
          in the workspace <ArrowUpRight size={24} />
        </a>
      </div>
      <div className={cx("audience-line")}>
        <span>FOR THE MANY WAYS PEOPLE COME TOGETHER</span>
        <p>
          Schools & PTAs <span>/</span> Teams & clubs <span>/</span> Nonprofits{" "}
          <span>/</span> Faith & community <span>/</span> Arts & culture
        </p>
      </div>
    </section>
  );
}
export function OperationsConsole({ state, dispatch }) {
  const sample = state.samples[state.selected];
  const [draft, setDraft] = useState({
    title: "The next chapter is taking shape.",
    summary:
      "We’re planning the programs and resources that will bring our community together. More details soon.",
    category: "community",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState(false);
  const nextId = useRef(1);
  const entries = sample.updates.filter((item) =>
    `${item.title} ${item.summary}`.toLowerCase().includes(query.toLowerCase()),
  );
  function save(event) {
    event.preventDefault();
    setError("");
    try {
      const valid = validateDispatchDraft(draft);
      dispatch({
        type: "update",
        id: `sample-${nextId.current++}`,
        draft: valid,
      });
      setNotice(
        "Added to this session’s sample drafts and campaign preview. Nothing is published.",
      );
    } catch (failure) {
      setError(failure.message);
    }
  }
  return (
    <section
      id="operations"
      className={cx("operations-chapter")}
      aria-labelledby="operations-title"
    >
      <div className={cx("container")}>
        <div className={cx("operations-heading")}>
          <Chapter number="03" light>
            THE WORK BEHIND THE MISSION
          </Chapter>
          <h2 id="operations-title">
            A clear head.
            <br />
            <em>A connected operation.</em>
          </h2>
          <div>
            <p>
              Good campaigns have people behind them.
              <br />
              Give those people a deliberate place to work.
            </p>
            <Link
              href="/organizer/connect-atx-elite"
              prefetch={false}
              className={cx("light-link")}
            >
              Existing organizer? Open Studio <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
        <div className={cx("operations-console")}>
          <div className={cx("console-top")}>
            <span>
              <Buildings size={20} /> Organizer Studio{" "}
              <small>
                / {sample.name || organizations[state.selected].name}
              </small>
            </span>
            <span className={cx("console-badge")}>WORKFLOW SAMPLE</span>
          </div>
          <div className={cx("console-context")}>
            <div>
              <span className={cx("small-label")}>
                COMMUNICATIONS / PRIVATE DRAFTS
              </span>
              <h3>Keep the next chapter moving.</h3>
            </div>
            <div>
              <strong>{sample.updates.length}</strong>
              <span>
                Session drafts
                <br />
                <small>Not connected to live records</small>
              </span>
            </div>
          </div>
          <div className={cx("console-grid")}>
            <form className={cx("console-composer")} onSubmit={save}>
              <div className={cx("console-panel-title")}>
                <PencilSimple size={20} />
                <h4>Compose an update</h4>
                <span>PRIVATE SAMPLE</span>
              </div>
              <label htmlFor="operations-title-input">
                Headline
                <input
                  id="operations-title-input"
                  value={draft.title}
                  maxLength={120}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                  required
                />
              </label>
              <label htmlFor="operations-category">
                Update type
                <select
                  id="operations-category"
                  value={draft.category}
                  onChange={(event) =>
                    setDraft({ ...draft, category: event.target.value })
                  }
                >
                  {[
                    ["practice", "Practices & gym time"],
                    ["competition", "Tournaments"],
                    ["travel", "Travel"],
                    ["equipment", "Uniforms & equipment"],
                    ["access", "Participation & scholarships"],
                    ["community", "Community"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="operations-summary">
                The update
                <textarea
                  id="operations-summary"
                  rows={4}
                  maxLength={600}
                  value={draft.summary}
                  onChange={(event) =>
                    setDraft({ ...draft, summary: event.target.value })
                  }
                  required
                />
              </label>
              {error && (
                <p className={cx("form-error")} role="alert">
                  {error}
                </p>
              )}
              <div className={cx("console-actions")}>
                <button className={cx("button dark-button")} type="submit">
                  Add sample draft <Arrow />
                </button>
                <button
                  className={cx("text-link")}
                  type="button"
                  aria-expanded={preview}
                  aria-controls="operations-draft-preview"
                  onClick={() => setPreview(!preview)}
                >
                  {preview ? "Hide draft preview" : "Preview draft"}
                </button>
              </div>
              <p className={cx("field-hint")}>
                Uses the existing Studio draft validation. These controls edit
                the homepage sample only.
              </p>
            </form>
            <div className={cx("console-drafts")}>
              <div className={cx("console-panel-title")}>
                <Newspaper size={20} />
                <h4>Your sample drafts</h4>
              </div>
              <label className={cx("search-label")} htmlFor="draft-search">
                Find an update
                <input
                  id="draft-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search sample drafts"
                />
              </label>
              <div className={cx("draft-list")}>
                {entries.length ? (
                  entries.map((item) => (
                    <article key={item.id}>
                      <span className={cx("draft-label")}>PRIVATE DRAFT</span>
                      <h4>{item.title}</h4>
                      <p>{item.summary}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({
                            title: item.title,
                            summary: item.summary,
                            category: item.category,
                          });
                          setPreview(true);
                          setNotice(
                            "Draft loaded for preview. Adding it again creates another session-only sample.",
                          );
                        }}
                        className={cx("text-link")}
                      >
                        Review in composer <ArrowUpRight size={16} />
                      </button>
                    </article>
                  ))
                ) : (
                  <div className={cx("console-empty")}>
                    <Newspaper size={32} />
                    <h4>
                      {sample.updates.length
                        ? "No matching drafts."
                        : "A little progress. A story worth sharing."}
                    </h4>
                    <p>
                      {sample.updates.length
                        ? "Try another headline or clear your search."
                        : "Add your first sample update. It will appear here and in the campaign preview above."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div
            id="operations-draft-preview"
            className={cx("draft-preview")}
            hidden={!preview}
          >
            <CampaignUpdateCard
              organization={sample.name || organizations[state.selected].name}
              title={draft.title || "Your headline"}
              summary={draft.summary || "Your update"}
              preview
            />
          </div>
          <div
            className={cx("console-notice")}
            role="status"
            aria-live="polite"
          >
            <ShieldCheck size={17} />
            {notice ||
              "Session-only sample. Live draft storage, permissions, and publication use the separate authorized Organizer Studio."}
          </div>
        </div>
        <div className={cx("operations-footnote")}>
          <span>COMPOSE → REVIEW → SHARE WITH INTENTION</span>
          <p>
            Public publishing, access, and payment availability remain subject
            to your application’s existing configuration.
          </p>
        </div>
      </div>
    </section>
  );
}
export function CustomerStory({ givingOpen }) {
  return (
    <section className={cx("customer-story")} aria-labelledby="customer-title">
      <Image
        src={asset("connect-atx-team")}
        alt="Connect ATX Elite youth basketball players gathered in a courtside huddle"
        width={1600}
        height={1000}
        sizes="100vw"
      />
      <div className={cx("customer-shade")} />
      <div className={cx("container customer-editorial")}>
        <p className={cx("customer-kicker")}>
          A REAL COMMUNITY / AUSTIN, TEXAS
        </p>
        <h2 id="customer-title">
          The season is bigger
          <br />
          than <em>the scoreboard.</em>
        </h2>
        <div className={cx("customer-bottom")}>
          <div className={cx("customer-name")}>
            <Image
              src={asset("connect-atx-logo")}
              alt=""
              width={58}
              height={58}
            />
            <span>
              Connect ATX Elite
              <small>Youth basketball. Shared opportunity.</small>
            </span>
          </div>
          <div>
            <p>
              Meet one organization bringing its story and season priorities
              together through FutureFunded.
            </p>
            <Link href="/c/connect-atx-elite" prefetch={false}>
              Explore the campaign example <ArrowUpRight size={20} />
            </Link>
            <small>
              {givingOpen
                ? "Giving is open on this campaign."
                : "Campaign preview · Giving is not open yet."}
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}
export function AccessExperience({ availability }) {
  return (
    <section
      id="access"
      className={cx("access-chapter container")}
      aria-labelledby="access-title"
    >
      <div className={cx("access-intro")}>
        <Chapter number="04">YOUR NEXT CHAPTER</Chapter>
        <h2 id="access-title">
          Let’s build
          <br />
          what comes <em>next.</em>
        </h2>
        <p>
          Bring the mission. We’ll talk about the right way to make it happen.
        </p>
        <div className={cx("access-process")}>
          <p>
            <span>01</span> Tell us about your organization.
          </p>
          <p>
            <span>02</span> Confirm fit, availability, and fees.
          </p>
          <p>
            <span>03</span> Agree your campaign setup.
          </p>
        </div>
        <details>
          <summary>What happens after I request access?</summary>
          <p>
            Your request is reviewed before setup is agreed. Submitting it does
            not create an account, subscribe you to marketing, publish a
            campaign, or authorize payment.
          </p>
        </details>
        <details>
          <summary>Can we use our own identity?</summary>
          <p>
            Branding scope is agreed during setup. The samples show design
            possibilities; custom domains and multi-organization management are
            not offered as self-service features here.
          </p>
        </details>
        <details>
          <summary>What does FutureFunded cost?</summary>
          <p>
            Public plans have not been announced. Availability, platform fees,
            and payment-processing arrangements are confirmed before launch.
            There is no charge to inquire.
          </p>
        </details>
      </div>
      <div className={cx("access-form")}>
        <div className={cx("access-form-heading")}>
          <span className={cx("small-label")}>ORGANIZATION ACCESS</span>
          <h3>Start with your mission.</h3>
          <p>Tell us who you serve and what you want to build.</p>
        </div>
        <InquiryForm
          purpose="Early access"
          availability={availability}
          close={() =>
            document
              .getElementById("access-title")
              ?.scrollIntoView({ block: "start" })
          }
        />
      </div>
    </section>
  );
}
