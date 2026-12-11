import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = process.cwd();
const marker = "src/server/release/identity.json";

const extensions = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".css", ".scss", ".json", ".py", ".sql", ".md",
  ".yaml", ".yml", ".sh", ".woff", ".woff2",
  ".svg", ".png", ".jpg", ".jpeg", ".webp",
  ".avif", ".ico", ".gif"
]);

const folders = [
  "src", "public", "tests", "scripts",
  "db/migrations", "release/signature-v1",
  ".github/workflows"
];

const rootFiles = [
  "package.json", "package-lock.json",
  "tsconfig.json", "next.config.ts",
  "next.config.js", "next.config.mjs",
  "eslint.config.mjs", "eslint.config.js",
  "vercel.json", "playwright.config.ts",
  ".vercelignore", ".gitignore"
];

const excluded = new Set([
  marker,
  "release/signature-v1/CURRENT-HANDOFF.md",
  "release/signature-v1/archive-index.json",
  "release/signature-v1/candidate-evidence.json",
  "release/signature-v1/evidence-register.json",
  "release/signature-v1/release-status.json"
]);

const files = new Set();

function walk(relative) {
  const absolute = path.join(root, relative);

  if (!fs.existsSync(absolute)) return;

  const stat = fs.lstatSync(absolute);

  if (stat.isSymbolicLink()) {
    throw new Error("Source symlink rejected: " + relative);
  }

  if (relative.split("/").some(
    p => p.startsWith(".env") ||
         p === "node_modules" ||
         p === "__pycache__"
  )) return;

  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(absolute)) {
      walk(relative + "/" + name);
    }
  } else if (
    stat.isFile() &&
    extensions.has(path.extname(relative)) &&
    !path.basename(relative).includes(".private")
  ) {
    files.add(relative);
  }
}

for (const folder of folders) walk(folder);

for (const name of rootFiles) {
  if (fs.existsSync(path.join(root, name))) {
    files.add(name);
  }
}

const selected = [...files].filter(name =>
  !excluded.has(name) &&
  !name.startsWith("release/signature-v1/archive/")
).sort();

function sha256(value) {
  return crypto.createHash("sha256")
    .update(value).digest("hex");
}

// Match Python json.dumps with ensure_ascii=True.
function quote(value) {
  return JSON.stringify(value).replace(
    /[\u007f-\uffff]/g,
    c => "\\u" + c.charCodeAt(0)
      .toString(16).padStart(4, "0")
  );
}

const manifest = "{" + selected.map(name =>
  quote(name) + ":" + quote(
    sha256(fs.readFileSync(path.join(root, name)))
  )
).join(",") + "}";

const digest = sha256(manifest);

if (process.argv.includes("--digest-only")) {
  console.log(digest);
  process.exit(0);
}

const revision = process.env.VERCEL_GIT_COMMIT_SHA;

if (process.env.VERCEL === "1" &&
    !/^[a-f0-9]{40}$/.test(revision ?? "")) {
  throw new Error("Missing deployment Git revision");
}

const previous = JSON.parse(
  fs.readFileSync(marker, "utf8")
);

const identity = {
  release: "FF-JOURNAL-V1.1-R5",
  revision: revision ?? previous.revision,
  sourceSha256: digest
};

fs.writeFileSync(
  marker,
  JSON.stringify(identity, null, 2) + "\n"
);

console.log("FutureFunded build identity generated");
console.log("Source files:", selected.length);
console.log("Source SHA256:", digest);
