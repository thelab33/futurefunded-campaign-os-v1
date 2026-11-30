import { timingSafeEqual } from "node:crypto";
import { processInquiryNotifications } from "@/server/platform/inquiry-notifications";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (secret.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual,expected)) return new Response(null,{status:401,headers:{"Cache-Control":"no-store"}});
  try { return Response.json(await processInquiryNotifications(),{headers:{"Cache-Control":"no-store"}}); }
  catch { return Response.json({error:"Notification queue unavailable."},{status:503,headers:{"Cache-Control":"no-store"}}); }
}
