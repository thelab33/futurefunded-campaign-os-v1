import { test, expect } from "@playwright/test";

for (const width of [1440, 1280, 768, 390, 320]) {
  test(`signature closing keeps sharing and funding access at ${width}px`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
        writeText: async (value: string) => { sessionStorage.setItem("ff-copied", value); },
      } });
      Object.defineProperty(navigator, "share", { configurable: true, value: async (data: ShareData) => {
        sessionStorage.setItem("ff-shared", JSON.stringify(data));
      } });
    });
    await page.goto("/c/connect-atx-elite?closing-test=1#community-relay");
    await expect(page.locator("[data-donate-entry]")).toBeEnabled();
    const share = page.locator("#community-relay");
    await expect(page.locator("[data-season-funding]")).toHaveCount(0);
    await expect(share.getByText("This link and QR code open on this device only.")).toBeVisible();
    await expect(share.getByRole("img", { name: /QR code.*local preview/ })).toBeVisible();
    // Current public-plan fixture: downloads start collapsed and remain keyboard operable.
    if (width >= 1280) {
      await expect.poll(async () => (await share.boundingBox())!.height).toBeLessThanOrEqual(250);
    }
    const targets = share.locator('[data-signature="shareActions"] > *, summary');
    for (const target of await targets.all()) {
      const box = await target.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
    const expectedUrl = await page.evaluate(() => `${location.origin}${location.pathname}`);
    await share.getByRole("button", { name: "Copy link", exact: true }).click();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("ff-copied"))).toBe(expectedUrl);
    await expect(share.getByRole("status")).toContainText("Preview link copied");
    await share.getByRole("button", { name: "Share", exact: true }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(sessionStorage.getItem("ff-shared") || "{}").url)).toBe(expectedUrl);
    await expect(share.getByRole("link", { name: "Text", exact: true })).toHaveAttribute("href", /^sms:\?body=/);
    await expect(share.getByRole("link", { name: "Email", exact: true })).toHaveAttribute("href", /^mailto:\?subject=/);
    const details = share.locator("details");
    await expect(details).toHaveJSProperty("open", false);
    await details.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(details).toHaveJSProperty("open", true);
    if (width >= 1280) {
      const actions = await share.locator('[data-signature="shareActions"]').boundingBox();
      const links = await details.boundingBox();
      expect(links!.x).toBeGreaterThan(actions!.x + actions!.width);
      expect(links!.y).toBeLessThan(actions!.y + actions!.height);
    }
    const qrBox = await share.locator('[data-signature="qr"] svg').boundingBox();
    expect(qrBox!.width).toBeGreaterThanOrEqual(128);
    for (const name of ["Download QR", "Download card"]) {
      const button = share.getByRole("button", { name, exact: true });
      await expect(button).toBeVisible();
      const colors = await button.evaluate(node => {
        const style = getComputedStyle(node);
        return { foreground: style.color, background: style.backgroundColor };
      });
      const luminance = (color: string) => {
        const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(value => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      };
      const foreground = luminance(colors.foreground);
      const background = luminance(colors.background);
      expect((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
    await expect(share.getByRole("textbox", { name: "Campaign link", exact: true })).toHaveValue(expectedUrl);
    const download = page.waitForEvent("download");
    await share.getByRole("button", { name: "Download QR", exact: true }).click();
    expect((await download).suggestedFilename()).toBe("connect-atx-elite-local-preview-qr.png");
    await details.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(details).toHaveJSProperty("open", false);
    await expect(details.locator("summary")).toBeFocused();
    const support = page.locator("#supporter-desk");
    for (const name of ["Funding & oversight", "Giving details", "Common questions", "Organizer contact"]) {
      const button = support.getByRole("button", { name, exact: true });
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-expanded", "true");
      const controlled = await button.getAttribute("aria-controls");
      await expect(page.locator(`#${controlled}`)).toBeVisible();
      if (name === "Funding & oversight") {
        const fundingPanel = support.locator("#support-panel-funding");
        await expect(fundingPanel).toBeVisible();
        await expect(fundingPanel).toContainText(
          "All gifts support one organizer-directed season fund."
        );
        await expect(page.locator("[data-public-funding-plan]")).toHaveCount(1);
        const planAction = support.getByRole("button", {
          name: "Explore the funding plan", exact: true,
        });
        await expect(planAction).toBeVisible();
        await planAction.click();
        await expect(page.locator("#campaign-detail-dialog")).toHaveAttribute("data-chapter", "plan");
        await page.keyboard.press("Escape");
        await expect(page.locator("#campaign-detail-dialog")).not.toBeVisible();
        await expect(planAction).toBeFocused();
      }
      await button.click();
      await expect(page.locator(`#${controlled}`)).toBeHidden();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await share.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(`closing-${width}.png`), fullPage: true });
    expect(errors).toEqual([]);
  });
}
