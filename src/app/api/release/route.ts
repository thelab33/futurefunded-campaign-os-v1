import identity from "@/server/release/identity.json";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" };
/** Immutable public build identity; no configuration or acceptance claims. */
export async function GET() {
  if (!["production", "preview"].includes(process.env.VERCEL_ENV ?? "") || !/^[a-f0-9]{64}$/.test(identity.sourceSha256)) return Response.json({ error: "Release identity unavailable." }, { status: 503, headers });
  return Response.json({ release: identity.release, sourceSha256: identity.sourceSha256, revision: identity.revision }, { headers });
}
