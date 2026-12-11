import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/campaign",
  testMatch: "compact-browser.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 60_000,
  globalTimeout: 360_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    headless: true,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    trace: "off",
    screenshot: "off",
    video: "off",
    launchOptions: process.env.FF_CHROMIUM_PATH ? { executablePath: process.env.FF_CHROMIUM_PATH } : {},
  },
});
