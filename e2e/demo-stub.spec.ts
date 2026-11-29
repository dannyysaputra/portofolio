import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

/*
 * TEMPORARY, like components/demos/StubDemo.tsx: these tests drive the shared
 * demo framework (the step runner, the step list, the teaser's glint) through
 * the stand-in demo on the last tab. When Task 17 replaces that stand-in with
 * the real payments demo, this file and StubDemo.tsx are deleted together;
 * each real demo brings its own tests for the same behaviour.
 */

const SLUG = "subscription-payments-payouts";
const demo = `#projects [data-demo="${SLUG}"]`;
const STEP_MS = 500;

/** Freezes the page's timers, so only `clock.runFor` moves them. Needs `clock.install()` before the page loads. */
const stopClock = async (page: Page) => page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));

const states = (page: Page) =>
  page.locator(`${demo} [data-step]`).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));

const tab = (page: Page, name: RegExp) => page.locator("#projects").getByRole("tab", { name });

/**
 * Opens the home page and waits until its script has taken over the tabs.
 * Before that, a click, a key press or a hash change can go unanswered, which
 * shows up as a test that fails only when the machine is busy.
 */
async function home(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/** Opens a tab and waits for it: a click before the page's script is ready can be lost or arrive late. */
async function pick(page: Page, name: RegExp) {
  await expect(async () => {
    await tab(page, name).click();
    await expect(tab(page, name)).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
  }).toPass();
}

async function openStub(page: Page) {
  await pick(page, /^Payments & payouts/);
  await expect(page.locator(`${demo} [data-step]`)).toHaveCount(4);
  await expect(page.locator(`${demo} [data-sim]`)).toBeVisible();
}

const runButton = (page: Page) => page.locator(`${demo} [data-track="demo_run"]`);

test("a run lights the steps one at a time and ends with every step done", async ({ page }) => {
  await page.clock.install();
  await home(page);
  await stopClock(page);
  await openStub(page);
  expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Ready");

  await runButton(page).click();
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Running");
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(STEP_MS - 20);
  expect(await states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(20);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  // A step that is given no new line keeps the one it had; a finished step shows its own.
  await expect(page.locator(`${demo} [data-step] p`)).toHaveText([
    "Purchase events are processed by the backend.",
    "No subscription yet.",
    "No payout yet.",
    "Nothing new yet.",
  ]);
  await page.clock.runFor(STEP_MS);
  await expect.poll(() => states(page)).toEqual(["done", "done", "on", "idle"]);
  await page.clock.runFor(STEP_MS);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "on"]);
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(0);
  await page.clock.runFor(STEP_MS);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "done"]);
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Done");
  // Each finished step now shows the line the run gave it.
  await expect(page.locator(`${demo} [data-step] p`)).toHaveText([
    "Purchase events are processed by the backend.",
    "Subscriptions run through the same pipeline.",
    "Payouts are created through the Wise API.",
    "The resulting records feed admin reporting in BigQuery.",
  ]);
});

test("a second press in the middle of a run starts over, and the old run writes nothing more", async ({ page }) => {
  await page.clock.install();
  await home(page);
  await stopClock(page);
  await openStub(page);

  await runButton(page).click();
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(STEP_MS + 200);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);

  // Restart 200ms into the second step.
  await runButton(page).click();
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  // Every line is back to its idle wording, the finished first step included.
  await expect(page.locator(`${demo} [data-step] p`)).toHaveText([
    "Waiting for a purchase.",
    "No subscription yet.",
    "No payout yet.",
    "Nothing new yet.",
  ]);
  // The old run would have finished its second step 300ms from now.
  await page.clock.runFor(STEP_MS - 100);
  expect(await states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(100);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  await page.clock.runFor(3 * STEP_MS);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "done"]);
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Done");
  // One finished run, one glint: the cancelled run never reached its end.
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(1);
  await page.clock.runFor(10 * STEP_MS);
  expect(await states(page)).toEqual(["done", "done", "done", "done"]);
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Done");
});

test("a finished run sends a glint across the teaser, and each later run sends another", async ({ page }) => {
  await home(page);
  await openStub(page);
  const teaser = page.locator(`${demo} [data-story-link]`);
  await teaser.scrollIntoViewIfNeeded();
  await runButton(page).click();
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Done", { timeout: 10000 });
  await expect(teaser.locator("[data-glint]")).toHaveCount(1);
  const names = () =>
    teaser.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .map((animation) => (animation as CSSAnimation).animationName)
        .sort(),
    );
  expect(await names()).toEqual(["teaser-glint", "teaser-pop"]);
  // It is decoration: the link itself is the same element, still focusable, never re-created.
  await teaser.evaluate((el) => el.setAttribute("data-same", "yes"));
  await expect.poll(names, { timeout: 5000 }).toEqual([]);

  await runButton(page).click();
  await expect.poll(names, { timeout: 10000 }).toEqual(["teaser-glint", "teaser-pop"]);
  await expect(teaser).toHaveAttribute("data-same", "yes");
  await expect(teaser.locator("[data-glint]")).toHaveCount(1);
  // The glint never takes a click from the link under it, and stays inside the card.
  expect(await teaser.locator("[data-glint]").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
  const boxes = await teaser.evaluate((el) => {
    const card = el.getBoundingClientRect();
    const glint = el.querySelector("[data-glint]")!.getBoundingClientRect();
    return { card: [card.left, card.right], glint: [glint.left, glint.right] };
  });
  expect(boxes.glint[0]).toBeGreaterThanOrEqual(boxes.card[0]);
  expect(boxes.glint[1]).toBeLessThanOrEqual(boxes.card[1]);
});

test("the run button reports the run with the project it belongs to", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await home(page);
  await openStub(page);
  await expect(runButton(page)).toHaveAttribute("data-track-location", SLUG);
  await runButton(page).click();
  await expect.poll(() => sent).toEqual([{ event: "demo_run", location: SLUG, path: "/" }]);
});

test("a run on one tab keeps going while another tab is open", async ({ page }) => {
  // The other tab is Lead discovery, a real demo now: it runs by itself once,
  // 700ms after it appears, and then waits for the visitor's review. Its run is
  // let finish first, so its steps hold still from then on.
  const other = () =>
    page.locator('#projects [data-demo="lead-discovery-automation"] [data-step]').evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));
  const settled = ["done", "done", "done", "on"];
  await page.clock.install();
  await home(page);
  await stopClock(page);
  await pick(page, /^Lead discovery/);
  await expect(page.locator('#projects [data-demo="lead-discovery-automation"] [data-step]')).toHaveCount(4);
  await page.clock.runFor(7000);
  await expect.poll(other).toEqual(settled);
  await openStub(page);
  await runButton(page).click();
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await pick(page, /^Lead discovery/);
  await expect(page.locator(demo)).toBeHidden();
  // The other demo has its own steps and is untouched.
  expect(await other()).toEqual(settled);
  await page.clock.runFor(4 * STEP_MS);
  await pick(page, /^Payments & payouts/);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "done"]);
  expect(await other()).toEqual(settled);
});

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("a run finishes at once, with no waiting and no glint animation", async ({ page }) => {
    await page.clock.install();
    await home(page);
    await stopClock(page);
    await openStub(page);
    await runButton(page).click();
    // The clock never moves: nothing was waiting on it.
    await expect.poll(() => states(page)).toEqual(["done", "done", "done", "done"]);
    await expect(page.locator(`${demo} [data-status]`)).toHaveText("Done");
    const teaser = page.locator(`${demo} [data-story-link]`);
    expect(await teaser.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    // The steps change without a fade.
    expect(await page.locator(`${demo} [data-step]`).first().evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  });
});

test("a step that is running is brass and a finished one is green", async ({ page }) => {
  await page.clock.install();
  await home(page);
  await stopClock(page);
  await openStub(page);
  await runButton(page).click();
  await page.clock.runFor(STEP_MS);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  // The colours fade over 200ms of real time, so ask until they have settled.
  const look = () =>
    page.locator(`${demo} [data-step]`).evaluateAll((els) =>
      els.map((el) => `${getComputedStyle(el).borderTopColor} / ${getComputedStyle(el, "::before").backgroundColor}`),
    );
  const brass = "rgb(217, 164, 65)";
  const line = "rgb(44, 61, 97)";
  await expect.poll(look).toEqual([
    // Done: a green badge. Its border is a mix of green and the line colour, so only the badge is pinned.
    expect.stringMatching(/ \/ rgb\(123, 214, 160\)$/),
    `${brass} / ${brass}`,
    `${line} / rgb(29, 47, 82)`,
    `${line} / rgb(29, 47, 82)`,
  ]);
  expect((await look())[0]).not.toContain(line);
});
