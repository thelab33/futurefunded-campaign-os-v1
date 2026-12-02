import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",

  testMatch: "**/*.spec.ts",

  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,

  timeout: 45_000,
  globalTimeout: 600_000,

  expect: {
    timeout: 10_000,
  },

  reporter: [
    ["list"],
  ],

  outputDir: "./test-results",

  use: {
    baseURL: "http://127.0.0.1:3386",

    actionTimeout: 15_000,
    navigationTimeout: 30_000,

    trace: "off",
    screenshot: "off",
    video: "off",

    ignoreHTTPSErrors: false,
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
});
