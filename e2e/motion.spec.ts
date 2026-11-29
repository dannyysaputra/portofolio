import { test, expect, expectNoHorizontalScroll } from "./fixtures";
import type { Page } from "@playwright/test";

// The other specs hold reveals at their end state (see fixtures.ts); this one
// is about the reveals, so it runs them.
test.use({ reveals: true });

// Every part the plan names takes `data-reveal`. These counts are floors, so
// a part that loses its attribute fails here and not only by eye.
const HOME_REVEALS = [
  "#projects [data-reveal]",
  "#experience [data-reveal]",
  "#skills [data-reveal]",
  "#awards [data-reveal]",
  "#contact [data-reveal]",
];

const toBottom = async (page: Page) => {
  // Step down the page so every view timeline passes through the viewport.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 400) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);
};

// The plan's check counts running animations. At the bottom of the page a
// scroll-timeline animation (the progress bar) reports "finished", not
// "running", so that count alone stays 0 even if the reduced-motion switch is
// gone. Also require that no animation exists at all.
const noAnimations = async (page: Page) =>
  expect(
    await page.evaluate(() =>
      document.getAnimations().map((a) => `${(a as CSSAnimation).animationName ?? "?"}:${a.playState}`),
    ),
  ).toEqual([]);

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing runs and every reveal is shown, on the home page", async ({ page }) => {
    await page.goto("/");
    await toBottom(page);
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === "running").length,
    );
    expect(running).toBe(0);
    await noAnimations(page);
    const opacities = await page.locator("[data-reveal]").evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(opacities.length).toBeGreaterThan(0);
    expect(opacities.every((o) => o === "1")).toBe(true);
    // Transitions are off too.
    const chip = page.locator("#skills .chip").first();
    expect(await chip.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  });

  test("nothing runs on a story page either", async ({ page }) => {
    await page.goto("/projects/kasep");
    await toBottom(page);
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === "running").length,
    );
    expect(running).toBe(0);
    await noAnimations(page);
    const opacities = await page.locator("[data-reveal]").evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(opacities.length).toBeGreaterThan(0);
    expect(opacities.every((o) => o === "1")).toBe(true);
  });
});

test("each part the plan names takes data-reveal", async ({ page }) => {
  await page.goto("/");
  for (const selector of HOME_REVEALS) {
    expect(await page.locator(selector).count(), selector).toBeGreaterThan(0);
  }
  // Section heads, the tab row, the stage, each timeline row, the skills grid,
  // the award feature, each award tile, the contact block.
  expect(await page.locator("[data-reveal]:has(> h2)").count()).toBe(await page.locator("main section h2").count());
  await expect(page.locator('[role="tablist"][data-reveal]')).toHaveCount(1);
  await expect(page.locator(".stage[data-reveal]")).toHaveCount(1);
  expect(await page.locator(".gantt-row[data-row][data-reveal]").count()).toBe(await page.locator(".gantt-row[data-row]").count());
  await expect(page.locator(".skills[data-reveal]")).toHaveCount(1);
  await expect(page.locator("[data-feature][data-reveal]")).toHaveCount(1);
  expect(await page.locator("[data-win][data-reveal]").count()).toBe(await page.locator("[data-win]").count());
  await expect(page.locator("#contact [data-contact-block][data-reveal]")).toHaveCount(1);

  await page.goto("/projects/kasep");
  expect(await page.locator("[data-reveal]:has(> h2)").count()).toBe(await page.locator("main section h2").count());
  expect(await page.locator(".story-ba[data-reveal]").count()).toBeGreaterThan(0);
  await expect(page.locator("[data-next-story][data-reveal]")).toHaveCount(1);
});

test("a reveal is fully shown once it is fully in view", async ({ page }) => {
  await page.goto("/");
  const target = page.locator("#awards [data-feature][data-reveal]");
  const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
  // Before it is reached it is hidden (where scroll timelines exist), so the reveal really runs.
  if (supported) {
    // Headless Chromium leaves a view timeline inactive (full opacity) until the
    // page has scrolled once, so nudge it before reading the hidden state.
    await page.mouse.wheel(0, 200);
    await expect.poll(async () => Number(await target.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1);
    expect(await target.evaluate((el) => el.getAnimations().map((a) => (a as CSSAnimation).animationName))).toEqual(["rise-tilt"]);
  }
  await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await expect.poll(() => target.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
});

// A part mid-tilt is wider than its own box. Parts still waiting below the
// fold sit in that state, so the page must clip them rather than scroll sideways.
for (const path of ["/", "/projects/kasep"]) {
  for (const width of [390, 1440]) {
    test(`waiting reveals never widen ${path} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
      test.skip(!supported, "scroll timelines are not supported in this browser");
      // Start the view timelines (see above), then wait until a part below the fold is really tilted.
      await page.mouse.wheel(0, 200);
      await expect
        .poll(() =>
          page
            .locator("[data-reveal]")
            .evaluateAll((els) => els.some((el) => getComputedStyle(el).transform !== "none")),
        )
        .toBe(true);
      await expectNoHorizontalScroll(page);
    });
  }
}

// The other specs rely on the switch in fixtures.ts. Prove it holds every
// reveal still, on the test's own page and on a context the test opens.
test.describe("with reveals held, as in the other specs", () => {
  test.use({ reveals: false });

  test("no reveal is faded or tilted, on the test page or a new context", async ({ page, browser }) => {
    const settled = async (target: Page) => {
      await target.goto("/");
      await target.mouse.wheel(0, 200);
      await target.waitForTimeout(500);
      return target
        .locator("[data-reveal]")
        .evaluateAll((els) =>
          els.every((el) => getComputedStyle(el).opacity === "1" && getComputedStyle(el).transform === "none"),
        );
    };
    expect(await settled(page)).toBe(true);
    const context = await browser.newContext();
    const other = await context.newPage();
    expect(await settled(other)).toBe(true);
    await context.close();
  });
});

test("the progress bar fills with the scroll of the page", async ({ page }) => {
  await page.goto("/");
  const supported = await page.evaluate(() => CSS.supports("animation-timeline: scroll()"));
  test.skip(!supported, "scroll timelines are not supported in this browser");
  const scale = () =>
    page.locator(".progress-bar").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(await scale()).toBeLessThan(0.05);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(scale).toBeGreaterThan(0.95);
});

// Under reduced motion the CSS scroll timeline is switched off with every
// other animation, and some browsers have no scroll timelines at all. The bar
// is a reading aid, not motion, so the page's script keeps it filled there.
test("the progress bar still fills under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scale = () =>
    page.locator(".progress-bar").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(await scale()).toBeLessThan(0.05);
  await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await expect.poll(scale).toBeGreaterThan(0.4);
  expect(await scale()).toBeLessThan(0.6);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(scale).toBeGreaterThan(0.95);
  await noAnimations(page);
});
