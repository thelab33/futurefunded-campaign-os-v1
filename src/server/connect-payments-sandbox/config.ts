import "server-only";
import { qualificationSettings } from "@/server/qualification/config";
import { hostedConnectSettings } from "@/server/donations/runtime-policy";
export const stripeVersion="2025-09-30.clover";
export type BaseSettings={key:string;webhookSecret:string;platform:string;origin:string;databaseUrl:string;secret:string};
export type PaymentSettings=BaseSettings&{account:string;organization:string;reservation:string;tenants:Record<string,string>};
function hostedRequested(){return process.env.FF_HOSTED_COMBINED_TEST==="1" || process.env.FF_PAYMENT_RUNTIME==="hosted-connect" || process.env.FF_HOSTED_CONNECT_ENABLED==="1";}
function localEnabled(){return process.env.NODE_ENV!=="production"&&!process.env.VERCEL&&!process.env.VERCEL_ENV&&process.env.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED==="1";}
export function enabled(){return baseSettings()!==null;}
export function baseSettings():BaseSettings|null{
 if(process.env.FF_QUALIFICATION_ENABLED==="1")return qualificationSettings();
 try{
  if(hostedRequested()) return hostedConnectSettings();
  if(!localEnabled())return null;
  const key=process.env.FF_TEST_STRIPE_KEY?.trim()??"",platform=process.env.FF_TEST_STRIPE_ACCOUNT??"",secret=process.env.FF_CONNECT_PAYMENTS_SECRET??"",webhookSecret=process.env.FF_CONNECT_PAYMENTS_WEBHOOK_SECRET??"";
  if(!/^sk_test_[A-Za-z0-9]+$/.test(key)||!/^acct_[A-Za-z0-9]+$/.test(platform)||!/^[a-f0-9]{64}$/.test(secret)||!/^whsec_[A-Za-z0-9]+$/.test(webhookSecret))return null;
  // The recovered Studio must never fall back to the remote development database.
  const localRequested=process.env.FF_V743_LOCAL_STUDIO==="1"||
    process.env.BETTER_AUTH_URL==="http://127.0.0.1:3386"||
    process.env.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME!==undefined||
    process.env.FF_CONNECT_PAYMENTS_DATABASE_URL!==undefined;
  if(localRequested){
    if(process.env.NODE_ENV!=="development"||process.env.VERCEL||process.env.VERCEL_ENV||
      process.env.FF_V743_LOCAL_STUDIO!=="1"||process.env.FF_DEVELOPMENT_STUDIO!=="1"||
      process.env.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME!=="1"||
      process.env.BETTER_AUTH_URL!=="http://127.0.0.1:3386"||
      process.env.FF_LIVE_CHECKOUT_ENABLED!=="0"||process.env.FF_TEST_CHECKOUT_ENABLED!=="0")return null;
    const databaseUrl=process.env.FF_CONNECT_PAYMENTS_DATABASE_URL??"",u=new URL(databaseUrl);
    if(u.protocol!=="postgresql:"||u.hostname!=="127.0.0.1"||u.port!=="55473"||
      u.pathname!=="/futurefunded_v743_studio"||u.username!=="ff_connect_payment_runtime"||
      !/^[a-f0-9]{64}$/.test(u.password)||u.search||u.hash||
      databaseUrl!==`postgresql://ff_connect_payment_runtime:${u.password}@127.0.0.1:55473/futurefunded_v743_studio`)return null;
    return {key,platform,secret,webhookSecret,databaseUrl,origin:"http://127.0.0.1:3386"};
  }
  const databaseUrl=process.env.FF_M3_DISPATCH_DATABASE_URL??"",u=new URL(databaseUrl);
  if(!["postgres:","postgresql:"].includes(u.protocol)||u.hostname!=="ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech"||u.pathname!=="/neondb"||u.searchParams.get("sslmode")!=="verify-full"||u.hash)return null;
  return {key,platform,secret,webhookSecret,databaseUrl,origin:"http://127.0.0.1:3355"};
 }catch{return null;}
}
