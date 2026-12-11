import "server-only";
import Link from "next/link";
import { currentOperator } from "@/server/platform/operator-auth";
import { operatorSettings, notificationSettings } from "@/server/platform/operator-config";
import { inboxPage, inquiryStates } from "@/server/platform/inbox-store";
import { OperatorSignIn, OperatorSignOut } from "@/components/platform/OperatorSignIn";
import { InboxSubmit } from "@/components/platform/InboxControls";
import { updateInquiry, retryNotifications } from "./actions";
import s from "@/components/platform/PlatformInbox.module.css";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export const metadata={title:"Private inquiry inbox | FutureFunded",robots:{index:false,follow:false},referrer:"no-referrer" as const};
const labels: Record<string,string>={new:"New",in_progress:"In progress",closed:"Closed",pending:"Queued",processing:"Sending",accepted:"Accepted by email provider",needs_review:"Needs operator review",not_queued:"No alert scheduled"};
export default async function PlatformInbox({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const query=await searchParams;
  const status=typeof query.status==='string'&&inquiryStates.includes(query.status as typeof inquiryStates[number])?query.status:'all';
  const page=typeof query.page==='string'&&/^\d{1,4}$/.test(query.page)?Math.max(1,Math.min(9999,Number(query.page))):1;
  const request=typeof query.request==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(query.request)?query.request:null;
  const settings=operatorSettings();
  let operator:Awaited<ReturnType<typeof currentOperator>>=null;
  let data:Awaited<ReturnType<typeof inboxPage>>|null=null,error=false;
  if(settings)try{operator=await currentOperator();if(operator)data=await inboxPage(status,page,request);}catch{error=true;}
  const notice=typeof query.notice==='string'?query.notice:'';
  const notices:Record<string,string>={saved:"Request status updated.",conflict:"This request changed or is no longer available. Refresh and try again.",queue:"Due notifications checked. Provider acceptance does not confirm delivery.","queue-error":"Notification queue is unavailable. Requests remain saved.",signin:"The sign-in link could not be verified. Request a new link below."};
  return <main className={s.page}><div className={s.wrap}><header className={s.header}><Link href="/" className={s.brand}>FutureFunded <span>Operations</span></Link><nav aria-label="Operator navigation"><Link href="/">Public website</Link>{operator&&<OperatorSignOut/>}</nav></header>
    <div className={s.heading}><p className={s.eyebrow}>Private platform workspace</p><h1>Community starts with a conversation.</h1><p>Review inquiries, keep track of follow-up, and see notification status.</p></div>
    {notices[notice]&&<p className={s.notice} role="status">{notices[notice]}</p>}
    {operator&&<section className={s.provision}><h2>Flagship operations</h2><p>Manage Connect ATX Elite through its authorized organizer workspace. Operator access does not grant campaign membership.</p><p><Link href="/organizer/connect-atx-elite">Campaign workspace →</Link></p><p><Link href="/organizer/connect-atx-elite/finances">Campaign finances →</Link></p><p><Link href="/c/connect-atx-elite">Public campaign →</Link></p><details><summary>Commercial expansion</summary><p><Link href="/platform/organizations">Customer administration →</Link></p></details></section>}
    {!settings?<section className={s.empty}><h2>Operator access is not configured yet.</h2><p>The public inquiry form continues to save requests. This private inbox opens after its operator access and email sender are configured.</p></section>:error?<section className={s.empty} role="alert"><h2>The inbox is temporarily unavailable.</h2><p>No request details have been exposed. Please try again later.</p><Link href="/platform/inquiries">Try again</Link></section>:!operator?<section className={s.login}><p className={s.eyebrow}>Approved operators only</p><h2>Sign in to your inbox.</h2><p>This access is separate from campaign organizer membership.</p><OperatorSignIn/></section>:data&&<>
      <div className={s.toolbar}><nav className={s.filters} aria-label="Filter requests">{['all',...inquiryStates].map(key=><Link key={key} href={`/platform/inquiries?status=${key}`} aria-current={!request&&status===key?'page':undefined}>{key==='all'?'All requests':labels[key]}<span>{key==='all'?data.counts.reduce((sum,x)=>sum+x.total,0):data.counts.find(x=>x.status===key)?.total??0}</span></Link>)}</nav><Link href="/platform/inquiries">Refresh inbox</Link></div>
      <div className={s.queue}><div><strong>{notificationSettings()?"Email alerts enabled":"Email alerts not enabled"}</strong><p>Alerts contain a private inbox link. Existing requests are kept without sending historical alerts. Accepted means the email provider accepted the message.</p></div>{notificationSettings()&&<form action={retryNotifications}><InboxSubmit>Check queued alerts</InboxSubmit></form>}</div>
      {!data.rows.length?<section className={s.empty}><h2>{request?'Request not found':'You’re up to date.'}</h2><p>{request?'It may have expired under the 90-day retention policy.':'No requests match this view.'}</p><Link href="/platform/inquiries">View all requests</Link></section>:<div className={s.list}>{data.rows.map(row=><article key={row.id} className={s.card}><div className={s.cardHeader}><div><p className={s.eyebrow}>{row.organization_type} · {row.purpose}</p><h2>{row.organization}</h2><p>{row.name} · <a href={`mailto:${encodeURIComponent(row.email)}`}>{row.email}</a></p></div><div className={s.meta}><span className={s.badge}>{labels[row.status]}</span><time dateTime={row.created_at.toISOString()}>{row.created_at.toLocaleString('en-US',{timeZone:'America/Chicago',dateStyle:'medium',timeStyle:'short'})} CT</time></div></div><p className={s.message}>{row.message||'No additional message.'}</p><div className={s.cardFooter}><div><small>Reference {row.id}</small><small>Alert: {labels[row.alert_state]??'Unavailable'}</small></div><form action={updateInquiry}><input type="hidden" name="id" value={row.id}/><input type="hidden" name="revision" value={row.revision}/><label htmlFor={`state-${row.id}`}>Follow-up status</label><select id={`state-${row.id}`} name="status" defaultValue={row.status}>{inquiryStates.map(value=><option key={value} value={value}>{labels[value]}</option>)}</select><InboxSubmit>Save status</InboxSubmit></form></div></article>)}</div>}
      {!request&&<nav className={s.pagination} aria-label="Inbox pages">{page>1&&<Link href={`?status=${status}&page=${page-1}`}>Previous</Link>}<span>Page {page}</span>{data.more&&<Link href={`?status=${status}&page=${page+1}`}>Next</Link>}</nav>}
    </>}
    <footer className={s.footer}>Private to approved platform operators. Requests are retained for up to 90 days. Replies are handled from your email application.</footer>
  </div></main>;
}
