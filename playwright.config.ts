import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the production build, served on port 3100.
// E2E_PORT moves it when something else on this machine already answers on
// 3100: with `reuseExistingServer`, the tests would otherwise run against
// that other program instead of this build.
const port = Number(process.env.E2E_PORT ?? 3100);
const origin = `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // List reporter only: no HTML report, so no generated JavaScript lands in the
  // repo for ESLint to pick up (eslint.config.mjs is protected from edits).
  reporter: "list",
  use: {
    baseURL: origin,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npm run start -- -p ${port}`,
    url: origin,
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
});
