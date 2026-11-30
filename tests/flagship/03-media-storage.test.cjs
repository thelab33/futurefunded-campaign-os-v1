const assert = require("node:assert/strict");
const { test } = require("node:test");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname, "../.."));
const { databaseMediaStorage, getPrivateMediaStorage } = load("src/server/organizer/media-storage.ts");
test("database media refuses missing transaction, invalid identifiers and oversized data before SQL", async () => {
  const storage = databaseMediaStorage();
  const id = randomUUID();
  let calls = 0;
  const tx = { query: async () => { calls++; throw new Error("Unexpected query"); } };
  await assert.rejects(storage.read(id), /transaction/);
  await assert.rejects(storage.read("../asset", tx), /identifier/);
  await assert.rejects(storage.put(id, Buffer.alloc(0), tx), /size/);
  await assert.rejects(storage.put(id, Buffer.alloc(5242881), tx), /size/);
  assert.equal(calls, 0);
});
test("database media uses supplied transaction and rejects unreserved or missing objects", async () => {
  const storage = databaseMediaStorage();
  const id = randomUUID(), bytes = Buffer.from("fixture");
  const calls = [];
  const tx = { query: async (sql, params) => { calls.push({sql,params}); return {rows: [], rowCount: 0}; } };
  await assert.rejects(storage.put(id, bytes, tx), /reservation/);
  assert.deepEqual(calls[0].params, [id, bytes]);
  assert.match(calls[0].sql, /state='pending'/);
  await assert.rejects(storage.read(id, tx), /unavailable/);
  assert.deepEqual(calls[1].params, [id]);
  await storage.remove(id, tx);
  assert.match(calls[2].sql, /NOT EXISTS/);
  assert.match(calls[2].sql, /state='retired'/);
});
test("persistent backend is explicit and cannot silently combine with a test fixture", async () => {
  const keys = ["FF_PRIVATE_MEDIA_BACKEND", "FF_PRIVATE_MEDIA_FIXTURE_DIR", "FF_BROWSER_FIXTURE"];
  const saved = keys.map(key => process.env[key]);
  try {
    for (const key of keys) delete process.env[key];
    assert.equal(await getPrivateMediaStorage(), null);
    process.env.FF_PRIVATE_MEDIA_BACKEND = "postgres";
    assert.equal(typeof (await getPrivateMediaStorage()).put, "function");
    process.env.FF_BROWSER_FIXTURE = "1";
    await assert.rejects(getPrivateMediaStorage(), /Conflicting/);
    delete process.env.FF_BROWSER_FIXTURE;
    process.env.FF_PRIVATE_MEDIA_BACKEND = "other";
    await assert.rejects(getPrivateMediaStorage(), /Unknown/);
  } finally { keys.forEach((key,i) => { if (saved[i] === undefined) delete process.env[key]; else process.env[key] = saved[i]; }); }
});
