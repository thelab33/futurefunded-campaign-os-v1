import "server-only";
import { authorizedOrganizerRuntime } from "./authorized-runtime";
import { hostedOrganizerRequestAllowed } from "./hosted-preview-config";
import { requireOrganizerPrincipal } from "./studio-session";

// Setup access is not ledger access. Never authorize a transaction or report here.
export async function commercialFinanceSetupAllowed(h: Pick<Headers,"get"|"has">, slug: string): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV !== "production" ||
      slug === "connect-atx-elite" || h.get("sec-fetch-site") === "cross-site") return false;
  const runtime = authorizedOrganizerRuntime();
  if (!runtime || !hostedOrganizerRequestAllowed(h, runtime.origin)) return false;
  return (await requireOrganizerPrincipal(slug))?.role === "owner";
}
