import "server-only";
import { hostedOrganizerPreviewConfig } from "./hosted-preview-config";

/** Explicit private operational opt-in, exclusively within the already approved payment-disabled Preview. */
export function hostedPrivateOperationsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.FF_HOSTED_COMMERCIAL_PREVIEW === "1" && hostedOrganizerPreviewConfig(env) !== null;
}
