import "server-only";
import { authorizedOrganizerRuntime } from "@/server/organizer/authorized-runtime";
import { developmentConnection } from "./development";
import { hostedOrganizerPreviewConfig } from "@/server/organizer/hosted-preview-config";

export function organizerRuntimeConnection(name: "FF_M3_AUTH_DATABASE_URL" | "FF_M3_DISPATCH_DATABASE_URL"): string {
  if (process.env.NODE_ENV !== "production") return developmentConnection(name);
  if (process.env.VERCEL_ENV === "production") {
    const production = authorizedOrganizerRuntime();
    if (!production) throw new Error("Production organizer access disabled");
    return name === "FF_M3_AUTH_DATABASE_URL" ? production.authUrl : production.dispatchUrl;
  }
  const hosted = hostedOrganizerPreviewConfig();
  // Session validation requires approved database configuration, not mail delivery.
  // Private operations have their own explicit opt-in on the verified staging Preview.
  // Invitation issuance and delivery still enforce their separate mail policy.
  if (!hosted || (name === "FF_M3_DISPATCH_DATABASE_URL" &&
      !hosted.deliveryReady && process.env.FF_HOSTED_COMMERCIAL_PREVIEW !== "1"))
    throw new Error("Hosted organizer access disabled");
  return name === "FF_M3_AUTH_DATABASE_URL" ? hosted.authUrl : hosted.dispatchUrl;
}
