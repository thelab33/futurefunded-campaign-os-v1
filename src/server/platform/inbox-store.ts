import "server-only";
import { operatorDatabase } from "./operator-db";
export const inquiryStates = ["new", "in_progress", "closed"] as const;
export type InquiryState = typeof inquiryStates[number];
export type InboxRow = { id: string; name: string; email: string; organization: string; organization_type: string; purpose: string; message: string; created_at: Date; status: InquiryState; revision: number; alert_state: string };
export async function inboxPage(status: string, page: number, request: string | null) {
  const db = operatorDatabase();
  const rows = await db.query<InboxRow>(`SELECT i.id,i.name,i.email,i.organization,i.organization_type,i.purpose,i.message,i.created_at,coalesce(w.status,'new') AS status,coalesce(w.revision,0) AS revision,coalesce(n.state,'not_queued') AS alert_state FROM ff_platform.inquiries i LEFT JOIN ff_platform.inquiry_work w ON w.inquiry_id=i.id LEFT JOIN ff_platform.inquiry_notifications n ON n.inquiry_id=i.id WHERE ($1='all' OR coalesce(w.status,'new')=$1) AND ($2::uuid IS NULL OR i.id=$2::uuid) ORDER BY i.created_at DESC,i.id DESC LIMIT 21 OFFSET $3`, [status, request, (page - 1) * 20]);
  const counts = await db.query<{ status: string; total: number }>(`SELECT coalesce(w.status,'new') AS status,count(*)::int AS total FROM ff_platform.inquiries i LEFT JOIN ff_platform.inquiry_work w ON w.inquiry_id=i.id GROUP BY 1`);
  return { rows: rows.rows.slice(0,20), more: rows.rows.length > 20, counts: counts.rows };
}
export async function setInquiryState(id: string, status: InquiryState, revision: number, actor: string) {
  const db = await operatorDatabase().connect();
  try {
    await db.query("BEGIN");
    const present = await db.query("SELECT id FROM ff_platform.inquiries WHERE id=$1 FOR UPDATE", [id]);
    if (!present.rowCount) throw new Error("Request no longer available.");
    await db.query("INSERT INTO ff_platform.inquiry_work(inquiry_id) VALUES($1) ON CONFLICT DO NOTHING", [id]);
    const changed = await db.query(`UPDATE ff_platform.inquiry_work SET status=$2,revision=revision+1,updated_at=now() WHERE inquiry_id=$1 AND revision=$3 RETURNING inquiry_id`, [id,status,revision]);
    if (!changed.rowCount) throw new Error("This request changed. Refresh before updating.");
    await db.query("INSERT INTO ff_platform.inquiry_audit(inquiry_id,actor_subject,status) VALUES($1,$2,$3)", [id,actor,status]);
    await db.query("COMMIT");
  } catch (error) { await db.query("ROLLBACK"); throw error; } finally { db.release(); }
}
