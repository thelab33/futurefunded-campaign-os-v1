import "server-only";
import {productionOrganizerMail} from "@/server/organizer/production-mail-config";
export type QualificationSettings={key:string;platform:string;secret:string;webhookSecret:string;databaseUrl:string;origin:string;campaigns:Record<string,string>;recipient:string;mailKey:string;mailFrom:string};
/** This contract does not change the public donation runtime or organizer authentication. */
export function qualificationSettings(env:NodeJS.ProcessEnv=process.env):QualificationSettings|null{
 try{
  if(env.FF_QUALIFICATION_ENABLED!=="1"||env.NODE_ENV!=="production"||env.VERCEL!=="1"||env.VERCEL_ENV!=="production"||!env.FF_PRODUCTION_ORGANIZER_PROJECT_ID||env.VERCEL_PROJECT_ID!==env.FF_PRODUCTION_ORGANIZER_PROJECT_ID||env.VERCEL_PROJECT_ID==="prj_VaCcpRhkoyjlCEd6J3iSShK2kou7"||env.FF_ORGANIZER_ORIGIN!=="https://getfuturefunded.com"||env.BETTER_AUTH_URL!=="https://getfuturefunded.com"||env.FF_LIVE_CHECKOUT_ENABLED!=="0"||env.FF_ORGANIZER_ENABLED!=="1"||env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED!=="1")return null;
  if(["FF_HOSTED_COMBINED_TEST","FF_HOSTED_CONNECT_ENABLED","FF_TEST_CHECKOUT_ENABLED","FF_CONNECT_PAYMENTS_SANDBOX_ENABLED","FF_DEVELOPMENT_STUDIO"].some(k=>env[k]&&env[k]!=="0")||env.FF_PAYMENT_RUNTIME==="hosted-connect")return null;
  const key=env.FF_QUALIFICATION_STRIPE_KEY??"",platform=env.FF_QUALIFICATION_PLATFORM??"",secret=env.FF_QUALIFICATION_SECRET??"",webhookSecret=env.FF_QUALIFICATION_WEBHOOK_SECRET??"",databaseUrl=env.FF_QUALIFICATION_DATABASE_URL??"";
  if(!/^sk_test_[A-Za-z0-9]+$/.test(key)||!/^acct_[A-Za-z0-9]+$/.test(platform)||!/^[a-f0-9]{64}$/.test(secret)||secret===env.BETTER_AUTH_SECRET||!/^whsec_[A-Za-z0-9]+$/.test(webhookSecret))return null;
  const u=new URL(databaseUrl);
  if(u.protocol!=="postgresql:"||!/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.neon\.tech$/.test(u.hostname)||u.hostname===env.FF_PRODUCTION_ORGANIZER_DB_HOST||(u.port&&u.port!=="5432")||u.pathname!=="/futurefunded_staging"||u.username!=="ff_connect_payment_runtime"||!u.password||u.hash||u.search!=="?sslmode=verify-full")return null;
  const campaigns:unknown=JSON.parse(env.FF_QUALIFICATION_CAMPAIGN_MAP??"{}");
  if(!campaigns||typeof campaigns!=="object"||Array.isArray(campaigns))return null;
  const pairs=Object.entries(campaigns);
  if(pairs.length<1||pairs.length>2||pairs.some(([slug,fixture])=>!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)||typeof fixture!=="string"||!/^ff(?:[a-z0-9]{1,12})?-qa-[a-z0-9][a-z0-9-]{2,60}$/.test(fixture))||new Set(pairs.map(([,v])=>v)).size!==pairs.length)return null;
  const recipient=env.FF_QUALIFICATION_RECIPIENT??"";
  if(recipient!=="arodgps@gmail.com")return null;
  const dedicated=Boolean(env.FF_QUALIFICATION_MAIL_KEY||env.FF_QUALIFICATION_MAIL_FROM);
  const existingMail=dedicated?null:productionOrganizerMail(env);
  return {key,platform,secret,webhookSecret,databaseUrl,origin:"https://getfuturefunded.com",campaigns:campaigns as Record<string,string>,recipient,mailKey:dedicated?(env.FF_QUALIFICATION_MAIL_KEY??""):(existingMail?.apiKey??""),mailFrom:dedicated?(env.FF_QUALIFICATION_MAIL_FROM??""):(existingMail?.from??"")};
 }catch{return null;}
}
