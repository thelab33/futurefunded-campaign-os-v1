const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(
  "src/server/organizer/invitation-token.ts",
  "utf8"
);

const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022
  }
});

const sandboxExports = {};

vm.runInNewContext(compiled.outputText, {
  exports: sandboxExports,
  Buffer,
  require(name) {
    if (name === "server-only") return {};
    if (name === "node:crypto") return require(name);
    throw new Error("Unexpected module: " + name);
  }
});

const {
  createInvitationToken,
  verifyInvitationToken,
  normalizeInvitationEmail
} = sandboxExports;

let passed = 0;

function check(label, fn) {
  fn();
  passed++;
  console.log("PASS:", label);
}

console.log("\nFUTUREFUNDED — INVITATION TOKEN TESTS\n");

const first = createInvitationToken();
const second = createInvitationToken();

check("Generated token has expected format", () => {
  assert.match(first.token, /^[A-Za-z0-9_-]{43}$/);
});

check("Stored SHA-256 digest is 32 bytes", () => {
  assert.equal(first.tokenHash.length, 32);
});

check("Correct token verifies", () => {
  assert.equal(
    verifyInvitationToken(first.token, first.tokenHash),
    true
  );
});

check("Different token is rejected", () => {
  assert.equal(
    verifyInvitationToken(second.token, first.tokenHash),
    false
  );
});

check("Token generation produces distinct values", () => {
  assert.notEqual(first.token, second.token);
});

check("Malformed token is rejected", () => {
  assert.equal(
    verifyInvitationToken("invalid", first.tokenHash),
    false
  );
});

check("Invalid digest length is rejected", () => {
  assert.equal(
    verifyInvitationToken(first.token, Buffer.alloc(16)),
    false
  );
});

check("Email normalization is consistent", () => {
  assert.equal(
    normalizeInvitationEmail("  Organizer@Example.COM  "),
    "organizer@example.com"
  );
});

check("Invalid recipient email is rejected", () => {
  assert.equal(
    normalizeInvitationEmail("not-an-email"),
    null
  );
});

console.log("\nRESULT:", passed + "/9 passed");
console.log("No invitation records created.");
console.log("No email or database operations.");
