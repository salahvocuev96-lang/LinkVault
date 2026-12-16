import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 24000,
  use: {
    baseURL: "http://localhost:3210",
    channel: process.env.PW_CHANNEL || "chrome",
    viewport: { width: 1440, height: 900 },
  },
  expect: { timeout: 6000 },
});
