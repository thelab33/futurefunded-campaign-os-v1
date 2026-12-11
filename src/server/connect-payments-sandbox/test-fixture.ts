import "server-only";
import { publicTestReturnSlug } from "@/server/donations/runtime-policy";
import { createHash } from "node:crypto";
export const fixtureSlug = "futurefunded-sandbox";
export const fixtureOrganization = "futurefunded-sandbox";
export const fixturePath = "/sandbox-payment-test";
export const fixtureOrigin = "http://127.0.0.1:3386";
export const fixtureCandidate = "37775212b6c52f27";
export const fixturePlatform = "8908a40d20a5ce40";
export type PaymentCampaign = {slug:string; organization:string; capabilities:{donations:boolean}};
export function fixtureEnabled(env:NodeJS.ProcessEnv=process.env){
  return env.NODE_ENV==="development"&&!env.VERCEL&&!env.VERCEL_ENV&&env.FF_V743_LOCAL_STUDIO==="1"&&env.FF_DEVELOPMENT_STUDIO==="1"&&env.BETTER_AUTH_URL===fixtureOrigin&&env.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME==="1"&&env.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED==="1"&&env.FF_CONNECT_PAYMENTS_TEST_FIXTURE==="1"&&env.FF_LIVE_CHECKOUT_ENABLED==="0"&&env.FF_TEST_CHECKOUT_ENABLED==="0"&&env.FF_CONNECT_SANDBOX_ENABLED==="0"&&env.FF_NEWSLETTER_ENABLED==="0";
}
export function fixtureCampaign(slug:string):PaymentCampaign|null{
  return fixtureEnabled()&&slug===fixtureSlug?{slug:fixtureSlug,organization:"FutureFunded Sandbox",capabilities:{donations:true}}:null;
}
const ref=(s:string)=>createHash("sha256").update(s).digest("hex").slice(0,16);
export function fixtureRouting(slug:string,organization:string,account:string,platform:string){
  return fixtureEnabled()&&slug===fixtureSlug&&organization===fixtureOrganization&&ref(account)===fixtureCandidate&&ref(platform)===fixturePlatform;
}
export function giftReturnPath(slug:string,id:string,state:"returned"|"cancelled"){
  return `${slug===fixtureSlug?fixturePath:`/c/${publicTestReturnSlug(slug)}/gift`}?attempt=${encodeURIComponent(id)}&state=${state}`;
}
