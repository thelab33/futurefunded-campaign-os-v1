"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { chromium, expect } = require("playwright/test");

const origin = "https://getfuturefunded.com";

const expectedSha =
    "1fadc15c86d24b79b9fc314be0e9c8da6883390450da3b6e5a0e7f0a58bf5f93";

const out = path.join(
    os.homedir(),
    "futurefunded-reviews",
    "hosted-receipt-" + Date.now()
);

fs.mkdirSync(out, {
    recursive: true,
    mode: 0o700
});

const report = {
    checkedAt: new Date().toISOString(),
    checks: {},
    productionDeployment: false,
    newPayments: false,
    newRefunds: false,
    liveActivation: "DEFERRED"
};

let browser;

function pass(name) {
    report.checks[name] = "PASS";
    console.log("PASS:", name);
}

async function release() {
    const response = await fetch(
        origin + "/api/release",
        {
            cache: "no-store",
            signal: AbortSignal.timeout(15000)
        }
    );

    assert.equal(response.status, 200);
    return response.json();
}

async function main() {
    report.release = await release();

    assert.equal(
        report.release.sourceSha256,
        expectedSha,
        "Unexpected production source fingerprint"
    );

    pass("Promoted production identity");

    browser = await chromium.launch({
        headless: true
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    page.setDefaultTimeout(15000);

    const response = await page.goto(
        origin + "/receipt",
        { waitUntil: "domcontentloaded" }
    );

    assert.equal(response.status(), 200);

    pass("Hosted receipt page");

    const code = page.getByRole("textbox", {
        name: "Private recovery code",
        exact: true
    });

    const submit = page.getByRole("button", {
        name: "Find receipt",
        exact: true
    });

    await expect(code).toBeVisible();
    await expect(submit).toBeVisible();
    await expect(submit).toBeDisabled();

    pass("Hosted recovery controls");

    await expect(
        page.getByText(
            "Test mode · No real money",
            { exact: true }
        )
    ).toBeVisible();

    pass("Hosted receipt sandbox disclosure");

    await code.fill("   ");
    await expect(submit).toBeDisabled();

    pass("Whitespace protection");

    await code.fill(
        "ff-invalid-recovery-" + Date.now()
    );

    await expect(submit).toBeEnabled();

    const pending = page.waitForResponse(
        response =>
            new URL(response.url()).pathname ===
                "/api/donations/receipt" &&
            response.request().method() === "POST",
        { timeout: 25000 }
    );

    await submit.click();

    const rejection = await pending;

    report.invalidRecoveryHttpStatus =
        rejection.status();

    assert.ok(
        [400, 401, 403, 404, 410, 422].includes(
            rejection.status()
        ),
        "Unexpected recovery response: " +
            rejection.status()
    );

    pass("Hosted invalid recovery denied");

    await expect(
        page.getByRole("alert").filter({
            hasText: "Receipt recovery is unavailable"
        })
    ).toBeVisible({ timeout: 25000 });

    await expect(submit).toBeEnabled();

    pass("Hosted rejection feedback");
    pass("Hosted submission control restored");

    await code.fill("");
    await expect(submit).toBeDisabled();

    await page.screenshot({
        path: path.join(out, "receipt-interface.png"),
        fullPage: true
    });

    report.checks["Successful private receipt recovery"] =
        "NOT_TESTED";

    report.checks["Receipt dispatch replay idempotency"] =
        "NOT_TESTED";

    report.checks["Public totals isolation"] =
        "NOT_TESTED";

    report.checks["Hosted live-payment denial"] =
        "NOT_TESTED";

    assert.deepEqual(
        await release(),
        report.release,
        "Production changed during acceptance"
    );

    pass("Production identity retained");

    report.status =
        "HOSTED_RECEIPT_REJECTION_VALIDATED";
}

(async () => {
    try {
        await main();
    } catch (error) {
        report.status = "REVIEW_REQUIRED";
        report.error = error.message;
        console.error("REVIEW:", error.message);
        process.exitCode = 1;
    } finally {
        if (browser) {
            await browser.close().catch(() => {});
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
