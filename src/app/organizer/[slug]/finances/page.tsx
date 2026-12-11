import { TransactionRegister } from "./TransactionRegister";
import Link from "next/link";
import { commercialFinanceSetupAllowed } from "@/server/organizer/commercial-finance-access";
import {FinancialActions} from "./FinancialActions";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { FinancialReportDenied, financialRequestAllowed, readFinancialReport } from "@/server/organizer/financial-report";
import styles from "@/components/organizer/OrganizerStudio.module.css";
import reportStyles from "./finances.module.css";
import setupStyles from "./finance-setup.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Finances | FutureFunded Organizer Studio",robots:{index:false,follow:false},referrer:"no-referrer" as const};
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
export default async function FinancePage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const requestHeaders=await headers();
  const setup = () => <main className={styles.page}><div className={styles.shell}>
    <header className={styles.header}><Link className={styles.brand} href="/organizer">FutureFunded <span>Organizer Studio</span></Link><div className={styles.headerAside}>Financial management<span>Private sandbox workspace</span></div></header>
    <section className={setupStyles.workspace} aria-labelledby="finance-setup-heading">
      <nav className={setupStyles.nav} aria-label="Workspace"><Link href="/organizer">Workspaces</Link><Link href={`/organizer/${slug}`}>Campaign Studio</Link><span aria-current="page">Finances</span></nav>
      <div className={setupStyles.hero}><p className={setupStyles.eyebrow}>FINANCIAL MANAGEMENT · TEST ONLY</p><h1 id="finance-setup-heading">Financial Studio</h1><p>Sandbox financial setup required. Complete the steps below to unlock your verified donation ledger.</p></div>
      <div className={setupStyles.notice}><strong>Sandbox mode — no real money</strong><p>No verified financial report is available. Balances are not estimated, and CSV export remains unavailable.</p></div>
      <div className={setupStyles.panel}><h2>Complete your financial setup</h2><p>Review each requirement in order. Your payment destination must be independently verified.</p>
      <ol className={setupStyles.steps}>
        <li><div><h3>Connect your Stripe sandbox account</h3><p>Create or resume onboarding and verify your organization’s payment capabilities.</p></div><Link className={setupStyles.primary} href={`/organizer/${slug}/stripe`}>Open Stripe sandbox setup</Link></li>
        <li><div><h3>Review campaign publication</h3><p>Review your saved campaign content and publication status in Studio.</p></div><Link className={setupStyles.secondary} href={`/organizer/${slug}/brand`}>Review Brand &amp; Media</Link></li>
        <li><div><h3>Verify financial registration</h3><p>FutureFunded must approve the sandbox account mapping before verified transactions and reporting become available.</p></div><Link className={setupStyles.secondary} href={`/organizer/${slug}`}>Return to Studio</Link></li>
      </ol></div>
      <div className={setupStyles.panel}><h2>Available after financial registration</h2><div className={setupStyles.grid}>{["Contribution ledger", "Refund reconciliation", "Verified financial totals", "CSV export"].map(label => <div key={label}><strong>{label}</strong><span>Requires verified reporting</span></div>)}</div></div>
      <p className={setupStyles.footer}>Payment activation is separate from campaign publication. No real funds are collected in sandbox mode.</p>
    </section></div></main>;
  if(!financialRequestAllowed(requestHeaders,slug)) {
    if(await commercialFinanceSetupAllowed(requestHeaders,slug)) return setup();
    notFound();
  }
  let report;
  try {report=await readFinancialReport(slug);} catch(e) {
    if(e instanceof FinancialReportDenied) {
      if(await commercialFinanceSetupAllowed(requestHeaders,slug)) return setup();
      notFound();
    }
    return <main className={styles.page}><div className={styles.shell}><Link href="/organizer">Return to workspaces</Link><h1>Financial report unavailable</h1><p role="alert">We could not retrieve the current ledger. No estimates are displayed.</p></div></main>;
  }
  return <main className={styles.page}><div className={styles.shell}>
    <header className={styles.header}><Link className={styles.brand} href="/organizer">FutureFunded <span>Organizer Studio</span></Link><div className={styles.headerAside}>{report.organization}<span>{report.environment === "live" ? "Private live workspace" : "Private sandbox workspace"}</span></div></header>
    <section className={reportStyles.workspace} aria-labelledby="finance-heading">
      <nav className={reportStyles.nav} aria-label="Workspace"><Link href="/organizer">Workspaces</Link><Link href={`/organizer/${slug}`}>Campaign Studio</Link><span aria-current="page">Finances</span></nav>
      <p className={reportStyles.eyebrow}>Financial management · {report.environment === "live" ? "Live ledger" : "Test only"}</p><h1 id="finance-heading">Financial Studio</h1><p>{report.organization} · Verified donation ledger · USD</p>
      <nav className={reportStyles.tools} aria-label="Financial tools"><a href="#financial-overview">Overview</a><a href="#transactions">Transactions</a><Link href={`/organizer/${slug}/stripe`}>Payments</Link></nav>
      <div className={reportStyles.summaryGrid}><div id="financial-overview" className={reportStyles.balance}><span>{report.environment === "live" ? "Live ledger" : "Test ledger"} · Retained principal</span><strong>{money(report.totals.remainingPrincipalCents)}</strong><p>Not a payout or bank balance.</p></div>
      <dl className={reportStyles.metrics}>{([["Lifetime gross",report.totals.grossCents],["Refunded",report.totals.refundedCents],["Disputed",report.totals.disputedCents]] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl></div>
      <p className={reportStyles.note}>The contribution ledger totals exclude provider fees and payouts. {report.environment === "sandbox" ? "No real funds are collected by this sandbox." : "Retained principal is not a bank balance or payout."}</p>
      {report.providerAccounting && <section aria-label="Recent charge accounting"><h2>Recent charge accounting</h2><p>Provider-verified sample of {report.providerAccounting.count} most recent verified charges. Original charge amounts only; excludes subsequent refunds, disputes, adjustments and payouts.</p><dl className={reportStyles.metrics}>{([ ["Sample original gross",report.providerAccounting.grossCents], ["Original charge fees",report.providerAccounting.feeCents], ["Original charge net",report.providerAccounting.netCents] ] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl></section>}
      {report.environment === "live" && "settlement" in report && report.settlement && <section aria-label="Provider account settlement"><h2>Provider account settlement</h2><p>Account-wide snapshot, not campaign totals or confirmation of a bank deposit. Observed {report.settlement.observedAt}.</p><dl className={reportStyles.metrics}><div><dt>Available USD balance</dt><dd>{money(report.settlement.availableCents)}</dd></div><div><dt>Pending USD balance</dt><dd>{money(report.settlement.pendingCents)}</dd></div></dl><h3>Recent payouts (up to three)</h3>{report.settlement.payouts.length===0?<p>No recent payouts returned.</p>:<div className={reportStyles.tableWrap} role="region" aria-label="Recent payout records" tabIndex={0}><table><thead><tr><th scope="col">Reference</th><th scope="col">Amount</th><th scope="col">Provider status</th><th scope="col">Underlying records</th></tr></thead><tbody>{report.settlement.payouts.map(p=><tr key={p.reference}><td>{p.reference}</td><td>{money(p.amountCents)}</td><td>{p.status}</td><td>{p.reconciliation==="matched"?"Net matches payout":p.reconciliation==="mismatch"?"Mismatch — review required":"Not reconciled"}</td></tr>)}</tbody></table></div>}<p>{report.settlement.morePayouts?"Older payouts are outside this sample. ":""}Manual payouts and incomplete provider lists are not reconciled here. Bank settlement and lifetime reconciliation remain separate.</p></section>}
      {report.environment === "sandbox" && process.env.VERCEL_ENV === "production" && <p className={reportStyles.note}>Hosted test ledger · Read-only. Refunds are managed in the Stripe sandbox and reconciled by authenticated webhooks.</p>}
      <div id="transactions" className={reportStyles.sectionHead}><h2>Transactions <span>({report.totals.attempts})</span></h2><a className={reportStyles.export} href={`/api/organizer/${slug}/finances?format=csv`}>Export ledger CSV</a></div>
      <TransactionRegister rows={report.transactions.map(t=>({reference:t.reference,state:t.state,grossCents:t.grossCents,refundedCents:t.refundedCents,remainingPrincipalCents:t.remainingPrincipalCents}))}/>
      {report.environment==="sandbox"&&process.env.VERCEL_ENV!=="production"&&<FinancialActions slug={slug} transactions={report.transactions}/>}
    </section></div></main>;
}
