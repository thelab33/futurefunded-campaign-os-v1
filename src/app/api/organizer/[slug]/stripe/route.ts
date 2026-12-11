import { canonicalSandboxStatus, canonicalSandboxSelected } from "@/server/organizer/canonical-sandbox-status";
import { connectSandboxSettings, connectOnboardingRequestAllowed } from "@/server/connect-sandbox/config";
import { connectSandboxOperation } from "@/server/connect-sandbox/service";
import { ConnectSandboxError, validateOnboardInput } from "@/server/connect-sandbox/policy";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { getConnectOnboardingDatabase } from "@/server/connect-sandbox/database";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, {status, headers:{"Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff"}});
type Context = {params: Promise<{slug: string}>};
async function handle(request: Request, context: Context, mutation: boolean) {
  try {
    const {slug} = await context.params;
    if (canonicalSandboxSelected(slug)) {
      const principal = await requireOrganizerPrincipal(slug);
      if (!principal || principal.role !== "owner") return json({ok:false,error:{code:"owner_required",message:"Organization owner access required."}},403);
      if (request.headers.get("sec-fetch-site") === "cross-site") return json({ok:false,error:{code:"origin_denied",message:"Open payments from Studio."}},403);
      if (mutation) return json({ok:false,error:{code:"read_only",message:"The existing direct sandbox does not require Connect onboarding."}},405);
      const result = await canonicalSandboxStatus(slug);
      return result ? json({ok:true,...result}) : json({ok:false,error:{code:"sandbox_unavailable",message:"Canonical sandbox configuration unavailable."}},503);
    }
    const settings = connectSandboxSettings(slug);
    if (!settings) return json({ok:false,error:{code:"sandbox_disabled",message:"Stripe sandbox setup is unavailable."}},503);
    if (!connectOnboardingRequestAllowed(settings,request.headers) || (mutation ? request.headers.get("origin") !== settings.origin : Boolean(request.headers.get("origin") && request.headers.get("origin") !== settings.origin))) throw new ConnectSandboxError(403,"origin_denied","Open Stripe setup from your organizer workspace.");
    const principal = await requireOrganizerPrincipal(slug);
    if (!principal || principal.role !== "owner") throw new ConnectSandboxError(403,"owner_required","Organization owner access required.");
    if (mutation) {
      if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") throw new ConnectSandboxError(400,"invalid_request","Use the Stripe setup button.");
      const reader = request.body?.getReader(); if (!reader) throw new ConnectSandboxError(400,"invalid_request","Missing setup request.");
      let size=0;const chunks:Uint8Array[]=[];
      try { while(true){const item=await reader.read();if(item.done)break;size+=item.value.length;if(size>1024){await reader.cancel().catch(()=>{});throw new ConnectSandboxError(413,"request_too_large","Setup request is too large.");}chunks.push(item.value);} } finally {reader.releaseLock();}
      let raw;try{raw=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw new ConnectSandboxError(400,"invalid_request","Invalid setup request.");}validateOnboardInput(raw);
    }
    const result = await connectSandboxOperation(getConnectOnboardingDatabase(settings),settings,slug,principal,mutation?"onboard":"status");
    return json({ok:true,...result});
  } catch(error) {
    if(error instanceof ConnectSandboxError)return json({ok:false,error:{code:error.code,message:error.message,...(error.providerHTTP?{providerHTTP:error.providerHTTP,providerCode:error.providerCode,providerRequestId:error.providerRequestId}:{})}},error.status);
    console.error("Connect sandbox setup failed; sensitive details withheld.");
    return json({ok:false,error:{code:"setup_unavailable",message:"Stripe setup is temporarily unavailable. Retry this organization’s setup."}},503);
  }
}
export const GET = (request:Request, context:Context) => handle(request,context,false);
export const POST = (request:Request, context:Context) => handle(request,context,true);
