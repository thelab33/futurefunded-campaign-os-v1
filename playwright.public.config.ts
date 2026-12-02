import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/public-acceptance",
  testMatch: "**/*.spec.ts",

  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,

  timeout: 45_000,
  globalTimeout: 300_000,

  reporter: "list",
  outputDir: "./test-results/public-acceptance",

  use: {
    baseURL: "http://127.0.0.1:3386",
    trace: "off",
    screenshot: "off",
    video: "off",
    ignoreHTTPSErrors: false,
  },

  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "tablet",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
