// e2e/story.spec.ts
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

// Stories end to end (Task 21). Three changes from the plan's text, none of
// which loosens an assertion:
// - Clicks wait for the page's script first (`homeReady`, `[data-flow][data-ready]`),
//   so a click is answered by React rather than racing hydration.
// - Back's scroll restore is polled: the browser restores the place a moment
//   after the history entry comes back, not in the same tick.
// - The 404 is fetched with `request`, because a page that loads a 404 logs a
//   "Failed to load resource" console error, which the shared fixture fails on.

/** Waits until the home page's tabs answer clicks. */
async function homeReady(page: Page) {
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

test("the Kasep story has every part", async ({ page }) => {
  await page.goto("/projects/kasep");
  await expect(page.locator("h1")).toHaveText("Kasep");
  await expect(page.locator("main h2")).toHaveText(["The problem", "How it works", "Results", "Decisions", "What I learned"]);
  await expect(page.locator("[data-nav] a")).toHaveCount(6);
  await expect(page.locator('[data-stories] [aria-current="page"]')).toHaveText("Kasep");
  await expect(page.locator("[data-result-label]")).toHaveText(["Live", "Real time", "One step"]);
  await expect(page.getByAltText(/Screenshot of the live Kasep app/)).toBeVisible();
});
// Beyond the plan's tests (phase 4 review): the frame shows only the phone in
// a wide screenshot, so the picture is drawn far wider than the frame. The
// file the browser picks must be at least that wide, or the phone is blurred.
for (const width of [1440, 390]) {
  test(`the Kasep screenshot is sharp at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/projects/kasep");
    const img = page.locator("[data-shot] img");
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    const { natural, drawn } = await img.evaluate(async (el: HTMLImageElement) => {
      const box = el.getBoundingClientRect();
      // naturalWidth of a srcset image is scaled by its `sizes`, so load the
      // chosen file on its own to get its real width in pixels.
      const file = new Image();
      file.src = el.currentSrc;
      await file.decode();
      return {
        natural: file.naturalWidth,
        // object-fit: cover fills the frame's height; the scale transform is in the box already.
        drawn: ((box.height * file.naturalWidth) / file.naturalHeight) * devicePixelRatio,
      };
    });
    // The pattern can miss: the picture really is drawn much wider than the 190px frame.
    expect(drawn).toBeGreaterThan(400);
    expect(natural).toBeGreaterThanOrEqual(Math.floor(drawn));
  });
}

test("a story with less data shows fewer parts", async ({ page }) => {
  await page.goto("/projects/lead-discovery-automation");
  await expect(page.locator("main h2")).toHaveText(["The problem", "How it works", "Results"]);
});
test("the steps can be picked and played", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/kasep");
  await page.locator("[data-flow][data-ready]").waitFor();
  await page.locator("[data-flow-step]").nth(1).click();
  await expect(page.locator("[data-flow-panel]")).toContainText("Step 2 of 3");
  await expect(page.locator("[data-flow-panel]")).toContainText("YOLO");
  await page.getByRole("button", { name: "Play the steps" }).click();
  await expect(page.locator('[data-flow-step][data-state="done"]')).toHaveCount(3);
});
test("next story goes round all five", async ({ page }) => {
  await page.goto("/projects/kasep");
  const seen: string[] = [];
  for (const next of ["arabicara", "ai-screening-service", "lead-discovery-automation", "subscription-payments-payouts", "kasep"]) {
    await page.locator("[data-next-story]").click();
    await page.waitForURL("**/projects/" + next);
    seen.push(next);
  }
  expect(seen).toHaveLength(5);
});
test("try the demo returns to that demo, and Back restores the place", async ({ page }) => {
  await page.goto("/#demo-kasep");
  await homeReady(page);
  await page.locator("[data-demo]:visible [data-story-link]").click();
  await page.waitForURL("**/projects/kasep");
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await page.goto("/projects/arabicara");
  await page.getByRole("link", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("tab", { name: /^Arabicara/ })).toHaveAttribute("aria-selected", "true");
});
test("an unknown story is a 404", async ({ request }) => {
  const res = await request.get("/projects/nope");
  expect(res.status()).toBe(404);
});
test("on a phone the story has its own bottom bar and no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/projects/subscription-payments-payouts");
  await expect(page.locator("[data-dock] a")).toHaveText(["Portfolio", "Try the demo", "Next story"]);
  await expectNoHorizontalScroll(page);
});
