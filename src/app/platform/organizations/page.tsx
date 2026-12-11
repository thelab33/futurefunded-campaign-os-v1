import "server-only";
import { enrollmentEnabled,listEnrollments } from "@/server/platform/enrollment";
import { EnrollmentRevoke } from "@/components/platform/EnrollmentRevoke";
import Link from "next/link";
import { currentOperator } from "@/server/platform/operator-auth";
import { readCustomerDirectory } from "@/server/platform/customer-directory";
import { ProvisionCampaignPanel } from "@/components/platform/InboxControls";
import { OperatorSignOut } from "@/components/platform/OperatorSignIn";
import s from "@/components/platform/PlatformInbox.module.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "Customer organizations | FutureFunded", robots: {index:false,follow:false}, referrer:"no-referrer" as const };
export default async function Organizations({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const query=await searchParams;
  const page=typeof query.page==='string' && /^\d{1,4}$/.test(query.page) ? Math.max(1,Math.min(1000,Number(query.page))) : 1;
  let operator: Awaited<ReturnType<typeof currentOperator>> = null;
  let data: Awaited<ReturnType<typeof readCustomerDirectory>> = null;
  let unavailable=false;
  let enrollments:Awaited<ReturnType<typeof listEnrollments>>=[];let enrollmentError=false;
  try { operator=await currentOperator(); if(operator) {data=await readCustomerDirectory(page);try{enrollments=await listEnrollments();}catch{enrollmentError=true;}} } catch { unavailable=true; }
  return <main className={s.page}><div className={s.wrap}>
    <header className={s.header}><Link href="/" className={s.brand}>FutureFunded <span>Operations</span></Link><nav aria-label="Platform navigation"><Link href="/platform/inquiries">Customer inquiries</Link>{operator&&<OperatorSignOut/>}</nav></header>
    <div className={s.heading}><p className={s.eyebrow}>Private platform administration</p><h1>Customer organizations</h1><p>Manage private campaign setup without changing payment routing or publication permissions.</p></div>
    {unavailable?<section className={s.empty} role="alert"><h2>Customer directory unavailable</h2><p>Check the existing operator and provisioning configuration. No customer records are displayed.</p><Link href="/platform/organizations">Retry</Link></section>:!operator||!data?<section className={s.login}><h2>Approved operator access required</h2><p>Sign in through the platform operations inbox. Organizer membership alone does not grant platform access.</p><Link href="/platform/inquiries">Open operator sign-in</Link></section>:<>
      <section className={s.provision}><p className={s.eyebrow}>Onboarding workflow</p><h2>From private setup to organizer handoff</h2><ol><li>Invite a new owner or confirm an existing verified organizer account.</li><li>Create a private organization campaign below.</li><li>Ask the assigned owner to sign in at <Link href="/organizer">Organizer Studio</Link> and complete campaign content.</li><li>Review publication and authorized payment setup separately.</li></ol><p>No live payments or public publication are triggered here.</p></section>
      {enrollmentEnabled()&&<><ProvisionCampaignPanel invite/><section className={s.provision}><h2>Customer invitations</h2>{enrollmentError?<p>Enrollment records unavailable.</p>:enrollments.length?enrollments.map(r=><article key={r.id}><strong>{r.campaign_slug}</strong> · {r.status} {(["pending","invited"].includes(r.status))&&<EnrollmentRevoke id={r.id}/>}</article>):<p>No invitations recorded.</p>}</section></>}
      <ProvisionCampaignPanel/>
      <section aria-labelledby="directory-title"><div className={s.toolbar}><h2 id="directory-title">Campaign directory</h2><Link href="/platform/organizations">Refresh directory</Link></div>
      {!data.rows.length?<section className={s.empty}><h2>No campaigns on this page</h2></section>:<div className={s.list}>{data.rows.map(row=><article className={s.card} key={row.campaign_slug}><div className={s.cardHeader}><div><p className={s.eyebrow}>{row.organization_name}</p><h2>{row.campaign_name??row.campaign_slug}</h2><p>{row.campaign_slug}</p></div><div className={s.meta}><span className={s.badge}>{row.active?"Active registry":"Inactive registry"}</span><small>Saved visibility: {row.visibility??"Not configured"}</small><small>{row.owner_assigned?"Owner assigned":"Owner not assigned"}</small></div></div><div className={s.cardFooter}><small>Saved visibility is not proof of public availability or payment readiness.</small><Link href={`/organizer/${encodeURIComponent(row.campaign_slug)}`}>Owner workspace</Link>{row.visibility==="published"&&<Link href={`/c/${encodeURIComponent(row.campaign_slug)}`}>Public campaign</Link>}</div></article>)}</div>}
      <nav className={s.pagination} aria-label="Customer directory pages">{page>1&&<Link href={`?page=${page-1}`}>Previous</Link>}<span>Page {page}</span>{data.more&&<Link href={`?page=${page+1}`}>Next</Link>}</nav></section>
    </>}
    <footer className={s.footer}>Operator-only workspace. Campaign membership remains independently enforced.</footer>
  </div></main>;
}
