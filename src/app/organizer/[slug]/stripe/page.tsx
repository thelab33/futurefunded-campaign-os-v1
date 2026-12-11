import { canonicalSandboxSelected } from "@/server/organizer/canonical-sandbox-status";
import { CanonicalSandboxPanel } from "@/components/organizer/CanonicalSandboxPanel";
import styles from "@/components/organizer/OrganizerStudio.module.css";
import Link from "next/link";
import paymentStyles from "./payment-studio.module.css";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connectSandboxSettings, connectOnboardingRequestAllowed } from "@/server/connect-sandbox/config";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { ConnectSandboxPanel } from "@/components/organizer/ConnectSandboxPanel";
export const dynamic = "force-dynamic";
export const metadata = { title:"Stripe setup · FutureFunded sandbox", robots:{index:false,follow:false}, referrer:"no-referrer" as const };
export default async function StripeSetup({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  if (canonicalSandboxSelected(slug)) {
    const principal=await requireOrganizerPrincipal(slug);
    if(principal?.role!=="owner")notFound();
    return <main className={styles.page}><div className={styles.shell}><header className={styles.header}><Link className={styles.brand} href="/organizer">FutureFunded<span>Organizer Studio</span></Link><span>Private payments workspace</span></header><section className={paymentStyles.workspace}><nav aria-label="Financial tools"><Link href={`/organizer/${slug}`}>Campaign Studio</Link><Link href={`/organizer/${slug}/finances`}>Finances</Link><span aria-current="page">Payments</span></nav><p className={paymentStyles.eyebrow}>Payment administration · Test only</p><h1>Payment Studio</h1><p>Review your payment connection and checkout availability.</p><div className={paymentStyles.notice}>Sandbox environment. Publishing content does not activate real-money payments.</div><CanonicalSandboxPanel slug={slug}/></section></div></main>;
  }
  const settings=connectSandboxSettings(slug);
  if(!settings || !connectOnboardingRequestAllowed(settings,await headers()))notFound();
  if(!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug))notFound();
  const principal=await requireOrganizerPrincipal(slug);
  return <ConnectSandboxPanel slug={slug} signedIn={Boolean(principal)} owner={principal?.role==="owner"}/>;
}
