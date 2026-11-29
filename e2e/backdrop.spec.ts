import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";

// The cloud's wake chain is long: hydration, the first interaction, the page
// load, an idle callback (up to 1.5 s), a frame, the device check, the fetch of
// the three.js chunk, the mount and the first frame. Under parallel load it
// does not fit in any fixed wait, so these tests never decide anything from a
// fixed wait: whether WebGL exists comes from hasWebGL(), and where it does the
// canvas must appear within a generous timeout.

// The other specs keep the cloud asleep (see fixtures.ts); this one is about the cloud.
test.use({ cloud: true });

const CLOUD = "canvas[data-state]";
const MOUNT_TIMEOUT = 20_000;

const hydrated = (page: Page) =>
  page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });

const hasWebGL = (page: Page) =>
  page.evaluate(() => {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  });

/** Moves the mouse, again and again, until the cloud's canvas is on the page. */
async function wakeUntilCloud(page: Page): Promise<void> {
  let x = 300;
  await expect(async () => {
    x = x === 300 ? 320 : 300;
    await page.mouse.move(x, 300);
    await expect(page.locator(CLOUD)).toHaveCount(1, { timeout: 2000 });
  }).toPass({ timeout: MOUNT_TIMEOUT });
}

/**
 * Interacts once, then waits past the point where the cloud would have been
 * asked for: the page load, an idle callback and two frames, plus a margin
 * for the chunk fetch. Used before asserting that the cloud stayed away.
 */
async function interactAndSettle(page: Page): Promise<void> {
  await hydrated(page);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 600);
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const idle = () =>
          requestIdleCallback(() => requestAnimationFrame(() => requestAnimationFrame(() => done())), { timeout: 2000 });
        if (document.readyState === "complete") idle();
        else addEventListener("load", idle, { once: true });
      }),
  );
  await page.waitForTimeout(1500);
}

/** Collects every script body the page receives; the returned function waits for all of them. */
function scriptBodies(page: Page): () => Promise<string[]> {
  const pending: Promise<string>[] = [];
  page.on("response", (r) => {
    if (r.url().includes(".js")) pending.push(r.text().catch(() => ""));
  });
  return () => Promise.all(pending);
}

// Guards the skips below: where the browser can draw WebGL, the cloud must
// really appear in this spec, so a spec that silently lost its cloud fails.
test("the cloud wakes after the first interaction where WebGL exists", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  test.skip(!(await hasWebGL(page)), "WebGL is not available in this browser");
  await hydrated(page);
  await wakeUntilCloud(page);
});

test("a single move before the page's script has run still wakes the cloud", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Hold every script until the move has landed, so React cannot have hydrated yet.
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(
    (url) => url.pathname.endsWith(".js"),
    async (route) => {
      await held;
      await route.continue();
    },
  );
  await page.goto("/", { waitUntil: "commit" });
  await page.locator("h1").waitFor({ state: "attached" });
  test.skip(!(await hasWebGL(page)), "WebGL is not available in this browser");
  await page.mouse.move(300, 300);
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__earlyInteraction)).toBe(true);
  expect(
    await page.evaluate(() => {
      const first = document.querySelector('#projects [role="tab"]');
      return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
    }),
    "React hydrated before the move",
  ).toBe(false);
  release();
  // No further interaction: the one early move must be enough.
  await expect(page.locator(CLOUD)).toHaveCount(1, { timeout: MOUNT_TIMEOUT });
});

test.describe("with the cloud asleep, as in the other specs", () => {
  test.use({ cloud: false });

  const staysAsleep = async (target: Page) => {
    const bodies = scriptBodies(target);
    await target.setViewportSize({ width: 1440, height: 900 });
    await target.goto("/");
    await interactAndSettle(target);
    await expect(target.locator(CLOUD)).toHaveCount(0);
    expect((await bodies()).some((b) => b.includes("WebGLRenderer"))).toBe(false);
  };

  test("interacting never wakes it or fetches three.js on the test page", async ({ page }) => {
    await staysAsleep(page);
  });

  test("interacting never wakes it or fetches three.js in a new context", async ({ browser }) => {
    const context = await browser.newContext();
    await staysAsleep(await context.newPage());
    await context.close();
  });
});

test("three.js is not downloaded until the visitor interacts", async ({ page }) => {
  const bodies = scriptBodies(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect((await bodies()).some((b) => b.includes("WebGLRenderer"))).toBe(false);
});

test("the cloud never sits over content on a narrow desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.goto("/");
  test.skip(!(await hasWebGL(page)), "WebGL is not available in this browser");
  await hydrated(page);
  await wakeUntilCloud(page);
  const canvas = page.locator(CLOUD);
  await expect(canvas).toHaveAttribute("data-state", "halo");
  await page.locator("#experience").scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-state", /docked|hidden/, { timeout: 10_000 });
});

test("phones get no cloud outside the opener, and a hidden cloud stops reading the layout", async ({ page }) => {
  // Counts layout reads, to show the hidden cloud has stopped its frame loop.
  await page.addInitScript(() => {
    const original = Element.prototype.getBoundingClientRect;
    const w = window as unknown as { __rects: number };
    w.__rects = 0;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      w.__rects += 1;
      return original.call(this);
    };
  });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  test.skip(!(await hasWebGL(page)), "WebGL is not available in this browser");
  await hydrated(page);
  await wakeUntilCloud(page);
  const canvas = page.locator(CLOUD);
  await page.locator("#skills").scrollIntoViewIfNeeded();
  await expect(canvas).toHaveAttribute("data-state", "hidden", { timeout: 10_000 });
  // Once it has faded and settled, a quiet second reads (almost) no rects;
  // a frame loop would read the menu, the portrait and every section 60 times.
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const w = window as unknown as { __rects: number };
          w.__rects = 0;
          await new Promise((done) => setTimeout(done, 1000));
          return w.__rects;
        }),
      { timeout: 15_000 },
    )
    .toBeLessThan(10);
  // Scrolling back up wakes it again.
  await page.evaluate(() => scrollTo(0, 0));
  await expect(canvas).not.toHaveAttribute("data-state", "hidden", { timeout: 10_000 });
});

test("reduced motion gets no cloud at all", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await interactAndSettle(page);
  // The interaction did register; only the reduced-motion gate keeps the cloud away.
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__earlyInteraction)).toBe(true);
  await expect(page.locator(CLOUD)).toHaveCount(0);
});
