import "server-only";
import { combinedLedgerRowAllowed, combinedLedgerSlugs } from "@/server/donations/runtime-policy";
import { receiptEligible, type ReceiptRecord } from "@/server/donations/receipt-policy";
import { randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { fixtureEnabled, fixtureOrigin, fixtureSlug, fixtureRouting, type PaymentCampaign } from "./test-fixture";
import { baseSettings, type BaseSettings, type PaymentSettings } from "./config";
import { GiftError, hash, uuid, type GiftInput } from "./protocol";
import { assertSession, checkoutURL, paymentProjection, sessionForm, stripeRequest, verifyAccount, type StripeSession } from "./stripe";
export type GiftRow={platform_account:string;reservation_id:string;id:string;tenant_id:string;campaign_slug:string;stripe_account:string;details_hash:string;amount_cents:number;origin:string;stripe_form:string;created_at:Date;expires_at:Date;stripe_session_id:string|null;checkout_url:string|null;payment_intent_id:string|null;charge_id:string|null;state:string;gross_cents:number;refunded_cents:number;disputed_cents:number;verified_at:Date|null};
const cache=globalThis as typeof globalThis & {ffConnectGiftPool?:{url:string;pool:Pool}};
export function giftPool(s:BaseSettings){
  if(cache.ffConnectGiftPool?.url!==s.databaseUrl){
    if(cache.ffConnectGiftPool)throw new Error('Test ledger database changed; restart required');
    const pool=new Pool({connectionString:s.databaseUrl,max:4,connectionTimeoutMillis:5000,statement_timeout:15000,idle_in_transaction_session_timeout:60000});
    pool.on('error',()=>console.error('Test donation database connection failed.'));
    cache.ffConnectGiftPool={url:s.databaseUrl,pool};
  }return cache.ffConnectGiftPool.pool;
}
export async function inTransaction<T>(pool:Pool,work:(db:PoolClient)=>Promise<T>):Promise<T>{
  const db=await pool.connect();try{await db.query('BEGIN');await db.query("SET LOCAL lock_timeout='5s'");const result=await work(db);await db.query('COMMIT');return result;}catch(error){await db.query('ROLLBACK').catch(()=>{});throw error;}finally{db.release();}
}
async function limit(db:PoolClient,key:string,max:number){
  const r=await db.query<{hits:number}>(`INSERT INTO ff_donations_connect_test.rate_limits(key,starts_at,hits) VALUES($1,date_trunc('hour',now()),1)
  ON CONFLICT(key) DO UPDATE SET starts_at=EXCLUDED.starts_at,hits=CASE WHEN ff_donations_connect_test.rate_limits.starts_at=EXCLUDED.starts_at THEN LEAST(ff_donations_connect_test.rate_limits.hits+1,10000) ELSE 1 END RETURNING hits`,[key]);return r.rows[0].hits<=max;
}
export async function testCheckoutContext(slug:string):Promise<{ready:boolean;funding:{raised:number;gifts:number}|null}>{
  try{
    const s=await mappedSettings(slug);if(!s)return {ready:false,funding:null};
    const r=await giftPool(s).query<{net_cents:string;gifts:string}>(`SELECT COALESCE((SELECT sum(gross_cents-refunded_cents-disputed_cents) FROM ff_donations_connect_test.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3 AND state IN ('paid','disputed') AND verified_at IS NOT NULL),0)::text AS net_cents,
    (SELECT count(*) FROM ff_donations_connect_test.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3 AND state IN ('paid','disputed') AND verified_at IS NOT NULL AND gross_cents-refunded_cents-disputed_cents>0)::text AS gifts
    FROM ff_donations_connect_test.schema_version WHERE version=1 AND NOT EXISTS(SELECT 1 FROM ff_donations_connect_test.campaigns WHERE campaign_slug=$2 AND (tenant_id<>$1 OR stripe_account<>$3))`,[s.tenants[slug],slug,s.account]);
    if(r.rowCount!==1)return {ready:false,funding:null};
    const cents=Number(r.rows[0].net_cents),gifts=Number(r.rows[0].gifts);
    if(!Number.isSafeInteger(cents)||!Number.isSafeInteger(gifts)||cents<0||gifts<0)throw new Error('Invalid funding projection');
    if((cents>0)!==(gifts>0))throw new Error('Invalid funding count');
    const funding={raised:cents/100,gifts};
    // An unavailable provider closes new checkout, not the historical verified test ledger.
    try { await verifyAccount(s); } catch { return {ready:false,funding}; }
    return {ready:true,funding};
  }catch{return {ready:false,funding:null};}
}
export async function reserveGift(s:PaymentSettings,campaign:PaymentCampaign,gift:GiftInput){
  const tenant=s.tenants[campaign.slug],candidate=randomUUID(),expires=Math.floor(Date.now()/1000)+3600;
  const {requestToken,...details}=gift;const digest=hash(JSON.stringify(details));
  const result=await inTransaction(giftPool(s),async db=>{
    await db.query('SELECT pg_advisory_xact_lock(72402,hashtext($1))',[s.organization]);
    const fresh=await mappedSettings(campaign.slug,db);
    if(!fresh||fresh.account!==s.account||fresh.platform!==s.platform||fresh.organization!==s.organization||fresh.reservation!==s.reservation)throw new GiftError(409,'account_mapping_changed','Organization payment routing changed. Reload before continuing.');
    await db.query('INSERT INTO ff_donations_connect_test.campaigns(tenant_id,campaign_slug,stripe_account) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[tenant,campaign.slug,s.account]);
    const registered=await db.query('SELECT 1 FROM ff_donations_connect_test.campaigns WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3',[tenant,campaign.slug,s.account]);
    if(!registered.rowCount)throw new GiftError(503,'checkout_not_configured','Test checkout is not configured.');
    // Shared quota first: consistent lock order across all campaign/session requests.
    if(!await limit(db,'checkout:global',120)||!await limit(db,'checkout:'+tenant,60))return null;
    await db.query(`INSERT INTO ff_donations_connect_test.attempts(id,tenant_id,campaign_slug,stripe_account,request_token,details_hash,amount_cents,donor_name,donor_email,anonymous,origin,stripe_form,expires_at,platform_account,reservation_id)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,to_timestamp($13),$14,$15) ON CONFLICT(tenant_id,campaign_slug,request_token) DO NOTHING`,
      [candidate,tenant,campaign.slug,s.account,requestToken,digest,gift.amountCents,gift.donorName,gift.donorEmail,gift.anonymous,s.origin,sessionForm(s,campaign,gift,candidate,expires),expires,s.platform,s.reservation]);
    const row=(await db.query<GiftRow>('SELECT * FROM ff_donations_connect_test.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND request_token=$3 FOR UPDATE',[tenant,campaign.slug,requestToken])).rows[0];
    if(!row||row.stripe_account!==s.account||row.platform_account!==s.platform||row.reservation_id!==s.reservation||row.origin!==s.origin||row.details_hash!==digest)throw new GiftError(409,'request_conflict','The previous request has different details. Restore them before retrying.');
    return row;
  });
  if(!result)throw new GiftError(429,'checkout_rate_limited','Test checkout is busy. Please try again later.');
  return result;
}
export async function bindSession(s:PaymentSettings,row:GiftRow,session:StripeSession){
  assertSession(session,row);
  if(session.status!=='open'||!checkoutURL(session.url)||!Number.isSafeInteger(session.expires_at))throw new Error('Invalid open checkout');
  return inTransaction(giftPool(s),async db=>{
    const current=(await db.query<GiftRow>('SELECT * FROM ff_donations_connect_test.attempts WHERE id=$1 FOR UPDATE',[row.id])).rows[0];
    if(!current||current.tenant_id!==row.tenant_id||current.stripe_account!==s.account||current.platform_account!==s.platform||current.reservation_id!==s.reservation||(current.stripe_session_id&&current.stripe_session_id!==session.id))throw new Error('Checkout binding mismatch');
    await db.query('UPDATE ff_donations_connect_test.attempts SET stripe_session_id=$2,checkout_url=$3,expires_at=to_timestamp($4) WHERE id=$1',[row.id,session.id,session.url,session.expires_at]);
  });
}
export async function giftStatus(s:PaymentSettings,slug:string,id:string){
  const row=(await giftPool(s).query<GiftRow>('SELECT * FROM ff_donations_connect_test.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3 AND id=$4',[s.tenants[slug],slug,s.account,id])).rows[0];
  if(!row)return null;
  const expired=row.state==='pending'&&row.expires_at.getTime()<=Date.now();
  return {id:row.id,campaign:row.campaign_slug,state:row.state,amountCents:row.amount_cents,refundedCents:row.refunded_cents,disputedCents:row.disputed_cents,verified:Boolean(row.verified_at),
    resumeURL:row.state==='pending'&&!expired&&checkoutURL(row.checkout_url)?row.checkout_url:null};
}
/** Private receipt lookup. Only the owner-authorized handler calls this; throttle provider reads durably. */
export async function receiptRecord(s:PaymentSettings,slug:string,id:string){
  return inTransaction(giftPool(s),async db=>{
    const row=(await db.query<ReceiptRecord>(`SELECT id,state,verified_at,amount_cents,gross_cents,payment_intent_id,charge_id FROM ff_donations_connect_test.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3 AND id=$4 AND origin=$5 AND platform_account=$6 AND reservation_id=$7`,[s.tenants[slug],slug,s.account,id,s.origin,s.platform,s.reservation])).rows[0]??null;
    if(!receiptEligible(row))return null;
    if(!await limit(db,'receipt:'+id,12))throw new GiftError(429,'receipt_rate_limited','Too many receipt requests. Try again later.');
    return row;
  });
}
export const supportedEvents=new Set(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired','payment_intent.succeeded','charge.refunded','refund.created','refund.updated','refund.failed','charge.dispute.created','charge.dispute.updated','charge.dispute.closed']);
type ConnectedEvent = {id:string;account:string;type:string;data:{object:{id:string;metadata?:Record<string,string>;payment_intent?:string;object?:string;charge?:string}}};
export async function processGiftEvent(s:PaymentSettings & {eventAttemptId?:string},event:ConnectedEvent){
  if(event.account!==s.account)throw new GiftError(400,'account_mismatch','Payment event account mismatch.');
  if(!supportedEvents.has(event.type))return 'ignored';
  const object=event.data.object;
  const candidate=s.eventAttemptId??(await eventAttempt(s,event))?.id;
  if(!uuid(candidate))return 'ignored';
  return inTransaction(giftPool(s),async db=>{
    // A row lock serializes snapshot retrieval as well as writes. Older event delivery cannot overwrite a newer projection.
    const row=(await db.query<GiftRow>('SELECT * FROM ff_donations_connect_test.attempts WHERE id=$1 AND stripe_account=$2 FOR UPDATE',[candidate,s.account])).rows[0];
    if(!row||!combinedLedgerRowAllowed(s.origin,row.campaign_slug,row.origin)||row.platform_account!==s.platform||row.reservation_id!==s.reservation||s.tenants[row.campaign_slug]!==row.tenant_id)return 'ignored';
    const prior=await db.query<{event_type:string;object_id:string}>('SELECT event_type,object_id FROM ff_donations_connect_test.events WHERE stripe_account=$1 AND event_id=$2',[s.account,event.id]);
    if(prior.rowCount){if(prior.rows[0].event_type!==event.type||prior.rows[0].object_id!==object.id)throw new Error('Event identity mismatch');return 'duplicate';}
    const isSession=event.type.startsWith('checkout.session.');
    const sessionId=row.stripe_session_id??(isSession&&/^cs_test_[A-Za-z0-9]+$/.test(object.id)?object.id:null);
    if(!sessionId)throw new Error('Checkout binding pending; retry event');
    if(isSession&&object.id!==sessionId)throw new Error('Event session mismatch');
    const session=await stripeRequest<StripeSession>(s,'/v1/checkout/sessions/'+encodeURIComponent(sessionId)+'?expand%5B%5D=payment_intent.latest_charge');
    assertSession(session,row,sessionId);
    const projection=await paymentProjection(s,session,row);
    // The authenticated event must refer to this session's actual payment, not
    // merely carry the attempt metadata of a different transaction.
    const pi=eventPaymentIntent(event), charge=eventCharge(event);
    const sessionIntent=typeof session.payment_intent==='string'?session.payment_intent:session.payment_intent?.id;
    if(pi&&pi!==sessionIntent)throw new Error('Event payment intent mismatch');
    if(charge&&charge!==projection.charge)throw new Error('Event charge mismatch');
    if(row.gross_cents>0&&projection.gross===0)throw new Error('Refusing paid-state regression');
    if(event.type==='checkout.session.async_payment_failed'&&projection.gross===0&&session.status==='complete'&&session.payment_status==='unpaid')projection.state='failed';
    await db.query(`UPDATE ff_donations_connect_test.attempts SET stripe_session_id=$2,payment_intent_id=$3,charge_id=$4,state=$5,gross_cents=$6,refunded_cents=$7,disputed_cents=$8,verified_at=now() WHERE id=$1`,
      [row.id,sessionId,projection.intent,projection.charge,projection.state,projection.gross,projection.refunded,projection.disputed]);
    await db.query('INSERT INTO ff_donations_connect_test.events(stripe_account,event_id,event_type,object_id,attempt_id) VALUES($1,$2,$3,$4,$5)',[s.account,event.id,event.type,object.id,row.id]);
    return 'processed';
  });
}

const mappingSQL=`SELECT o.id AS organization_id,c.campaign_slug,x.platform_account,x.connected_account,x.reservation_id FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_connect_sandbox.connections x ON x.organization_id=o.id WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active' AND x.connected_account IS NOT NULL`;
export async function mappedSettings(slug:string,tx?:Pick<PoolClient,'query'>):Promise<PaymentSettings|null>{
 const base=baseSettings();if(!base||!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug))return null;
 if(base.origin===fixtureOrigin&&(!fixtureEnabled()||slug!==fixtureSlug))return null;
 const slugs=combinedLedgerSlugs();
 if(slugs!==null&&!slugs.includes(slug))return null;
 const paired=process.env.FF_HOSTED_TENANT_ACTIVATION==="1"&&slugs!==null;
 const result=await (tx??giftPool(base)).query<{organization_id:string;campaign_slug:string;platform_account:string;connected_account:string;reservation_id:string}>(paired?mappingSQL.replace("c.campaign_slug=$1","c.campaign_slug=ANY($1::text[])"):mappingSQL,paired?[slugs]:[slug]);
 if(paired){
  if(result.rowCount!==2||new Set(result.rows.map(r=>r.organization_id)).size!==2||new Set(result.rows.map(r=>r.connected_account)).size!==2||new Set(result.rows.map(r=>r.reservation_id)).size!==2||result.rows.some(r=>r.platform_account!==base.platform||!/^acct_[A-Za-z0-9]+$/.test(r.connected_account)||r.connected_account===base.platform))return null;
 }else if(result.rowCount!==1)return null;
 const row=result.rows.find(r=>r.campaign_slug===slug);if(!row)return null;
 if(row.platform_account!==base.platform||!/^acct_[A-Za-z0-9]+$/.test(row.connected_account)||row.connected_account===base.platform)return null;
 if(base.origin===fixtureOrigin&&!fixtureRouting(slug,row.organization_id,row.connected_account,row.platform_account))return null;
 return {...base,account:row.connected_account,organization:row.organization_id,reservation:row.reservation_id,tenants:{[slug]:row.organization_id}};
}
export function attemptSettings(base:BaseSettings,row:GiftRow):PaymentSettings{
 if(row.platform_account!==base.platform||!/^acct_[A-Za-z0-9]+$/.test(row.stripe_account)||row.stripe_account===base.platform)throw new GiftError(409,'account_mismatch','Stored payment routing mismatch.');
 if(base.origin===fixtureOrigin&&!fixtureRouting(row.campaign_slug,row.tenant_id,row.stripe_account,row.platform_account))throw new GiftError(409,"account_mismatch","Stored test fixture routing mismatch.");
 return {...base,account:row.stripe_account,organization:row.tenant_id,reservation:row.reservation_id,tenants:{[row.campaign_slug]:row.tenant_id}};
}
export async function ownedAttemptSettings(base:BaseSettings,slug:string,id:string){
 const row=(await giftPool(base).query<GiftRow>('SELECT * FROM ff_donations_connect_test.attempts WHERE id=$1 AND campaign_slug=$2 AND origin=$3',[id,slug,base.origin])).rows[0];
 if(row&&(row.origin!==base.origin||!combinedLedgerRowAllowed(base.origin,row.campaign_slug,row.origin)))return null;
 if(row&&base.origin===fixtureOrigin&&!fixtureRouting(row.campaign_slug,row.tenant_id,row.stripe_account,row.platform_account))return null;
 return row?attemptSettings(base,row):null;
}
function eventPaymentIntent(event:ConnectedEvent){
 const obj=event.data.object;
 const pi=obj.object==='payment_intent'?obj.id:obj.payment_intent;
 return typeof pi==='string'&&/^pi_[A-Za-z0-9]+$/.test(pi)?pi:null;
}
function eventCharge(event:ConnectedEvent){
 const obj=event.data.object;
 const charge=obj.object==='charge'?obj.id:obj.charge;
 return typeof charge==='string'&&/^ch_[A-Za-z0-9]+$/.test(charge)?charge:null;
}
async function eventAttempt(base:BaseSettings,event:ConnectedEvent):Promise<GiftRow|null>{
 const obj=event.data.object, candidate=obj.metadata?.ff_attempt;
 if(event.account===base.platform||!/^acct_[A-Za-z0-9]+$/.test(event.account))return null;
 const slugs=combinedLedgerSlugs();
 if(slugs!==null&&slugs.length===0)return null;
 const pool=giftPool(base);
 // Restrict every lookup, including the fallback that can cause provider reads.
 const scope=(sql:string,params:unknown[])=>{
  if(slugs===null)return {sql,params};
  const n=params.length;
  return {sql:sql+` AND origin=$${n+1} AND campaign_slug=ANY($${n+2}::text[])`,params:[...params,base.origin,slugs]};
 };
 const lookup=async(sql:string,params:unknown[],tail="")=>{
  const scoped=scope(sql,params);
  return (await pool.query<GiftRow>(scoped.sql+tail,scoped.params)).rows[0];
 };
 const byId=async(id:string)=>lookup('SELECT * FROM ff_donations_connect_test.attempts WHERE stripe_account=$1 AND platform_account=$2 AND id=$3',[event.account,base.platform,id]);
 let row:GiftRow|undefined;
 if(uuid(candidate))row=await byId(candidate);
 else if(event.type.startsWith('checkout.session.'))row=await lookup('SELECT * FROM ff_donations_connect_test.attempts WHERE stripe_account=$1 AND platform_account=$2 AND stripe_session_id=$3',[event.account,base.platform,obj.id]);
 else {
  let pi=eventPaymentIntent(event);
  const charge=eventCharge(event);
  if(pi)row=await lookup('SELECT * FROM ff_donations_connect_test.attempts WHERE stripe_account=$1 AND platform_account=$2 AND payment_intent_id=$3',[event.account,base.platform,pi]);
  if(!row&&charge)row=await lookup('SELECT * FROM ff_donations_connect_test.attempts WHERE stripe_account=$1 AND platform_account=$2 AND charge_id=$3',[event.account,base.platform,charge]);
  // First delivery can be a refund/dispute before the intent is bound locally.
  // Only query Stripe for an account already represented by our own attempts.
  if(!row&&(pi||charge)){
   const known=await lookup('SELECT * FROM ff_donations_connect_test.attempts WHERE stripe_account=$1 AND platform_account=$2',[event.account,base.platform],' ORDER BY created_at DESC LIMIT 1');
   if(!known||!combinedLedgerRowAllowed(base.origin,known.campaign_slug,known.origin))return null;
   const settings=attemptSettings(base,known);
   if(!pi&&charge){
    const providerCharge=await stripeRequest<{id:string;object:string;livemode:boolean;payment_intent:string}>(settings,'/v1/charges/'+encodeURIComponent(charge));
    if(providerCharge.id!==charge||providerCharge.object!=='charge'||providerCharge.livemode!==false||!/^pi_[A-Za-z0-9]+$/.test(providerCharge.payment_intent))throw new Error('Event charge lookup mismatch');
    pi=providerCharge.payment_intent;
   }
   if(!pi)return null;
   const intent=await stripeRequest<{id:string;object:string;livemode:boolean;metadata?:Record<string,string>}>(settings,'/v1/payment_intents/'+encodeURIComponent(pi));
   if(intent.id!==pi||intent.object!=='payment_intent'||intent.livemode!==false)throw new Error('Event intent lookup mismatch');
   const metadata=intent.metadata;
   if(!uuid(metadata?.ff_attempt)||metadata?.ff_account!==event.account||metadata?.ff_platform!==base.platform||metadata?.ff_mode!=='connect_test')return null;
   row=await byId(metadata.ff_attempt);
   if(row&&(metadata.ff_tenant!==row.tenant_id||metadata.ff_organization!==row.tenant_id||metadata.ff_campaign!==row.campaign_slug))throw new Error('Event metadata mismatch');
  }
 }
 if(row&&!combinedLedgerRowAllowed(base.origin,row.campaign_slug,row.origin))return null;
 if(row&&base.origin===fixtureOrigin&&!fixtureRouting(row.campaign_slug,row.tenant_id,row.stripe_account,row.platform_account))return null;
 return row??null;
}
export async function eventSettings(base:BaseSettings,event:ConnectedEvent){
 const row=await eventAttempt(base,event);
 return row?{...attemptSettings(base,row),eventAttemptId:row.id}:null;
}
