import "server-only";
import path from "node:path";
import os from "node:os";
export type InquirySettings={mode:"local-preview";origin:string;directory:string}|{mode:"live";origin:string;databaseUrl:string};
export function inquirySettings():InquirySettings|null{
 try{
  const production=process.env.NODE_ENV==="production";
  if(process.env.FF_PLATFORM_INQUIRIES_ENABLED==="0")return null;
  const u=new URL(process.env.FF_PLATFORM_ORIGIN??(production?process.env.NEXT_PUBLIC_SITE_URL??"":"http://127.0.0.1:3355"));
  if(u.username||u.password||u.pathname!=="/"||u.search||u.hash)return null;
  if(!production){if(!["http:","https:"].includes(u.protocol))return null;return {mode:"local-preview",origin:u.origin,directory:path.resolve(process.env.FF_PLATFORM_INQUIRY_DIR??path.join(os.homedir(),".local/share/futurefunded/platform-inquiries"))};}
  if(process.env.FF_PLATFORM_INQUIRIES_ENABLED!=="1"||u.protocol!=="https:")return null;
  const databaseUrl=process.env.FF_PLATFORM_DATABASE_URL??"",db=new URL(databaseUrl);
  if(!["postgres:","postgresql:"].includes(db.protocol)||!db.hostname||!db.pathname.slice(1)||db.searchParams.get("sslmode")!=="verify-full")return null;
  return {mode:"live",origin:u.origin,databaseUrl};
 }catch{return null;}
}
export function inquiryOriginAllowed(request:Request,settings:InquirySettings):boolean{
 if(request.headers.get("sec-fetch-site")==="cross-site")return false;
 try{const incoming=new URL(request.headers.get("origin")??"");if(incoming.origin===settings.origin)return true;
 if(settings.mode!=="local-preview")return false;const expected=new URL(settings.origin);
 return incoming.protocol===expected.protocol&&incoming.port===expected.port&&["127.0.0.1","localhost"].includes(incoming.hostname)&&["127.0.0.1","localhost"].includes(expected.hostname);
 }catch{return false;}
}
