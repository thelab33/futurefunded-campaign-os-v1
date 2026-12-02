import "server-only";
import { randomUUID } from "node:crypto";
import type { SponsorRecognition } from "@/domain/campaigns/types";
import { recognitionFields, sponsorLogoLimit, sponsorLogoUrl, type RecognitionSettings, type RecognitionMutation } from "@/domain/organizer/sponsor-recognition";
import { localTrustEnabled } from "./campaign-trust";
import { productionRecognitionEnabled } from "./production-sponsorship-policy";
import { hostedPublicOperationsEnabled } from "./hosted-public-policy";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { VALID_CAMPAIGN_SLUG, lockActiveCampaignAuthority, readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import type { SqlExecutor } from "@/server/database/sql-client";
/** Production recognition requires separate explicit approval. */
export function recognitionOperationsEnabled(slug:string, env:NodeJS.ProcessEnv=process.env):boolean {
  return VALID_CAMPAIGN_SLUG.test(slug) && (env.VERCEL_ENV === "production" ? productionRecognitionEnabled(slug,env) : localTrustEnabled(env) || hostedPublicOperationsEnabled(slug,env));
}
async function publicRecognitionAllowed(tx:SqlExecutor, slug:string):Promise<boolean> {
  if (!hostedPublicOperationsEnabled(slug) && !productionRecognitionEnabled(slug)) return localTrustEnabled();
  if (!await lockActiveCampaignAuthority(tx,slug)) return false;
  const {rows:[row]}=await tx.query<{visibility:string}>(
    "SELECT visibility FROM ff_organizer_dispatch.ff_public_campaign_resolution WHERE campaign_slug=$1",[slug]);
  return row?.visibility === "published";
}
const table = "ff_organizer_dispatch.ff_campaign_sponsor_recognition";
const audit = "ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit";
const columns = "revision,draft_name,draft_url,approved_name,approved_url,draft_logo_key::text,approved_logo_key::text";
type Row = { revision:number; draft_name:string; draft_url:string|null; approved_name:string|null; approved_url:string|null; draft_logo_key:string|null; approved_logo_key:string|null };
function settings(eligible:boolean,row?:Row):RecognitionSettings {
  return {eligible,revision:row?.revision??0,draftLogo:row?.draft_logo_key??null,approvedLogo:row?.approved_logo_key??null,
    draft:row?{name:row.draft_name,url:row.draft_url}:null,
    approved:row?.approved_name?{name:row.approved_name,url:row.approved_url}:null};
}
async function load(tx:SqlExecutor,slug:string,id:string,actor:OrganizerIdentity) {
  if (await readCampaignAuthority(tx,slug,actor)!=="owner") throw new OrganizerAccessError("forbidden");
  const {rows:[partnership]}=await tx.query<{status:string}>("SELECT status FROM ff_organizer_dispatch.ff_campaign_partnerships WHERE campaign_slug=$1 AND id=$2",[slug,id]);
  if (!partnership) throw new OrganizerAccessError("forbidden");
  const {rows:[row]}=await tx.query<Row>(`SELECT ${columns} FROM ${table} WHERE campaign_slug=$1 AND partnership_id=$2`,[slug,id]);
  return {eligible:partnership.status==="confirmed",row};
}
export async function readRecognition(slug:string,id:string,actor:OrganizerIdentity):Promise<RecognitionSettings> {
  if (!recognitionOperationsEnabled(slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    const {eligible,row}=await load(tx,slug,id,actor);
    return settings(eligible,row);
  });
}
export async function changeRecognition(slug:string,id:string,actor:OrganizerIdentity,input:RecognitionMutation):Promise<RecognitionSettings> {
  if (!recognitionOperationsEnabled(slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    const {eligible,row}=await load(tx,slug,id,actor);
    const previous=settings(eligible,row);
    if (previous.revision!==input.revision) throw new OrganizerAccessError("conflict");
    if (input.action==="approve"&&input.permission!==true) throw new OrganizerAccessError("forbidden");
    if (input.action!=="withdraw"&&!eligible) throw new OrganizerAccessError("conflict");
    let saved:Row|undefined;
    if (input.action==="save") {
      const {rows}=await tx.query<Row>(`INSERT INTO ${table} AS old (campaign_slug,partnership_id,public_key,draft_name,draft_url)
        VALUES($1,$2,$3,$4,$5) ON CONFLICT(campaign_slug,partnership_id) DO UPDATE SET
        draft_name=EXCLUDED.draft_name,draft_url=EXCLUDED.draft_url,revision=old.revision+1
        WHERE old.revision=$6 RETURNING ${columns}`,[slug,id,randomUUID(),input.draft.name,input.draft.url,input.revision]);
      saved=rows[0];
    } else {
      if (!row || (input.action==="approve"&&!recognitionFields(previous.draft)) ||
          (input.action==="withdraw"&&!previous.approved)) throw new OrganizerAccessError("conflict");
      const {rows}=await tx.query<Row>(`UPDATE ${table} SET revision=revision+1,
        approved_name=CASE WHEN $3 THEN draft_name ELSE NULL END,
        approved_url=CASE WHEN $3 THEN draft_url ELSE NULL END,
        approved_logo_key=CASE WHEN $3 THEN draft_logo_key ELSE NULL END,
        approved_logo=CASE WHEN $3 THEN draft_logo ELSE NULL END${productionRecognitionEnabled(slug) ? ", approved_for_production=$3" : ""}
        WHERE campaign_slug=$1 AND partnership_id=$2 AND revision=$4 RETURNING ${columns}`,
        [slug,id,input.action==="approve",input.revision]);
      saved=rows[0];
    }
    if (!saved) throw new OrganizerAccessError("conflict");
    await tx.query(`INSERT INTO ${audit}(campaign_slug,partnership_id,revision,actor_subject,action) VALUES($1,$2,$3,$4,$5)`,[slug,id,saved.revision,actor.subject,productionRecognitionEnabled(slug) && input.action!=="save" ? input.action+"_production" : input.action]);
    return settings(eligible,saved);
  });
}
/** Explicit approved-only public projection; no private IDs, notes, contacts or audit data. */
export async function readApprovedRecognition(slug:string):Promise<SponsorRecognition[]> {
  if (!recognitionOperationsEnabled(slug)) return [];
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    if (!await publicRecognitionAllowed(tx,slug)) return [];
    const {rows}=await tx.query<{slug:string;name:string;url:string|null;logo_key:string|null}>(`SELECT r.public_key::text AS slug,r.approved_name AS name,r.approved_url AS url,r.approved_logo_key::text AS logo_key
      FROM ${table} r
      JOIN ff_organizer_dispatch.ff_campaign_partnerships p ON p.campaign_slug=r.campaign_slug AND p.id=r.partnership_id
      JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=r.campaign_slug
      JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
      WHERE r.campaign_slug=$1 AND r.approved_name IS NOT NULL AND p.status='confirmed' AND c.status='active' AND o.status='active'${productionRecognitionEnabled(slug) ? ' AND r.approved_for_production=true' : ''}
      ORDER BY r.approved_name,r.public_key LIMIT 100`,[slug]);
    return rows.flatMap(({slug:publicKey,name,url,logo_key})=>{
      const valid=recognitionFields({name,url});
      return valid?[{slug:publicKey,name:valid.name,...(valid.url?{url:valid.url}:{}),...(logo_key?{logo:sponsorLogoUrl(slug,publicKey,logo_key)}:{})}]:[];
    });
  });
}

/** Same campaign authority lock and recognition revision as name/website approval. */
export async function changeRecognitionLogo(slug:string,id:string,actor:OrganizerIdentity,revision:number,bytes:Uint8Array|null):Promise<RecognitionSettings> {
  if (!recognitionOperationsEnabled(slug)) throw new OrganizerAccessError("forbidden");
  if (bytes && (!bytes.byteLength || bytes.byteLength>sponsorLogoLimit)) throw new OrganizerAccessError("conflict");
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    const {eligible,row}=await load(tx,slug,id,actor);
    if (!eligible || !row || row.revision!==revision || (!bytes&&!row.draft_logo_key)) throw new OrganizerAccessError("conflict");
    const {rows:[saved]}=await tx.query<Row>(`UPDATE ${table} SET revision=revision+1,draft_logo_key=$3,draft_logo=$4
      WHERE campaign_slug=$1 AND partnership_id=$2 AND revision=$5 RETURNING ${columns}`,
      [slug,id,bytes?randomUUID():null,bytes?Buffer.from(bytes):null,revision]);
    if (!saved) throw new OrganizerAccessError("conflict");
    await tx.query(`INSERT INTO ${audit}(campaign_slug,partnership_id,revision,actor_subject,action) VALUES($1,$2,$3,$4,$5)`,
      [slug,id,saved.revision,actor.subject,bytes?"logo_upload":"logo_remove"]);
    return settings(eligible,saved);
  });
}
export async function readPrivateRecognitionLogo(slug:string,id:string,actor:OrganizerIdentity,key:string):Promise<Uint8Array|null> {
  if (!recognitionOperationsEnabled(slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    await load(tx,slug,id,actor);
    const {rows:[row]}=await tx.query<{bytes:Buffer|null}>(`SELECT CASE WHEN draft_logo_key=$3 THEN draft_logo WHEN approved_logo_key=$3 THEN approved_logo ELSE NULL END AS bytes FROM ${table} WHERE campaign_slug=$1 AND partnership_id=$2`,[slug,id,key]);
    return row?.bytes??null;
  });
}
export async function readPublicRecognitionLogo(slug:string,key:string,asset:string):Promise<Uint8Array|null> {
  if (!recognitionOperationsEnabled(slug)) return null;
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    if (!await publicRecognitionAllowed(tx,slug)) return null;
    const {rows:[row]}=await tx.query<{bytes:Buffer}>(`SELECT r.approved_logo AS bytes FROM ${table} r
      JOIN ff_organizer_dispatch.ff_campaign_partnerships p ON p.campaign_slug=r.campaign_slug AND p.id=r.partnership_id
      JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=r.campaign_slug
      JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
      WHERE r.campaign_slug=$1 AND r.public_key=$2 AND r.approved_logo_key=$3 AND r.approved_name IS NOT NULL
      AND p.status='confirmed' AND c.status='active' AND o.status='active'${productionRecognitionEnabled(slug) ? ' AND r.approved_for_production=true' : ''}`,[slug,key,asset]);
    return row?.bytes??null;
  });
}
