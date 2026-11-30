import { newsletterSettings } from "@/server/newsletter-config";
import { withdrawContactTopic } from "@/server/newsletter-provider";
import { unsubscribeLocal, syncWithdrawal } from "@/server/newsletter-store";
import { boundedText, checkOrigin, confirmationPage, NewsletterInputError, tokenValid } from "@/server/newsletter-http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const page = (title: string, text: string, status = 200, token?: string) => confirmationPage(title,text,token,undefined,status,"unsubscribe");
export async function GET(request: Request) {
  if (!newsletterSettings()) return page("Updates unavailable.","Please try again later.",503);
  const values = new URL(request.url).searchParams.getAll("token");
  const token = values[0] ?? null;
  if (values.length !== 1 || !tokenValid(token)) return page("Invalid link.","Check your unsubscribe link.",400);
  return page("Stop campaign updates?","Confirm that you no longer want to receive updates from this campaign.",200,token);
}
export async function POST(request: Request) {
  try {
    const settings = newsletterSettings();
    if (!settings) return page("Updates unavailable.","Please try again later.",503);
    checkOrigin(request,settings.origin);
    if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) throw new NewsletterInputError(415,"Invalid request.");
    const form = new URLSearchParams(await boundedText(request));
    const token = form.get("token");
    if (form.getAll("token").length !== 1 || [...form.keys()].some(key => key !== "token") || !tokenValid(token)) throw new NewsletterInputError(400,"Invalid request.");
    if (!await unsubscribeLocal(settings,token)) return page("Invalid link.","Check your unsubscribe link.",400);
    // A successful local withdrawal remains authoritative even if provider synchronization fails.
    let synced = false;
    try { synced = await syncWithdrawal(settings,token,(email,slug) => withdrawContactTopic(settings,email,slug)); }
    catch { console.error("Newsletter provider withdrawal synchronization unavailable."); }
    return synced ? page("Preferences saved.","Your campaign subscription has been withdrawn.") : page("Preferences saved.","Your local subscription has been withdrawn. Email provider synchronization is pending. You can retry from this link.",200,token);
  } catch (error) {
    if (error instanceof NewsletterInputError) return page("Unable to unsubscribe.",error.message,error.status);
    console.error("Newsletter unsubscribe could not be completed.");
    return page("Please try again.","We could not save your preference.",503);
  }
}
