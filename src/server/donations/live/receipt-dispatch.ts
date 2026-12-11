import "server-only";
import type { Pool, PoolClient } from "pg";

const table = "ff_donations_production_test.receipt_dispatch";
function allowed(email: string) {
  return (process.env.FF_TEST_RECEIPT_RECIPIENTS ?? "").split(",")
    .some(v => v.trim().toLowerCase() === email.toLowerCase());
}
export async function enqueueTestReceipt(db: PoolClient, id: string) {
  const from = process.env.FF_PLATFORM_MAIL_FROM;

  await db.query(`INSERT INTO ${table}(attempt_id, payload, state)
    SELECT id, jsonb_build_object('from',$2::text,'to',jsonb_build_array(donor_email),
      'subject','FutureFunded test contribution receipt',
      'text', 'TEST ONLY - no real money collected.' || chr(10) ||
        'Campaign: ' || campaign_slug || chr(10) || 'Amount: USD ' ||
        to_char(gross_cents::numeric / 100,'FM999999990.00') || chr(10) ||
        'Reference: ' || id::text || chr(10) || 'Not a tax receipt.'), CASE WHEN $2::text IS NULL THEN 'review' ELSE 'pending' END
    FROM ff_donations_production_test.attempts
    WHERE id=$1 AND state='paid' AND gross_cents>0 AND refunded_cents=0
      AND disputed_cents=0 AND verified_at IS NOT NULL AND donor_email<>'' AND lower(donor_email)=ANY($3::text[])
    ON CONFLICT(attempt_id) DO NOTHING`, [id,from ?? null,(process.env.FF_TEST_RECEIPT_RECIPIENTS ?? "").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean)]);
}
export async function dispatchTestReceipt(pool: Pool, id: string) {
  const key = process.env.FF_PLATFORM_MAIL_KEY;
  const existing = (await pool.query(`SELECT state FROM ${table} WHERE attempt_id=$1`,[id])).rows[0];
  if (!existing || existing.state==='accepted' || existing.state==='review') return;
  if (!key) throw new Error("Receipt transport unavailable");
  await pool.query(`UPDATE ${table} SET state='review' WHERE attempt_id=$1 AND state IN ('pending','sending') AND first_attempt_at < now()-interval '23 hours' AND (lease_until IS NULL OR lease_until<now())`,[id]);
  const row = (await pool.query(`UPDATE ${table} SET state='sending', first_attempt_at=coalesce(first_attempt_at,now()), lease_until=now()+interval '60 seconds', tries=tries+1
    WHERE attempt_id=$1 AND state IN ('pending','sending') AND (lease_until IS NULL OR lease_until<now())
      AND (first_attempt_at IS NULL OR first_attempt_at>=now()-interval '23 hours') RETURNING payload,tries`,[id])).rows[0];
  if (!row) {
    const state = (await pool.query(`SELECT state FROM ${table} WHERE attempt_id=$1`,[id])).rows[0]?.state;
    if (state==='accepted'||state==='review') return;
    throw new Error("Receipt dispatch busy; retry event");
  }
  if (!allowed(row.payload.to[0])) {
    await pool.query(`UPDATE ${table} SET state='review',lease_until=NULL WHERE attempt_id=$1 AND tries=$2`,[id,row.tries]);
    return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method:"POST", redirect:"error", signal:AbortSignal.timeout(10000),
      headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json","Idempotency-Key":`ff-test-receipt/v1/${id}`},
      body:JSON.stringify(row.payload)
    });
    if (!response.ok) throw new Error("Receipt provider rejected request");
    const result = await response.json();
    if (typeof result.id!=="string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(result.id)) throw new Error("Receipt provider outcome uncertain");
    await pool.query(`UPDATE ${table} SET state='accepted',provider_id=$2,lease_until=NULL,accepted_at=now() WHERE attempt_id=$1 AND tries=$3`,[id,result.id,row.tries]);
  } catch {
    // Keep the immutable payload and lease; Stripe retries the verified event.
    throw new Error("Receipt dispatch incomplete; retry event");
  }
}
