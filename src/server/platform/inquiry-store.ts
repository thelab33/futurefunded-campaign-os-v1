import "server-only";
import {createHash,randomUUID} from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {Pool} from "pg";
import {InquiryError,noticeVersion,contactNotice,type InquiryInput} from "./inquiry-protocol";
import {inquirySettings,type InquirySettings} from "./inquiry-config";
const cache=globalThis as typeof globalThis&{ffPlatformPool?:{url:string;pool:Pool}};
function pool(settings:Extract<InquirySettings,{mode:"live"}>){
 if(cache.ffPlatformPool?.url!==settings.databaseUrl){if(cache.ffPlatformPool)throw new Error("Restart after changing inquiry database configuration.");const p=new Pool({connectionString:settings.databaseUrl,max:3,connectionTimeoutMillis:4000,statement_timeout:6000});p.on("error",()=>console.error("Platform inquiry storage unavailable."));cache.ffPlatformPool={url:settings.databaseUrl,pool:p};}return cache.ffPlatformPool!.pool;
}
export async function inquiryAvailability(){const s=inquirySettings();if(!s)return {available:false,mode:"unavailable" as const};if(s.mode==="local-preview")return {available:true,mode:s.mode};try{const r=await pool(s).query("SELECT version FROM ff_platform.schema_version WHERE version=1");return {available:r.rowCount===1,mode:s.mode};}catch{return {available:false,mode:s.mode};}}
function shape(input:InquiryInput){const {website:ignored,...data}=input;void ignored;return {...data,noticeVersion,contactNotice};}
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
export async function saveInquiry(settings:InquirySettings,input:InquiryInput){
 const data=shape(input),fingerprint=hash(JSON.stringify(data));
 if(settings.mode==="local-preview"){
  await fs.mkdir(settings.directory,{recursive:true,mode:0o700});const lock=path.join(settings.directory,".write-lock");let handle;
  for(let i=0;i<20;i++){try{handle=await fs.open(lock,"wx",0o600);break;}catch(error){if((error as NodeJS.ErrnoException).code!=="EEXIST")throw error;await new Promise(resolve=>setTimeout(resolve,50));}}
  if(!handle)throw new InquiryError(503,"Requests are busy. Please try again.");
  try{
   const file=path.join(settings.directory,`${input.requestId}.json`);
   try{const existing=JSON.parse(await fs.readFile(file,"utf8"));if(existing.fingerprint!==fingerprint)throw new InquiryError(409,"Start a new request before changing a submitted form.");return;}catch(error){if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;}
   const now=Date.now(),hour=Math.floor(now/3600000),emailKey=hash(input.email),rateFile=path.join(settings.directory,".rate-limits.json");let rates:{hour:number;total:number;emails:Record<string,number>}={hour,total:0,emails:{}};
   try{const old=JSON.parse(await fs.readFile(rateFile,"utf8"));if(old.hour===hour)rates=old;}catch(error){if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;}
   if(rates.total>=60||(rates.emails[emailKey]??0)>=3)throw new InquiryError(429,"You have sent several requests. Please try again later.");
   rates.total++;rates.emails[emailKey]=(rates.emails[emailKey]??0)+1;
   const temp=path.join(settings.directory,`.rate-${randomUUID()}`);await fs.writeFile(temp,JSON.stringify(rates),{mode:0o600,flag:"wx"});await fs.rename(temp,rateFile);
   await fs.writeFile(file,JSON.stringify({...data,fingerprint,createdAt:new Date(now).toISOString(),expiresAt:new Date(now+90*86400000).toISOString(),mode:settings.mode},null,2),{mode:0o600,flag:"wx"});
   // Retention applies to request files only; rate/lock files are excluded.
   for(const name of await fs.readdir(settings.directory)){if(!/^[0-9a-f-]{36}\.json$/.test(name))continue;const item=path.join(settings.directory,name);if((await fs.stat(item)).mtimeMs<now-90*86400000)await fs.unlink(item);}
  }finally{await handle.close();await fs.unlink(lock);}
  return;
 }
 const db=await pool(settings).connect();
 try{
  await db.query("BEGIN");await db.query("SET LOCAL lock_timeout='4s'");await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[input.requestId]);
  const prior=await db.query<{fingerprint:string}>("SELECT fingerprint FROM ff_platform.inquiries WHERE id=$1",[input.requestId]);
  if(prior.rowCount){if(prior.rows[0].fingerprint!==fingerprint)throw new InquiryError(409,"Start a new request before changing a submitted form.");await db.query("COMMIT");return;}
  let limited=false;
  for(const [key,max] of [["global",60],[`email:${hash(input.email)}`,3]] as const){const r=await db.query<{hits:number}>(`INSERT INTO ff_platform.rate_limits(key,starts_at,hits) VALUES($1,date_trunc('hour',now()),1) ON CONFLICT(key) DO UPDATE SET starts_at=EXCLUDED.starts_at,hits=CASE WHEN ff_platform.rate_limits.starts_at=EXCLUDED.starts_at THEN ff_platform.rate_limits.hits+1 ELSE 1 END RETURNING hits`,[key]);if(r.rows[0].hits>max)limited=true;}
  if(limited){await db.query("COMMIT");throw new InquiryError(429,"You have sent several requests. Please try again later.");}
  await db.query(`INSERT INTO ff_platform.inquiries(id,name,email,organization,organization_type,purpose,message,fingerprint,notice_version,contact_notice) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[input.requestId,input.name,input.email,input.organization,input.organizationType,input.purpose,input.message,fingerprint,noticeVersion,contactNotice]);
  await db.query("DELETE FROM ff_platform.inquiries WHERE created_at<now()-interval '90 days'");await db.query("DELETE FROM ff_platform.rate_limits WHERE starts_at<now()-interval '2 days'");await db.query("COMMIT");
 }catch(error){await db.query("ROLLBACK").catch(()=>{});throw error;}finally{db.release();}
}
