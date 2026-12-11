"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const net = require("node:net");
const assert = require("node:assert/strict");
const { spawn, execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

const root = process.cwd();
const out = fs.mkdtempSync(
    path.join(os.homedir(), "ff-canonical-browser-")
);

const report = {
    checkedAt: new Date().toISOString(),
    checks: {},
    productionDeployment: false,
    newPayments: false,
    liveActivation: "DEFERRED"
};

let server;
let browser;
let log;

function pass(name) {
    report.checks[name] = "PASS";
    console.log("PASS:", name);
}

async function freePort() {
    return new Promise((resolve, reject) => {
        const socket = net.createServer();
        socket.once("error", reject);
        socket.listen(0, "127.0.0.1", () => {
            const port = socket.address().port;
            socket.close(() => resolve(port));
        });
    });
}

async function main() {
    const branch = execFileSync(
        "git", ["branch", "--show-current"],
        { encoding: "utf8" }
    ).trim();

    assert.equal(branch, "release/signature-v1");

    const project = JSON.parse(
        fs.readFileSync(".vercel/project.json", "utf8")
    );

    assert.equal(project.projectName, "futurefunded");

    report.buildId = fs.readFileSync(
        ".next/BUILD_ID", "utf8"
    ).trim();

    pass("Canonical repository and compiled build");

    // Next.js automatically loads these files.
    // Do not start with unknown external credentials.
    const envFiles = [
        ".env",
        ".env.local",
        ".env.production",
        ".env.production.local"
    ];

    const configured = envFiles.filter(name =>
        fs.existsSync(name) &&
        fs.readFileSync(name, "utf8")
          .split(/\r?\n/)
          .some(line =>
              line.trim() &&
              !line.trim().startsWith("#")
          )
    );

    if (configured.length) {
        report.checks["Runtime isolation"] = "BLOCKED";
        report.environmentFiles = configured;
        throw new Error(
            "Runtime isolation requires review of existing " +
            "production-mode environment files. " +
            "No credentials displayed or changed."
        );
    }

    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;

    // Allowlist process variables instead of inheriting
    // the shell's payment or database credentials.
    const env = {};

    for (const key of [
        "PATH", "HOME", "USER", "LANG",
        "LC_ALL", "TMPDIR"
    ]) {
        if (process.env[key]) {
            env[key] = process.env[key];
        }
    }

    Object.assign(env, {
        NODE_ENV: "production",
        NEXT_TELEMETRY_DISABLED: "1",
        FF_PAYMENT_MODE: "test",
        FF_LIVE_CHECKOUT_ENABLED: "0",
        FF_TEST_CHECKOUT_ENABLED: "0",
        FF_PRODUCTION_TEST_CHECKOUT_ENABLED: "0",
        FF_CONNECT_PAYMENTS_SANDBOX_ENABLED: "0",
        FF_NEWSLETTER_ENABLED: "0"
    });

    pass("Credential-free runtime configuration");

    log = fs.openSync(
        path.join(out, "server.log"), "w", 0o600
    );

    server = spawn(
        process.execPath,
        [
            require.resolve("next/dist/bin/next"),
            "start",
            "--hostname", "127.0.0.1",
            "--port", String(port)
        ],
        {
            cwd: root,
            env,
            stdio: ["ignore", log, log]
        }
    );

    let ready = false;

    for (let i = 0; i < 60; i++) {
        if (server.exitCode !== null) {
            throw new Error("Next.js server exited");
        }

        try {
            const response = await fetch(
                `${base}/api/health`,
                { signal: AbortSignal.timeout(1500) }
            );

            if (response.ok) {
                ready = true;
                break;
            }
        } catch {}

        await new Promise(r => setTimeout(r, 500));
    }

    assert.ok(ready, "Production server did not become ready");
    pass("Canonical production server");

    browser = await chromium.launch({ headless: true });

    const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        serviceWorkers: "block"
    });

    // Browser requests must remain local.
    await context.route("**/*", async route => {
        const url = new URL(route.request().url());

        if (url.origin === base) {
            return route.continue();
        }

        return route.abort();
    });

    const page = await context.newPage();
    const errors = [];
    const failures = [];

    page.on("pageerror", error => {
        errors.push(error.name);
    });

    page.on("response", response => {
        if (response.status() >= 500) {
            failures.push({
                path: new URL(response.url()).pathname,
                status: response.status()
            });
        }
    });

    const response = await page.goto(
        `${base}/receipt`,
        { waitUntil: "domcontentloaded", timeout: 30000 }
    );

    assert.ok(response && response.ok(),
        "Receipt page returned an unsuccessful HTTP status");

    pass("Receipt page HTTP response");

    const form = page.locator("form");


    // FF_ACCESSIBLE_RECEIPT_CONTRACT_V1
    {
        const { expect: verify } =
            require("playwright/test");

        const recoveryCode = page.getByRole("textbox", {
            name: "Private recovery code",
            exact: true
        });

        const findReceipt = page.getByRole("button", {
            name: "Find receipt",
            exact: true
        });

        await verify(form).toHaveCount(1);
        await verify(recoveryCode).toBeVisible();
        await verify(findReceipt).toBeVisible();
        await verify(findReceipt).toBeDisabled();

        console.log("PASS: Accessible receipt form");
        console.log("PASS: Empty-code protection");

        report.checks["Accessible receipt form"] = "PASS";
        report.checks["Empty-code protection"] = "PASS";

        await recoveryCode.fill("   ");
        await verify(findReceipt).toBeDisabled();

        report.checks["Whitespace protection"] = "PASS";

        let requests = 0;

        const endpoint = "**/api/donations/receipt";

        const handler = async route => {
            requests++;

            if (route.request().method() !== "POST") {
                await route.abort();
                return;
            }

            await route.fulfill({
                status: 403,
                contentType: "application/json",
                body: JSON.stringify({ ok: false })
            });
        };

        await page.route(endpoint, handler);

        try {
            await recoveryCode.fill(
                "ff-invalid-browser-test-code"
            );

            await verify(findReceipt).toBeEnabled();

            await findReceipt.click();

            await verify(page.getByRole("alert").filter({
                hasText: "Receipt recovery is unavailable"
            })).toBeVisible({ timeout: 10000 });

            await verify(findReceipt).toBeEnabled();

            if (requests !== 1) {
                throw new Error(
                    "Expected exactly one recovery request"
                );
            }

            report.checks[
                "Receipt submission UI"
            ] = "PASS";

            report.checks[
                "Receipt rejection feedback (mocked)"
            ] = "PASS";

            console.log("PASS: Receipt submission UI");
            console.log("PASS: Visible rejection feedback");
            console.log("PASS: Submission control restored");

        } finally {
            await page.unroute(endpoint, handler);
            await recoveryCode.fill("");
        }

        await verify(findReceipt).toBeDisabled();

        report.checks[
            "Hosted receipt recovery"
        ] = "NOT_TESTED";

        report.checks[
            "Hosted financial authorization"
        ] = "NOT_TESTED";

        report.status = "LOCAL_RECEIPT_UI_VALIDATED";

        console.log(
            "Local receipt interaction acceptance complete"
        );

        return;
    }

    // FF_RECEIPT_DIAGNOSTICS_V1


    const { expect } = require("playwright/test");

    try {
        await expect(form).toHaveCount(1, {
            timeout: 10000
        });
    } catch (error) {
        report.receiptPage = {
            pathname: new URL(page.url()).pathname,
            title: await page.title(),
            text: (await page.locator("body")
                .innerText()).slice(0, 12000),
            formCount: await page.locator("form").count(),
            inputCount: await page.locator("input").count(),
            buttonCount: await page.getByRole("button").count(),
            accessibility: await page.locator("body")
                .ariaSnapshot(),
            browserErrors: errors,
            httpFailures: failures
        };

        await page.screenshot({
            path: path.join(out, "receipt-review.png"),
            fullPage: true
        });

        throw new Error(
            "Receipt form unavailable; exact rendered " +
            "page evidence captured"
        );
    }

    const input = form.locator(
        "input:not([type=hidden])"
    ).first();

    const button = form.getByRole("button", {
        name: /recover|find|retrieve|view|receipt/i
    });

    await input.waitFor({ state: "visible" });
    await button.waitFor({ state: "visible" });

    pass("Receipt recovery controls visible");

    // Invalid input only. No genuine recovery token,
    // payment information or donor record is used.
    await input.fill("invalid-test-code");

    const feedback = page.locator(
        '[role="alert"], [role="status"], [aria-live]'
    ).filter({ visible: true });

    const before = await feedback.allTextContents();

    if (await button.isEnabled()) {
        await button.click({ timeout: 5000 });

        await page.waitForFunction(previous => {
            const current = Array.from(
                document.querySelectorAll(
                    '[role="alert"],[role="status"],[aria-live]'
                )
            ).filter(el => el.getClientRects().length)
             .map(el => el.textContent.trim())
             .filter(Boolean);

            return current.some(text =>
                !previous.includes(text)
            );
        }, before, { timeout: 20000 });

        await page.waitForFunction(() =>
            !document.querySelector(
                'form [aria-busy="true"]'
            ),
            null,
            { timeout: 20000 }
        );

        pass("Invalid recovery produces visible feedback");
    } else {
        report.checks["Invalid recovery feedback"] =
            "REVIEW: submission disabled by validation";
    }

    await page.screenshot({
        path: path.join(out, "receipt-desktop.png"),
        fullPage: true
    });

    await page.setViewportSize({
        width: 390,
        height: 844
    });

    await page.screenshot({
        path: path.join(out, "receipt-mobile.png"),
        fullPage: true
    });

    const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth >
        window.innerWidth + 1
    );

    assert.equal(overflow, false,
        "Receipt page has horizontal mobile overflow");

    pass("Mobile receipt layout");

    report.browserErrors = errors;
    report.httpFailures = failures;

    assert.equal(errors.length, 0,
        "Browser runtime errors detected");

    pass("Browser runtime error check");

    // An unavailable recovery API may be expected
    // in this deliberately credential-free runtime.
    report.checks["Hosted receipt recovery"] =
        "NOT_TESTED";

    report.checks["Hosted financial isolation"] =
        "NOT_TESTED";

    report.status = "LOCAL_UI_VALIDATED";
}

(async () => {
    try {
        await main();
    } catch (error) {
        report.status = "REVIEW_REQUIRED";
        report.error = error.message;
        process.exitCode = 1;
        console.error("REVIEW:", error.message);
    } finally {
        if (browser) {
            await browser.close().catch(() => {});
        }

        if (server && server.exitCode === null) {
            server.kill("SIGTERM");
        }

        if (log !== undefined) {
            fs.closeSync(log);
        }

        fs.writeFileSync(
            path.join(out, "report.json"),
            JSON.stringify(report, null, 2),
            { mode: 0o600 }
        );

        console.log(JSON.stringify(report, null, 2));
        console.log("Evidence:", out);
    }
})();
