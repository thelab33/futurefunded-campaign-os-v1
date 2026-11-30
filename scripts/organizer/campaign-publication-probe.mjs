import assert from "node:assert/strict";

const [rawOrigin, published, privateSlug] = process.argv.slice(2);
const slug = /^[a-z0-9][a-z0-9-]{1,79}$/;
try {
  const origin = new URL(rawOrigin);
  assert.equal(origin.href, origin.origin + "/");
  assert.ok(origin.protocol === "https:" ||
    (origin.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname)));
  assert.ok(!origin.username && !origin.password && slug.test(published) && slug.test(privateSlug) && published !== privateSlug);
  const paths = [
    [`/c/${published}`, 200],
    [`/c/${published}/social-image`, 200],
    [`/c/${privateSlug}`, 404],
    [`/c/${privateSlug}/social-image`, 404],
    [`/api/organizer/${published}/configuration`, 403],
  ];
  const results = await Promise.all(paths.map(async ([path, expected]) => {
    const response = await fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(10000) });
    const cache = response.headers.get("cache-control");
    const pass = response.status === expected && (!path.endsWith("social-image") || cache?.includes("no-store"));
    await response.body?.cancel();
    return { path, expected, actual: response.status, pass };
  }));
  console.log(JSON.stringify({ results }));
  if (results.some(check => !check.pass)) process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({ error: error.name, usage: "node scripts/organizer/campaign-publication-probe.mjs ORIGIN PUBLISHED_SLUG PRIVATE_SLUG" }));
  process.exitCode = 1;
}
