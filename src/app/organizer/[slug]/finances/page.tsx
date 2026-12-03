import Link from "next/link";
import {FinancialActions} from "./FinancialActions";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { FinancialReportDenied, financialRequestAllowed, readFinancialReport } from "@/server/organizer/financial-report";
import styles from "@/components/organizer/OrganizerStudio.module.css";
import reportStyles from "./finances.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Finances | FutureFunded Organizer Studio",robots:{index:false,follow:false},referrer:"no-referrer" as const};
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
export default async function FinancePage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  if(!financialRequestAllowed(await headers(),slug)) notFound();
  let report;
  try {report=await readFinancialReport(slug);} catch(e) {
    if(e instanceof FinancialReportDenied) notFound();
    return <main className={styles.page}><div className={styles.shell}><Link href="/organizer">Return to workspaces</Link><h1>Financial report unavailable</h1><p role="alert">We could not retrieve the current ledger. No estimates are displayed.</p></div></main>;
  }
  return <main className={styles.page}><div className={styles.shell}>
    <header className={styles.header}><Link className={styles.brand} href="/organizer">FutureFunded <span>Organizer Studio</span></Link><div className={styles.headerAside}>{report.organization}<span>{report.environment === "live" ? "Private live workspace" : "Private sandbox workspace"}</span></div></header>
    <section className={reportStyles.workspace} aria-labelledby="finance-heading">
      <nav className={reportStyles.nav} aria-label="Workspace"><Link href="/organizer">Workspaces</Link>{slug==="connect-atx-elite"&&<Link href={`/organizer/${slug}`}>Campaign Studio</Link>}<span aria-current="page">Finances</span></nav>
      <p className={reportStyles.eyebrow}>Financial management · {report.environment === "live" ? "Live ledger" : "Test only"}</p><h1 id="finance-heading">Every contribution accounted for.</h1><p>{report.organization} · Verified donation ledger · USD</p>
      <dl className={reportStyles.metrics}>{([["Lifetime gross",report.totals.grossCents],["Retained principal",report.totals.remainingPrincipalCents],["Refunded",report.totals.refundedCents],["Disputed",report.totals.disputedCents]] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>
      <p className={reportStyles.note}>The contribution ledger totals exclude provider fees and payouts. {report.environment === "sandbox" ? "No real funds are collected by this sandbox." : "Retained principal is not a bank balance or payout."}</p>
      {report.providerAccounting && <section aria-label="Recent charge accounting"><h2>Recent charge accounting</h2><p>Provider-verified sample of {report.providerAccounting.count} most recent verified charges. Original charge amounts only; excludes subsequent refunds, disputes, adjustments and payouts.</p><dl className={reportStyles.metrics}>{([ ["Sample original gross",report.providerAccounting.grossCents], ["Original charge fees",report.providerAccounting.feeCents], ["Original charge net",report.providerAccounting.netCents] ] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl></section>}
      {report.environment === "live" && "settlement" in report && report.settlement && <section aria-label="Provider account settlement"><h2>Provider account settlement</h2><p>Account-wide snapshot, not campaign totals or confirmation of a bank deposit. Observed {report.settlement.observedAt}.</p><dl className={reportStyles.metrics}><div><dt>Available USD balance</dt><dd>{money(report.settlement.availableCents)}</dd></div><div><dt>Pending USD balance</dt><dd>{money(report.settlement.pendingCents)}</dd></div></dl><h3>Recent payouts (up to three)</h3>{report.settlement.payouts.length===0?<p>No recent payouts returned.</p>:<div className={reportStyles.tableWrap} role="region" aria-label="Recent payout records" tabIndex={0}><table><thead><tr><th scope="col">Reference</th><th scope="col">Amount</th><th scope="col">Provider status</th><th scope="col">Underlying records</th></tr></thead><tbody>{report.settlement.payouts.map(p=><tr key={p.reference}><td>{p.reference}</td><td>{money(p.amountCents)}</td><td>{p.status}</td><td>{p.reconciliation==="matched"?"Net matches payout":p.reconciliation==="mismatch"?"Mismatch — review required":"Not reconciled"}</td></tr>)}</tbody></table></div>}<p>{report.settlement.morePayouts?"Older payouts are outside this sample. ":""}Manual payouts and incomplete provider lists are not reconciled here. Bank settlement and lifetime reconciliation remain separate.</p></section>}
      <div className={reportStyles.sectionHead}><h2>Transactions <span>({report.totals.attempts})</span></h2><a className={reportStyles.export} href={`/api/organizer/${slug}/finances?format=csv`}>Export ledger CSV</a></div>
      {report.transactions.length===0?<p>No {report.environment} transactions recorded for this campaign.</p>:<div className={reportStyles.tableWrap} tabIndex={0} role="region" aria-label="Transaction ledger"><table><thead><tr><th scope="col">Reference</th><th scope="col">Status</th><th scope="col">Gross</th><th scope="col">Refunded</th><th scope="col">Retained</th></tr></thead><tbody>{report.transactions.map(t=><tr key={t.reference}><td>{t.reference}</td><td>{t.state}</td><td>{money(t.grossCents)}</td><td>{money(t.refundedCents)}</td><td>{money(t.remainingPrincipalCents)}</td></tr>)}</tbody></table></div>}
      {report.environment==="sandbox"&&<FinancialActions slug={slug} transactions={report.transactions}/>}
    </section></div></main>;
}
