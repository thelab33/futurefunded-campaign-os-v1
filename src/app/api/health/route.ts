export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Liveness only: never imply database, provider, migration or payment readiness. */
export function GET(): Response {
  return Response.json({ status: "ok", scope: "liveness" }, {
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
