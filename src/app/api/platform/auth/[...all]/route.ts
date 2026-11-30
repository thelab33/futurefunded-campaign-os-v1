import { toNextJsHandler } from "better-auth/next-js";
import { operatorAuth } from "@/server/platform/operator-auth";
import { operatorSettings } from "@/server/platform/operator-config";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handle(request: Request) {
  const denied = (status: number) => Response.json({ error: "Operator sign-in unavailable." }, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" } });
  if (!operatorSettings()) return denied(503);
  const path = new URL(request.url).pathname.replace("/api/platform/auth", "");
  const allowed = request.method === "POST" ? ["/sign-in/magic-link", "/sign-out"] : ["/magic-link/verify", "/get-session"];
  if (!allowed.includes(path)) return denied(404);
  try {
    const handler = toNextJsHandler(operatorAuth());
    const result = await (request.method === "GET" ? handler.GET(request) : handler.POST(request));
    result.headers.set("Cache-Control", "no-store");
    result.headers.set("Referrer-Policy", "no-referrer");
    return result;
  } catch { return denied(503); }
}
export const GET = handle;
export const POST = handle;
