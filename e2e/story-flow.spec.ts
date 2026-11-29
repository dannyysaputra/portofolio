import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";
import { projects } from "../data/projects";

// The step-through in a story's "How it works" (Task 20): pick a step, or
// play them in order 1500 ms apart.

const STEP_MS = 1500;
const kasep = projects.find((p) => p.slug === "kasep")!;
const leads = projects.find((p) => p.slug === "lead-discovery-automation")!;

const flowSteps = (page: Page) => page.locator("[data-flow-step]");
const panel = (page: Page) => page.locator("[data-flow-panel]");
const states = (page: Page) => flowSteps(page).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));

/** Opens a story and waits until the step-through answers clicks. */
async function story(page: Page, slug = "kasep") {
  await page.goto(`/projects/${slug}`);
  await expect(page.locator("[data-flow][data-ready]")).toHaveCount(1);
}

/** Stops the page's timers before it loads; only `page.clock.runFor` moves them. */
async function stopClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
}

async function expectPanel(page: Page, index: number, of: number, step: (typeof kasep.showcase.steps)[number]) {
  await expect(panel(page).locator("small")).toHaveText(`Step ${index + 1} of ${of}`);
  await expect(panel(page).locator("h3")).toHaveText(step.title);
  await expect(panel(page).locator("p")).toHaveText(step.note);
  await expect(panel(page).locator("li")).toHaveText(step.tech);
}

test("the first step is open when the story loads", async ({ page }) => {
  await story(page);
  await expect(flowSteps(page)).toHaveText(kasep.showcase.steps.map((s) => s.title));
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await expectPanel(page, 0, 3, kasep.showcase.steps[0]);
  await expect(panel(page)).toHaveAttribute("aria-live", "polite");
});

test("the section invites the reader to pick or play", async ({ page }) => {
  await story(page);
  const how = page.locator("#s-how");
  await expect(how).toContainText("Try it");
  await expect(how).toContainText("Pick a step, or play them in order.");
  await expect(how.getByRole("button", { name: "Play the steps" })).toBeVisible();
});

test("picking a step marks the earlier ones done and shows its note and tools", async ({ page }) => {
  await story(page);
  await flowSteps(page).nth(1).click();
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await expectPanel(page, 1, 3, kasep.showcase.steps[1]);
  await expect(flowSteps(page).nth(1).locator("button")).toHaveAttribute("aria-current", "step");
  await expect(page.locator('[data-flow-step] button[aria-current="step"]')).toHaveCount(1);

  await flowSteps(page).nth(2).click();
  expect(await states(page)).toEqual(["done", "done", "on"]);
  await expectPanel(page, 2, 3, kasep.showcase.steps[2]);
  // The last Kasep step names no tool, so there are no chips.
  await expect(panel(page).locator("ul")).toHaveCount(0);

  await flowSteps(page).nth(0).click();
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await expectPanel(page, 0, 3, kasep.showcase.steps[0]);
});

test("play walks the steps 1500 ms apart, then marks them all done", async ({ page }) => {
  await stopClock(page);
  await story(page);
  await flowSteps(page).nth(2).click();
  await page.getByRole("button", { name: "Play the steps" }).click();
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await expectPanel(page, 0, 3, kasep.showcase.steps[0]);

  await page.clock.runFor(STEP_MS - 1);
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await page.clock.runFor(1);
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await expectPanel(page, 1, 3, kasep.showcase.steps[1]);

  await page.clock.runFor(STEP_MS);
  expect(await states(page)).toEqual(["done", "done", "on"]);
  await expectPanel(page, 2, 3, kasep.showcase.steps[2]);

  await page.clock.runFor(STEP_MS - 1);
  expect(await states(page)).toEqual(["done", "done", "on"]);
  await page.clock.runFor(1);
  expect(await states(page)).toEqual(["done", "done", "done"]);
  // The panel keeps the last step, and no step is current any more.
  await expectPanel(page, 2, 3, kasep.showcase.steps[2]);
  await expect(page.locator('[data-flow-step] button[aria-current="step"]')).toHaveCount(0);

  // Picking a step after the play opens that step again.
  await flowSteps(page).nth(1).click();
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await expectPanel(page, 1, 3, kasep.showcase.steps[1]);
});

test("picking a step during play stops the play there", async ({ page }) => {
  await stopClock(page);
  await story(page);
  await page.getByRole("button", { name: "Play the steps" }).click();
  await page.clock.runFor(STEP_MS);
  expect(await states(page)).toEqual(["done", "on", "idle"]);

  await flowSteps(page).nth(0).click();
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await page.clock.runFor(STEP_MS * 4);
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await expectPanel(page, 0, 3, kasep.showcase.steps[0]);
});

test("playing again during play starts over from the first step", async ({ page }) => {
  await stopClock(page);
  await story(page);
  const play = page.getByRole("button", { name: "Play the steps" });
  await play.click();
  await page.clock.runFor(STEP_MS * 2);
  expect(await states(page)).toEqual(["done", "done", "on"]);

  await play.click();
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  // The first play's last wait would end here; it must not mark everything done.
  await page.clock.runFor(STEP_MS - 1);
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await page.clock.runFor(1);
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await page.clock.runFor(STEP_MS);
  expect(await states(page)).toEqual(["done", "done", "on"]);
  await page.clock.runFor(STEP_MS);
  expect(await states(page)).toEqual(["done", "done", "done"]);
});

test("a story with four steps counts to four", async ({ page }) => {
  await story(page, leads.slug);
  await expect(flowSteps(page)).toHaveCount(4);
  await flowSteps(page).nth(3).click();
  expect(await states(page)).toEqual(["done", "done", "done", "on"]);
  await expectPanel(page, 3, 4, leads.showcase.steps[3]);
  await flowSteps(page).nth(0).click();
  await expect(panel(page).locator("li")).toHaveText(["n8n"]);
});

test("under reduced motion play finishes at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page);
  await page.getByRole("button", { name: "Play the steps" }).click();
  // Well under one 1500 ms step: nothing waits.
  await expect(page.locator('[data-flow-step][data-state="done"]')).toHaveCount(3, { timeout: 1000 });
  await expectPanel(page, 2, 3, kasep.showcase.steps[2]);
});

test("the plan's own check: steps can be picked and played", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page);
  await flowSteps(page).nth(1).click();
  await expect(panel(page)).toContainText("Step 2 of 3");
  await expect(panel(page)).toContainText("YOLO");
  await page.getByRole("button", { name: "Play the steps" }).click();
  await expect(page.locator('[data-flow-step][data-state="done"]')).toHaveCount(3);
});

test("the steps work from the keyboard", async ({ page }) => {
  await story(page);
  const second = flowSteps(page).nth(1).locator("button");
  await second.focus();
  await page.keyboard.press("Enter");
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await page.keyboard.press("Tab");
  await expect(flowSteps(page).nth(2).locator("button")).toBeFocused();
  await page.keyboard.press("Space");
  expect(await states(page)).toEqual(["done", "done", "on"]);
});

test("the step-through sits above the whole stack and the extra line", async ({ page }) => {
  await story(page);
  const order = await page.locator("#s-how").evaluate((section) => {
    const flow = section.querySelector("[data-flow]")!;
    const facts = section.querySelector(".demo-foot")!;
    const also = section.querySelector("p.sim")!;
    const before = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { flowFirst: before(flow, facts), factsThenAlso: before(facts, also) };
  });
  expect(order).toEqual({ flowFirst: true, factsThenAlso: true });
  await expect(page.locator("#s-how .demo-foot .facts li")).toHaveText(kasep.technical.stack);
  // The old static list is gone; the step-through replaces it.
  await expect(page.locator("[data-story-steps]")).toHaveCount(0);
});

test("the panel sits beside the steps on a wide screen and under them on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await story(page);
  const list = await page.locator("[data-flow] ol").boundingBox();
  const box = await panel(page).boundingBox();
  expect(box!.x).toBeGreaterThan(list!.x + list!.width);
  expect(Math.abs(box!.y - list!.y)).toBeLessThan(2);

  await page.setViewportSize({ width: 390, height: 780 });
  const narrowList = await page.locator("[data-flow] ol").boundingBox();
  const narrowBox = await panel(page).boundingBox();
  expect(narrowBox!.y).toBeGreaterThan(narrowList!.y + narrowList!.height);
});

test("the current step is lit brass and a done step green", async ({ page }) => {
  // Reduced motion: the borders change at once instead of fading over 200 ms.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page);
  await flowSteps(page).nth(1).click();
  const colors = await page.evaluate(() => {
    const probe = (v: string) => {
      const el = document.createElement("i");
      el.style.color = `var(${v})`;
      document.body.append(el);
      const c = getComputedStyle(el).color;
      el.remove();
      return c;
    };
    const li = [...document.querySelectorAll("[data-flow-step]")];
    return {
      accent: probe("--color-accent"),
      ok: probe("--color-ok"),
      on: getComputedStyle(li[1]).borderTopColor,
      onMark: getComputedStyle(li[1], "::before").backgroundColor,
      doneMark: getComputedStyle(li[0], "::before").backgroundColor,
      chip: getComputedStyle(document.querySelector("[data-flow-panel] li")!).borderTopColor,
    };
  });
  // The step's tools are the brass key chips, as in the prototype's ".facts .key".
  expect(colors.chip).toBe(colors.accent);
  expect(colors.on).toBe(colors.accent);
  expect(colors.onMark).toBe(colors.accent);
  expect(colors.doneMark).toBe(colors.ok);
});

test("on a touch screen the steps and the play button are thumb-sized", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1180, height: 820 } });
  const page = await context.newPage();
  await page.goto("/projects/kasep");
  const heights = await page
    .locator("[data-flow-step] button, [data-flow] [data-play]")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights.length).toBe(4);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  await context.close();
});

for (const width of [390, 768, 1180, 1440]) {
  test(`the step-through fits at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await story(page, leads.slug);
    await flowSteps(page).nth(3).click();
    await expectNoHorizontalScroll(page);
    const section = await page.locator("#s-how").boundingBox();
    for (const box of [await page.locator("[data-flow] ol").boundingBox(), await panel(page).boundingBox()]) {
      expect(box!.x).toBeGreaterThanOrEqual(section!.x - 0.5);
      expect(box!.x + box!.width).toBeLessThanOrEqual(section!.x + section!.width + 0.5);
    }
  });
}

test("the step-through passes an accessibility scan before and after play", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await story(page);
  const scan = async () =>
    (await new AxeBuilder({ page }).include("#s-how").analyze()).violations.map((v) => `${v.id}: ${v.help}`);
  expect(await scan()).toEqual([]);
  await page.getByRole("button", { name: "Play the steps" }).click();
  await expect(page.locator('[data-flow-step][data-state="done"]')).toHaveCount(3);
  expect(await scan()).toEqual([]);
});

test("the server HTML has every step with its note", async ({ request }) => {
  const html = (await (await request.get("/projects/kasep")).text()).replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
  for (const step of kasep.showcase.steps) {
    expect(html, step.title).toContain(step.title);
    expect(html, step.note).toContain(step.note);
  }
});

test("without JavaScript every step and its note can be read", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/projects/kasep");
  for (const step of kasep.showcase.steps) {
    await expect(page.locator("#s-how").getByText(step.note, { exact: true }).first()).toBeVisible();
  }
  await context.close();
});
