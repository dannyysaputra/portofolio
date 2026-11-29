import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";

// One change from the plan's text: `wake` waits for the page's script before
// moving the mouse. The deferred loader listens only once React has hydrated,
// so a move that lands earlier is not seen, and the narrow-desktop test then
// skipped as if WebGL were missing (4 runs in 6 under parallel load).
const hydrated = (page: Page) =>
  page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
const wake = async (page: Page) => { await hydrated(page); await page.mouse.move(300, 300); await page.waitForTimeout(2500); };

test("three.js is not downloaded until the visitor interacts", async ({ page }) => {
  const bodies: string[] = [];
  page.on("response", async (r) => { if (r.url().includes(".js")) bodies.push(await r.text().catch(() => "")); });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(bodies.some((b) => b.includes("WebGLRenderer"))).toBe(false);
});

test("the cloud never sits over content on a narrow desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.goto("/");
  await wake(page);
  const canvas = page.locator("canvas[data-state]");
  test.skip((await canvas.count()) === 0, "WebGL is not available in this browser");
  await expect(canvas).toHaveAttribute("data-state", "halo");
  await page.locator("#experience").scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  await expect(canvas).toHaveAttribute("data-state", /docked|hidden/);
});

test("phones and reduced motion get no cloud outside the opener", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  await wake(page);
  await page.locator("#skills").scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  const canvas = page.locator("canvas[data-state]");
  if (await canvas.count()) await expect(canvas).toHaveAttribute("data-state", "hidden");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await wake(page);
  await expect(page.locator("canvas[data-state]")).toHaveCount(0);
});
