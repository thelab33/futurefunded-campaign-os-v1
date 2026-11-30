import "server-only";
import { combinedTenantActivationAllowed } from "@/server/donations/runtime-policy";
import { hostedPrivateOperationsEnabled } from "./commercial-preview-policy";
import { hostedOrganizerPreviewConfig } from "./hosted-preview-config";
export const acceptanceSlug="ff09c-qa-6c2abece141c8fe2";
export const acceptanceRecipient="arodgps@gmail.com";
export function hostedPublicOperationsEnabled(slug:string,env:NodeJS.ProcessEnv=process.env):boolean {
 if(env.FF_HOSTED_COMBINED_TEST==="1") return combinedTenantActivationAllowed(slug,env)&&hostedPrivateOperationsEnabled(env);
 return slug===acceptanceSlug&&env.FF_HOSTED_PUBLIC_OPERATIONS==="1"&&hostedPrivateOperationsEnabled(env);
}
export function hostedInvitationsEnabled(slug:string,env:NodeJS.ProcessEnv=process.env):boolean {
 return env.FF_HOSTED_COMBINED_TEST!=="1"&&hostedPublicOperationsEnabled(slug,env)&&/^[a-f0-9]{64}$/.test(env.FF_HOSTED_INVITATION_SEAL_KEY_HEX??"")&&env.FF_HOSTED_INVITATION_SEAL_KEY_HEX!==env.BETTER_AUTH_SECRET&&hostedOrganizerPreviewConfig(env)?.deliveryReady===true;
}
