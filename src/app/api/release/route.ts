import identity from "@/server/release/identity.json";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" };
/** Immutable public build identity; no configuration or acceptance claims. */
export async function GET() {
  if (!["production", "preview"].includes(process.env.VERCEL_ENV ?? "") || !/^[a-f0-9]{64}$/.test(identity.sourceSha256)) return Response.json({ error: "Release identity unavailable." }, { status: 503, headers });
  const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
  if (!/^[a-f0-9]{40}$/.test(revision)) return Response.json({ error: "Deployment revision unavailable." }, { status: 503, headers });
  return Response.json({ release: "FF-JOURNAL-V1.1-R4", revision, sourceSha256: null, legacySourceSha256: identity.sourceSha256, deploymentId: process.env.VERCEL_DEPLOYMENT_ID ?? null }, { headers });
}
