import Link from "next/link";
import styles from "./TrustPage.module.css";

export type TrustTopic = "privacy" | "terms" | "refund-policy" | "contact";

type Policy = { title: string; eyebrow: string; summary: string; sections: {heading: string; body: string}[] };

// REVIEW GATE: These pages are informational drafts, NOT approved legal policies.
// Replace with counsel-reviewed, operator-verified disclosures before activating payments.
const topics: Record<TrustTopic, Policy> = {
  privacy: {
    title: "Privacy & supporter data", eyebrow: "PRIVACY", summary: "Information about supporter data and the fundraising experience.",
    sections: [
      { heading: "What this page will cover", body: "The approved policy will identify the entities handling supporter data, categories collected, purposes, service providers, retention, and available privacy choices." },
      { heading: "Data-sharing disclosure", body: "Details about what organizers can see, what payment providers process, and any marketing or analytics use must be verified before publication." },
      { heading: "Your questions", body: "The platform's verified privacy contact and rights-request process will be published here once confirmed." }
    ]
  },
  terms: {
    title: "Terms & responsibilities", eyebrow: "TERMS", summary: "How the platform, campaign organizers, and supporters interact.",
    sections: [
      { heading: "Platform and organizer roles", body: "The final terms must distinguish FutureFunded's technology services from the responsibilities of each fundraising organizer." },
      { heading: "Giving and campaign availability", body: "The approved terms will explain eligibility, campaign restrictions, service limitations, transaction handling, and relevant user obligations." },
      { heading: "Disputes and contact", body: "Jurisdiction, dispute procedures, and verified contact information must be reviewed before these terms are made effective." }
    ]
  },
  "refund-policy": {
    title: "Refunds & contribution questions", eyebrow: "CONTRIBUTIONS", summary: "How supporters can find information about corrections and refund requests.",
    sections: [
      { heading: "Current state", body: "This campaign is presented in preview mode. No contribution should be treated as processed solely because a visitor selected an amount." },
      { heading: "Before live giving", body: "The published refund policy must describe who handles requests, eligibility, deadlines, payment-provider processes, exceptions, and a working support channel." },
      { heading: "Fees and tax treatment", body: "Any processing fees, payout details, and tax-deductibility representations must match the real legal and operational arrangement." }
    ]
  },
  contact: {
    title: "Contact & support", eyebrow: "HELP", summary: "Find the right contact path for a campaign or the FutureFunded platform.",
    sections: [
      { heading: "Campaign questions", body: "For campaign-specific funding questions, review the Questions about giving section of the campaign. Organizer contact information is shown only when available." },
      { heading: "Platform support", body: "A verified platform support address or working support request flow must be added before this page is considered ready for live payment operations." },
      { heading: "Payment-related requests", body: "After payments are enabled, receipts and the published refund procedure should provide the correct request destination and escalation path." }
    ]
  }
};

const navigation: {href: string; label: string; topic: TrustTopic}[] = [
  {href: "/privacy", label: "Privacy", topic: "privacy"},
  {href: "/terms", label: "Terms", topic: "terms"},
  {href: "/refund-policy", label: "Refunds", topic: "refund-policy"},
  {href: "/contact", label: "Contact", topic: "contact"}
];

export function TrustPage({topic}: {topic: TrustTopic}) {
  const policy = topics[topic];
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>FutureFunded<span className={styles.dot}>.</span></Link>
        <Link href="/c/connect-atx-elite" className={styles.back}>Campaign <span aria-hidden="true">↗</span></Link>
      </header>
      <div className={styles.content}>
        <aside className={styles.side} aria-label="Trust center navigation">
          <div className={styles.sideTitle}>TRUST CENTER</div>
          <nav>{navigation.map(item => <Link key={item.topic} href={item.href} aria-current={item.topic === topic ? "page" : undefined} className={item.topic === topic ? styles.active : styles.navLink}>{item.label}</Link>)}</nav>
        </aside>
        <article className={styles.article}>
          <div className={styles.eyebrow}>{policy.eyebrow} / FUTUREFUNDED</div>
          <h1>{policy.title}</h1>
          <p className={styles.summary}>{policy.summary}</p>
          <div className={styles.draft} role="note"><strong>Draft — not a published policy.</strong> This page is a foundation awaiting business verification and legal review. It does not establish refund rights, privacy commitments, or operative terms.</div>
          <div className={styles.sections}>
            {policy.sections.map(section => <section key={section.heading}><h2>{section.heading}</h2><p>{section.body}</p></section>)}
          </div>
          {topic === "contact" && <Link href="/c/connect-atx-elite#supporter-desk" className={styles.action}>View campaign questions <span aria-hidden="true">↗</span></Link>}
          <p className={styles.status}>Publication status: Awaiting approved content and verified contact information.</p>
        </article>
      </div>
      <footer className={styles.footer}><span>Fundraising infrastructure by <strong>FutureFunded</strong></span><span>Trust Center · Draft</span></footer>
    </main>
  );
}
