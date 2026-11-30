const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");
const ts = require("typescript");

const source = fs.readFileSync(
  "src/server/organizer/invitation-seal.ts",
  "utf8"
);

const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
});

const mod = { exports: {} };

const execute = vm.runInNewContext(
  "(function(require,module,exports,Buffer,process){\n" +
    compiled.outputText + "\n})",
  {},
  { timeout: 1000 }
);

execute(
  name => {
    if (name === "server-only") return {};
    if (name === "node:crypto") return crypto;
    throw new Error("Unexpected dependency.");
  },
  mod,
  mod.exports,
  Buffer,
  process,
);

const {
  sealInvitationToken,
  openInvitationToken,
} = mod.exports;

const key = crypto.randomBytes(32);
const token = crypto.randomBytes(32).toString("base64url");

const id = "00000000-0000-4000-8000-000000000001";
const otherId = "00000000-0000-4000-8000-000000000002";

let passed = 0;

function test(name, run) {
  run();
  passed++;
  console.log("PASS:", name);
}

console.log(
  "\nFUTUREFUNDED — INVITATION ENCRYPTION ACCEPTANCE\n"
);

const envelope = sealInvitationToken(token, id, key);

test("AES-GCM token round trip", () => {
  assert.equal(
    openInvitationToken(envelope, id, key),
    token
  );
});

test("Ciphertext is not plaintext", () => {
  assert.notEqual(
    envelope.ciphertext.toString("utf8"),
    token
  );
});

test("Fresh encryption uses distinct nonce", () => {
  const another = sealInvitationToken(token, id, key);
  assert.notDeepEqual(another.nonce, envelope.nonce);
});

test("Wrong invitation identifier rejected", () => {
  assert.throws(() =>
    openInvitationToken(envelope, otherId, key)
  );
});

test("Wrong encryption key rejected", () => {
  assert.throws(() =>
    openInvitationToken(
      envelope, id, crypto.randomBytes(32)
    )
  );
});

test("Tampered authentication tag rejected", () => {
  const altered = {
    ...envelope,
    tag: Buffer.alloc(16),
  };

  assert.throws(() =>
    openInvitationToken(altered, id, key)
  );
});

test("Malformed token and key rejected", () => {
  assert.throws(() =>
    sealInvitationToken("invalid", id, key)
  );

  assert.throws(() =>
    sealInvitationToken(token, id, Buffer.alloc(10))
  );
});

console.log(`\nRESULT: ${passed}/7 passed`);
console.log("Synthetic cryptographic tests only.");
console.log("No tokens or encryption keys displayed.");
