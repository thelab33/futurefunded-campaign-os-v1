import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { readProductionLaunchStatus } from "@/server/organizer/production-launch-status";
import styles from "@/components/organizer/OrganizerStudio.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Launch status | FutureFunded", robots: { index: false, follow: false } };

export default async function LaunchStatusPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const principal = await requireOrganizerPrincipal(slug);
  if (principal?.role !== "owner") notFound();
  const report = await readProductionLaunchStatus(slug);
  if (!report) notFound();
  const labels = { PASS: "Available", BLOCKED: "Needs attention", UNAVAILABLE: "Could not confirm" };
  return <main className={styles.page}><div className={styles.shell}>
    <header className={styles.header}><Link href={`/organizer/${slug}`}>Back to Organizer Studio</Link></header>
    <section className={styles.intro}>
      <h1>Launch status</h1>
      <p>Current service checks for your campaign. Refresh this page after an approved change.</p>
      <ul>{report.checks.map(check => <li key={check.id}><strong>{check.label}:</strong> {labels[check.status]}{check.detail && <p>{check.detail}</p>}</li>)}</ul>
      <h2>Confirm the complete experience</h2>
      <p>Available services alone do not establish completed donations, receipt delivery or payouts.</p>
      <ul>{report.verificationStillRequired.map(item => <li key={item}>{item}</li>)}</ul>
      <p>Checked <time dateTime={report.checkedAt}>{report.checkedAt}</time></p>
    </section>
  </div></main>;
}
