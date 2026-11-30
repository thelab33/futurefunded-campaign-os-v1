import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connectSandboxSettings, connectOnboardingRequestAllowed } from "@/server/connect-sandbox/config";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { ConnectSandboxPanel } from "@/components/organizer/ConnectSandboxPanel";
export const dynamic = "force-dynamic";
export const metadata = { title:"Stripe setup · FutureFunded sandbox", robots:{index:false,follow:false}, referrer:"no-referrer" as const };
export default async function StripeSetup({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const settings=connectSandboxSettings(slug);
  if(!settings || !connectOnboardingRequestAllowed(settings,await headers()))notFound();
  if(!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug))notFound();
  const principal=await requireOrganizerPrincipal(slug);
  return <ConnectSandboxPanel slug={slug} signedIn={Boolean(principal)} owner={principal?.role==="owner"}/>;
}
