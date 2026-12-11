import "server-only";
import { OrganizerGatewayAccount } from "@/components/organizer/OrganizerGatewayAccount";
import { authorizedOrganizerRuntime } from "@/server/organizer/authorized-runtime";
import { hostedOrganizerRequestAllowed } from "@/server/organizer/hosted-preview-config";
import Link from "next/link";
import { headers } from "next/headers";
import { organizerAuthConfigured, getOrganizerAuth, organizerSubject } from "@/lib/organizer-auth";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { OrganizerGatewaySignIn } from "@/components/organizer/OrganizerGatewaySignIn";
import { hostedConnectOnboardingSettings, connectOnboardingRequestAllowed } from "@/server/connect-sandbox/config";
import { financialRequestAllowed } from "@/server/organizer/financial-report";
import styles from "@/components/organizer/OrganizerGateway.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Organizer Access | FutureFunded",
  robots: { index: false, follow: false },
};

const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const ROLES = new Set(["owner", "publisher", "editor"]);

/** Development-only gateway. Does not change campaign authorization or provisioning. */
export default async function OrganizerGateway() {
  const requestHeaders = await headers();
  const hosted = authorizedOrganizerRuntime();
  const enabled = organizerAuthConfigured() && (!hosted || hostedOrganizerRequestAllowed(requestHeaders, hosted.origin));
  let authenticated = false;
  let accountEmail = "";
  let unavailable = false;
  let workspaces: { slug: string; role: string; active: boolean; name: string | null }[] = [];

  if (enabled) {
    try {
      const session = await getOrganizerAuth().api.getSession({ headers: await headers() });
      if (session?.user?.emailVerified === true) {
        authenticated = true;
        accountEmail = session.user.email;
        const subject = organizerSubject(session.user.email);
        const database = getOrganizerDispatchDatabase();
        const result = await database.executor.query<{ campaign_slug: string; role: string; active: boolean; display_name: string | null }>(
          `SELECT m.campaign_slug, m.role, o.display_name,
             COALESCE(c.status = 'active' AND o.status = 'active', false) AS active
           FROM ff_organizer_dispatch.ff_campaign_organizer_members m
           LEFT JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug = m.campaign_slug
           LEFT JOIN ff_organizer_dispatch.ff_organizations o ON o.id = c.organization_id
           WHERE m.actor_subject = $1 ORDER BY m.campaign_slug ASC LIMIT 100`,
          [subject],
        );
        workspaces = result.rows
          .filter(row => SLUG.test(row.campaign_slug) && ROLES.has(row.role))
          .map(row => ({ slug: row.campaign_slug, role: row.role, active: row.active, name: row.display_name }));
      }
    } catch {
      // No membership details are disclosed when the auth/database service is unavailable.
      unavailable = true;
    }
  }

  return <main className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>FutureFunded <span>· Organizer</span></Link>
        {authenticated && <OrganizerGatewayAccount email={accountEmail}/>}
        <Link href="/" className={styles.back}>Return to platform</Link>
      </header>
      <section className={styles.card} aria-labelledby="gateway-heading">
        <p className={styles.eyebrow}>Private workspace access</p>
        <h1 id="gateway-heading">Your workspaces</h1>
        {!enabled ? <>
          <p>Organizer access is not available in this environment.</p>
          <p className={styles.note}>Please contact support if you need organizer access.</p>
        </> : unavailable ? <>
          <p role="alert">We could not load organizer access. Please try again later.</p>
        </> : !authenticated ? <>
          <p>Sign in with your approved organizer email to see your available workspaces.</p>
          <OrganizerGatewaySignIn />
        </> : workspaces.length === 0 ? <>
          <p>No organizer workspace has been assigned to this account.</p>
          <p className={styles.note}>Signing in does not grant access. A campaign owner must authorize membership.</p>
        </> : <>
          <p>Manage the campaigns you have access to. For platform inquiries and administration, use <Link href="/platform/inquiries">Operator access</Link> (separate authorization).</p>
          <ul className={styles.list}>
            {workspaces.map(workspace => {
              const provisioned = workspace.active;
              const finances = financialRequestAllowed(requestHeaders,workspace.slug) && workspace.active && workspace.role === "owner";
              const setup = workspace.active && workspace.role === "owner" ? hostedConnectOnboardingSettings(workspace.slug) : null;
              return <li key={workspace.slug} className={styles.item}>
                <div>
                  <strong>{workspace.active && workspace.name ? workspace.name : workspace.slug}</strong>
                  <span className={styles.role}>Role: {workspace.role}</span>
                </div>
                {provisioned && workspace.active
                  ? <Link className={styles.open} href={`/organizer/${workspace.slug}`}>Open workspace</Link>
                  : finances ? <Link className={styles.open} prefetch={false} href={`/organizer/${workspace.slug}/finances`}>Open finances</Link>
                  : <span className={styles.workspaceStatus}>{provisioned ? "Workspace unavailable" : "Workspace not set up"}</span>}
                {setup && connectOnboardingRequestAllowed(setup,requestHeaders) && <Link className={styles.open} prefetch={false} href={`/organizer/${workspace.slug}/stripe`}>Stripe sandbox setup</Link>}
                {provisioned && finances && <Link className={styles.open} prefetch={false} href={`/organizer/${workspace.slug}/finances`}>Finances</Link>}
              </li>;
            })}
          </ul>
        </>}
      </section>
      <footer className={styles.footer}>Private access · Organization permissions apply.</footer>
    </div>
  </main>;
}
