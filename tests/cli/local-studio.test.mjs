import assert from "node:assert/strict";
import test from "node:test";
import { loadSource } from "./permissions-loader.mjs";

const { developmentConnection } = loadSource("src/server/database/development.ts");
const key = "FF_M3_AUTH_DATABASE_URL";
const dispatch = "FF_M3_DISPATCH_DATABASE_URL";
const local = "postgresql://ff_org_auth_runtime:" + "a".repeat(64) + "@127.0.0.1:55473/futurefunded_v743_studio";
const legacy = "postgresql://fixture@ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech/neondb?sslmode=verify-full";

test("isolated Studio accepts only its development endpoint, database and runtime role", () => {
  const oldEnv = process.env;
  process.env = {
    NODE_ENV: "development", FF_DEVELOPMENT_STUDIO: "1", FF_V743_LOCAL_STUDIO: "1",
    BETTER_AUTH_URL: "http://127.0.0.1:3386",
    [key]: local, [dispatch]: local.replace("ff_org_auth_runtime", "ff_org_dispatch_runtime"),
  };
  try {
    assert.equal(developmentConnection(key), local);
    assert.equal(developmentConnection(dispatch), process.env[dispatch]);
    for (const rejected of [
      legacy, local.replace("55473", "5432"), local.replace("v743_studio", "other"),
      local.replace("ff_org_auth_runtime", "ff_local_admin"), local + "?host=external.invalid",
    ]) {
      process.env[key] = rejected;
      assert.throws(() => developmentConnection(key), /Unapproved isolated/);
    }
    process.env[key] = local;
    process.env.BETTER_AUTH_URL = "http://127.0.0.1:3372";
    assert.throws(() => developmentConnection(key), /Unapproved isolated/);
    process.env.BETTER_AUTH_URL = "http://127.0.0.1:3386";
    process.env.VERCEL = "1";
    assert.throws(() => developmentConnection(key), /Unapproved isolated/);
    delete process.env.VERCEL;
    process.env.NODE_ENV = "production";
    assert.throws(() => developmentConnection(key), /Development access disabled/);
    process.env.NODE_ENV = "development";
    delete process.env.FF_V743_LOCAL_STUDIO;
    assert.throws(() => developmentConnection(key), /Unapproved development/);
    process.env[key] = legacy;
    assert.equal(developmentConnection(key), legacy);
  } finally {
    process.env = oldEnv;
  }
});
