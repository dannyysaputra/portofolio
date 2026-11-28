import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the production build, served on port 3100.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // List reporter only: no HTML report, so no generated JavaScript lands in the
  // repo for ESLint to pick up (eslint.config.mjs is protected from edits).
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build && npm run start -- -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
});
