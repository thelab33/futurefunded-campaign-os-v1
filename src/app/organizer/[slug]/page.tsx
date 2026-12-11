import { commercialFinanceSetupAllowed } from "@/server/organizer/commercial-finance-access";
import { commercialConnectSettings } from "@/server/connect-sandbox/config";
import { canonicalSandboxSelected } from "@/server/organizer/canonical-sandbox-status";
import { VALID_CAMPAIGN_SLUG } from "@/server/organizer/campaign-authority";
import { productionRecognitionEnabled, productionSponsorshipEnabled } from "@/server/organizer/production-sponsorship-policy";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";
import { hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
import {signInIssue} from "@/domain/organizer/sign-in-feedback";
import Link from "next/link";
import { headers } from "next/headers";
import { localDispatchRequestAllowed } from "@/server/organizer/publication-policy";
import { notFound, redirect } from "next/navigation";
import { organizerAuthConfigured } from "@/lib/organizer-auth";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { hostedPrivateOperationsEnabled } from "@/server/organizer/commercial-preview-policy";
import { localTrustEnabled, privateTrustEnabled } from "@/server/organizer/campaign-trust";
import { OrganizerStudio } from "@/components/organizer/OrganizerStudio";
import { OrganizerSignIn } from "@/components/organizer/OrganizerSignIn";
import { localJournalConfigured } from "@/server/campaigns/local-journal";
import { financialRequestAllowed } from "@/server/organizer/financial-report";
import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import styles from "@/components/organizer/OrganizerStudio.module.css";
export const dynamic = "force-dynamic";
export const metadata = {title: "Organizer Studio | FutureFunded",robots:{index:false,follow:false}};
export default async function OrganizerPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{error?:string|string[];view?:string|string[]}>}) {
 const {slug} = await params;
 const query=await searchParams;
 const issue=signInIssue(query.error);
 const configured = organizerAuthConfigured();
 const principal = configured ? await requireOrganizerPrincipal(slug) : null;
 const source = principal ? await readStudioCampaign(slug, principal.actor) : null;
 // A generic sign-in page does not disclose campaign existence or grant access.
 const showSignIn = configured && !principal && VALID_CAMPAIGN_SLUG.test(slug);
 if (slug !== "connect-atx-elite" && !source && !showSignIn) {
   if (principal?.role === "owner" && financialRequestAllowed(await headers(),slug)) redirect(`/organizer/${slug}/finances`);
   notFound();
 }
 return <main className={styles.page}><div className={styles.shell}>
   <header className={styles.header}>
     {principal
       // Native navigation lets the editor's beforeunload guard protect unsaved changes.
       // eslint-disable-next-line @next/next/no-html-link-for-pages
       ? <a href="/" className={styles.brand}>FutureFunded <span>Organizer Studio</span></a>
       : <Link href="/" className={styles.brand}>FutureFunded <span>Organizer Studio</span></Link>}
     <div className={styles.headerAside}>{!principal && (slug === "connect-atx-elite" ? "Connect ATX Elite" : "Organizer access")}<span>Private organizer workspace</span>{principal?.role === "owner" && commercialConnectSettings(slug) && <Link href={`/organizer/${encodeURIComponent(slug)}/stripe`} style={{display:"inline-block",marginRight:"1rem"}}>Stripe sandbox setup</Link>}{principal?.role === "owner" && process.env.VERCEL_ENV === "production" && <Link href={`/organizer/${slug}/launch`}>Launch status</Link>}</div></header>
   {!configured ? <section className={styles.intro}><h1>Organizer sign-in is not configured.</h1><p>Approved credentials, delivery and schema verification are required. No campaign data has been changed.</p></section>
   : principal && source ? <OrganizerStudio financeSetupAvailable={principal.role === "owner" && await commercialFinanceSetupAllowed(await headers(),slug)} canonicalSandbox={principal.role === "owner" && canonicalSandboxSelected(slug)} productionRuntime={process.env.VERCEL_ENV === "production"} hostedPublicEnabled={hostedPublicOperationsEnabled(slug)} trustEnabled={privateTrustEnabled()} productionSponsorshipEnabled={productionSponsorshipEnabled(slug)} productionRecognitionEnabled={productionRecognitionEnabled(slug)} productionContactEnabled={productionCampaignOperationEnabled(slug,"contact")} productionUpdatesEnabled={productionCampaignOperationEnabled(slug,"updates")} privateOperationsPreview={hostedPrivateOperationsEnabled() && !localTrustEnabled()} localPublicationEnabled={localDispatchRequestAllowed(slug, await headers())} financialReportingAvailable={principal.role === "owner" && financialRequestAllowed(await headers(),slug)} initialView={query.view === "updates" || query.view === "operations" ? query.view : "overview"} slug={slug} organization={source.organization} role={principal.role} journalPreviewUrl={slug === "connect-atx-elite" && localJournalConfigured() ? `/c/${slug}?studio=journal` : undefined}/>
   : <OrganizerSignIn key={issue??"sign-in"} slug={slug} initialIssue={issue}/>}
 </div></main>;
}
