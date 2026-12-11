import Link from "next/link";
import styles from "@/components/organizer/OrganizerStudio.module.css";

export default function OrganizerNotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link className={styles.brand} href="/">
            FutureFunded
            <span>Organizer Studio</span>
          </Link>
          <Link href="/">Return to platform</Link>
        </header>

        <section
          aria-labelledby="workspace-heading"
          style={{
            maxWidth: 560,
            margin: "48px auto",
            padding: "40px",
            background: "#ffffff",
            color: "#202420",
            border: "1px solid #e3e0d9",
            borderRadius: 18,
            boxShadow: "0 12px 32px rgba(0,0,0,.04)"
          }}
        >
          <p style={{
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: ".12em"
          }}>
            FUTUREFUNDED · PRIVATE WORKSPACE
          </p>

          <h1 id="workspace-heading">
            Workspace unavailable.
          </h1>

          <p style={{ lineHeight: 1.65 }}>
            This workspace may require an active
            organizer session, additional permissions,
            or completed account setup.
          </p>

          <Link
            href="/organizer"
            style={{
              display: "block",
              padding: "16px 20px",
              marginTop: 24,
              background: "#913b23",
              color: "#ffffff",
              borderRadius: 8,
              textAlign: "center",
              fontWeight: 700,
              textDecoration: "none"
            }}
          >
            Return to your workspaces
          </Link>

          <p style={{
            marginTop: 24,
            fontSize: 14,
            lineHeight: 1.6
          }}>
            Sign in using your approved organizer
            account. If you already have access,
            contact your organization administrator.
          </p>

          <hr style={{
            border: 0,
            borderTop: "1px solid #e3e0d9",
            margin: "24px 0"
          }} />

          <Link href="/contact">
            Contact FutureFunded support
          </Link>
        </section>
      </div>
    </main>
  );
}
