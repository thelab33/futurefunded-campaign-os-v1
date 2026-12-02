import "server-only";
import { productionCampaignOperationEnabled } from "./production-publication-policy";
export function productionSponsorshipEnabled(slug:string, env:NodeJS.ProcessEnv=process.env):boolean {
  return slug === "connect-atx-elite" && env.FF_PRODUCTION_SPONSORSHIP_ENABLED === "1" &&
    productionCampaignOperationEnabled(slug,"publication",env);
}

/** Production recognition is independent from checkout and requires its own activation. */
export function productionRecognitionEnabled(slug:string,env:NodeJS.ProcessEnv=process.env):boolean {
  return env.FF_PRODUCTION_SPONSOR_RECOGNITION_ENABLED === "1" && productionSponsorshipEnabled(slug,env);
}
