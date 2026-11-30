import "server-only";
import { randomUUID } from "node:crypto";
import { Resend } from "resend";
import { notificationSettings } from "./operator-config";
import { operatorDatabase } from "./operator-db";
/** Durable rows are created atomically by the inquiry INSERT trigger. Provider acceptance is not proof of delivery. */
export async function processInquiryNotifications() {
  const settings = notificationSettings();
  if (!settings) return { enabled: false, accepted: 0 };
  const db = operatorDatabase();
  let accepted = 0;
  const deadline = Date.now()+42000;
  for (let i=0; i<5 && Date.now()<deadline; i++) {
    const lease = randomUUID();
    await db.query(`UPDATE ff_platform.inquiry_notifications SET state='needs_review' WHERE state IN ('pending','processing') AND first_attempt_at < now()-interval '23 hours'`);
    const result = await db.query<{ inquiry_id: string; from_email: string; to_email: string; origin: string }>(`UPDATE ff_platform.inquiry_notifications SET state='processing',lease=$1,lease_until=now()+interval '2 minutes',attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),from_email=coalesce(from_email,$2),to_email=coalesce(to_email,$3),origin=coalesce(origin,$4) WHERE inquiry_id=(SELECT inquiry_id FROM ff_platform.inquiry_notifications WHERE (state='pending' AND next_attempt_at<=now()) OR (state='processing' AND lease_until<now()) ORDER BY next_attempt_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING inquiry_id,from_email,to_email,origin`, [lease,settings.from,settings.recipient,settings.origin]);
    const row = result.rows[0];
    if (!row) break;
    if (!settings.emails.includes(row.to_email)) {
      await db.query("UPDATE ff_platform.inquiry_notifications SET state='needs_review',lease=NULL,lease_until=NULL WHERE inquiry_id=$1 AND lease=$2",[row.inquiry_id,lease]);
      continue;
    }
    try {
      // A stable envelope and key make ambiguous retries safe within the provider's 24h window.
      const response = await new Resend(settings.apiKey).emails.send({ from: row.from_email, to: [row.to_email], subject: "New FutureFunded inquiry", text: `A new request is saved in your private inbox.\n${row.origin}/platform/inquiries?request=${row.inquiry_id}\nSign in with your approved operator email to review and follow up.` }, { idempotencyKey: `platform-inquiry/${row.inquiry_id}`, signal: AbortSignal.timeout(8000) });
      if (response.error || !response.data?.id) throw new Error("Provider did not accept notification.");
      await db.query(`UPDATE ff_platform.inquiry_notifications SET state='accepted',provider_id=$3,accepted_at=now(),lease=NULL,lease_until=NULL WHERE inquiry_id=$1 AND lease=$2`, [row.inquiry_id,lease,response.data.id]);
      accepted++;
    } catch {
      await db.query(`UPDATE ff_platform.inquiry_notifications SET state=CASE WHEN attempts>=8 THEN 'needs_review' ELSE 'pending' END,next_attempt_at=now()+interval '5 minutes'*power(2,least(attempts,6)),lease=NULL,lease_until=NULL WHERE inquiry_id=$1 AND lease=$2`, [row.inquiry_id,lease]);
    }
  }
  return { enabled: true, accepted };
}
