import { headers } from "next/headers";
import { commercialFinanceSetupAllowed } from "@/server/organizer/commercial-finance-access";
import type { ReactNode } from "react";
import { localJournalConfigured } from "@/server/campaigns/local-journal";
import { StudioEditorSignOut } from "./StudioEditorSignOut";
import styles from "./OrganizerStudio.module.css";

// Native links preserve the editors' beforeunload protection.
/* eslint-disable @next/next/no-html-link-for-pages */
export async function StudioEditorFrame({ slug, organization, role, active, children }: {
  slug: string; organization: string; role: string;
  active: "identity" | "brand" | "launch"; children: ReactNode;
}) {
  const home = `/organizer/${encodeURIComponent(slug)}`;
  const financeSetup = role === "owner" && await commercialFinanceSetupAllowed(await headers(), slug);
  return <main className={`${styles.page} ${styles.editorFrame} ${active === "brand" ? styles.signatureBrandFrame : ""}`}>
    <div className={styles.shell}>
      <header className={styles.header}>
        <a href="/" className={styles.brand}>FutureFunded<span>Organizer Studio</span></a>
        <div className={styles.headerAside}>Campaign workspace<span>Private organizer workspace</span></div>
      </header>
      <div className={styles.editorLayout}>
        <aside className={`${styles.sidebar} ${styles.editorSidebar}`} aria-label="Workspace navigation">
          <div className={`${styles.identity} ${styles.editorIdentity}`}>
            <p className={styles.eyebrow}>Campaign workspace</p>
            <strong>{organization}</strong><span className={styles.role}>{role}</span>
          </div>
          <nav className={`${styles.workspaceNav} ${styles.editorNavigation}`} aria-label="Organizer workspace">
            <a href={home}>Overview</a>
            <a href={`${home}?view=updates`}>Drafts &amp; updates</a>
            <a href={`${home}?view=operations`}>Campaign operations</a>
          </nav>
          <div className={`${styles.account} ${styles.editorNavigation}`}>
            <a href={`${home}/identity`} aria-current={active === "identity" ? "page" : undefined}>Campaign Identity &amp; Story</a>
            <a href={`${home}/brand`} aria-current={active === "brand" ? "page" : undefined}>Brand &amp; Media</a>
            <a href={`${home}/brand?view=preview`} aria-current={active === "launch" ? "page" : undefined}>Preview &amp; publication</a>
            {financeSetup && <a href={`${home}/finances`}>Finances</a>}
            <a href="/organizer">All workspaces</a>
            {slug === "connect-atx-elite" && localJournalConfigured() && <a href={`/c/${encodeURIComponent(slug)}?studio=journal`}>Open private journal<span aria-hidden="true">→</span></a>}
            <a href={`/c/${encodeURIComponent(slug)}`}>View campaign<span aria-hidden="true">→</span></a>
            <StudioEditorSignOut slug={slug} />
          </div>
        </aside>
        <div className={styles.editorContent}>
          <div className={styles.editorBreadcrumb}><a href={home}>Studio</a><span aria-hidden="true">/</span><span>{active === "identity" ? "Identity & Story" : active === "launch" ? "Preview & publication" : "Brand & Media"}</span></div>
          {children}
        </div>
      </div>
    </div>
  </main>;
}
