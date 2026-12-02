import "server-only";
import { hostedOrganizerPreviewConfig } from "./hosted-preview-config";
import { productionOrganizerRuntimeConfig } from "./production-config";

/** Runtime selection only; never grants campaign membership or publishing rights. */
export function authorizedOrganizerRuntime(env: NodeJS.ProcessEnv = process.env) {
  if (env.VERCEL_ENV === "production") {
    if (env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED !== "1") return null;
    return productionOrganizerRuntimeConfig(env);
  }
  return hostedOrganizerPreviewConfig(env);
}
