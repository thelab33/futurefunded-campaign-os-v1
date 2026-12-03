import "server-only";
import { productionCampaignOperationEnabled } from "./production-publication-policy";

const flagship = "connect-atx-elite";
const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;
const fixturePattern = /^(ff(?:[a-z0-9]{1,12})?-qa-|qa-|synthetic-|test-)/;

/** Explicit independent-campaign approval. An absent list retains the flagship release. */
function approvedIndependentSlug(slug: string, raw: string | undefined): boolean {
  if (!raw || raw.length > 8192) return false;
  const slugs = raw.split(",");
  if (slugs.length > 100 || new Set(slugs).size !== slugs.length ||
      slugs.some(value => !slugPattern.test(value) || fixturePattern.test(value))) return false;
  return slugs.includes(slug);
}

export function productionSponsorshipEnabled(slug:string, env:NodeJS.ProcessEnv=process.env):boolean {
  return env.FF_PRODUCTION_SPONSORSHIP_ENABLED === "1" &&
    productionCampaignOperationEnabled(slug,"publication",env) &&
    (slug === flagship || approvedIndependentSlug(slug,env.FF_PRODUCTION_SPONSORSHIP_SLUGS));
}

/** Production recognition is independent from checkout and requires its own activation. */
export function productionRecognitionEnabled(slug:string,env:NodeJS.ProcessEnv=process.env):boolean {
  return env.FF_PRODUCTION_SPONSOR_RECOGNITION_ENABLED === "1" &&
    productionSponsorshipEnabled(slug,env) &&
    (slug === flagship || approvedIndependentSlug(slug,env.FF_PRODUCTION_SPONSOR_RECOGNITION_SLUGS));
}
