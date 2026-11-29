import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";
import { litIndices } from "../lib/dots";

const dots = "#awards [data-dot]";
const lit = "#awards [data-lit]";

const columns = (page: Page) =>
  page.locator("#awards [data-dots]").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);

/** Dots at full strength. Settled, that is the 13 lit ones; mid-replay, nearly all of them. */
const bright = (page: Page) =>
  page.locator(dots).evaluateAll((all) => all.filter((dot) => Number(getComputedStyle(dot).opacity) > 0.5).length);

/**
 * Runs `act`, then expects that in some frame afterwards nearly the whole
 * field was at full strength (a replay's start). The count is taken in the
 * page on every frame: the full field shows for as little as two frames, and
 * polling from the test missed it when the machine was busy (one round trip
 * over 650 dots can take longer than the window).
 */
async function expectFullField(page: Page, act: () => Promise<unknown>, timeout = 1500) {
  await page.evaluate(() => {
    const w = window as unknown as { peak: number; watching: boolean };
    w.peak = 0;
    w.watching = true;
    const tick = () => {
      if (!w.watching) return;
      const all = [...document.querySelectorAll("#awards [data-dot]")];
      w.peak = Math.max(w.peak, all.filter((dot) => Number(getComputedStyle(dot).opacity) > 0.5).length);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await act();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { peak: number }).peak), { timeout })
    .toBeGreaterThan(300);
  await page.evaluate(() => ((window as unknown as { watching: boolean }).watching = false));
}

/** Dots that have turned brass: the finalists, once they have lit up. */
const brass = (page: Page) =>
  page.locator(dots).evaluateAll((all) => {
    const probe = document.createElement("i");
    probe.style.background = "var(--color-accent)";
    document.body.append(probe);
    const accent = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return all.filter((dot) => getComputedStyle(dot).backgroundColor === accent).length;
  });

test("650 dots, 13 lit, and Replay ends where it started", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(dots)).toHaveCount(650);
  await expect(page.locator(lit)).toHaveCount(13);
  await page.locator("#awards").getByRole("button", { name: "Replay" }).click();
  await page.waitForTimeout(2500);
  await expect(page.locator(lit)).toHaveCount(13);
  await expect(page.locator("#awards [data-win] [data-result]")).toHaveText(["Top 100", "3rd Winner", "RHCSA"]);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("there is no Replay button", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(dots)).toHaveCount(650);
    // Wait for the page's script, so "absent" is not just "not there yet".
    await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveCount(1);
    await expect(page.locator("#awards").getByRole("button", { name: "Replay" })).toHaveCount(0);
    await expect(page.locator("#awards button")).toHaveCount(0);
  });

  // Beyond the plan's tests.

  test("the dots show the result at once and never replay on their own", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveCount(1);
    // Record every change of state, so even a two-frame flash of the full field is seen.
    await page.locator("#awards [data-dots]").evaluate((field) => {
      const seen: string[] = [];
      (window as unknown as { dotPhases: string[] }).dotPhases = seen;
      new MutationObserver(() => seen.push(field.getAttribute("data-phase") ?? "")).observe(field, {
        attributes: true,
        subtree: true,
      });
    });
    await page.locator("#awards [data-dots]").scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => (window as unknown as { dotPhases: string[] }).dotPhases)).toEqual([]);
    expect(await bright(page)).toBe(13);
    await expect(page.locator(lit)).toHaveCount(13);
    const durations = await page
      .locator(dots)
      .evaluateAll((all) => [...new Set(all.map((dot) => getComputedStyle(dot).transitionDuration))]);
    expect(durations).toEqual(["0s"]);
  });
});

test("on a phone the dots sit 26 to a row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  expect(await columns(page)).toBe(26);
});

// Beyond the plan's tests.

test("on a desktop the dots sit 50 to a row", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  expect(await columns(page)).toBe(50);
});

test("the section says what it is and names every award", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#awards");
  await expect(section.locator("h2")).toHaveText("Awards");
  await expect(section).toContainText("Three competition placements and one certification.");
  await expect(section).toContainText("Replay how 650 teams narrow down to 13.");

  const feature = section.locator("[data-feature]");
  await expect(feature.locator("[data-result]")).toHaveText("Top 13");
  await expect(feature.locator("h3")).toHaveText("Hackfest Indonesia");
  await expect(feature).toContainText("GDSC Indonesia · Jan 2024");
  await expect(feature).toContainText("Out of 650+ registered teams.");
  await expect(feature).toContainText("One dot per team. The 13 lit ones made the final cut.");
  await expect(section.getByRole("img", { name: "650 dots, one per team, with 13 highlighted" })).toHaveCount(1);

  const tiles = section.locator("[data-win]");
  await expect(tiles).toHaveCount(3);
  await expect(tiles.locator("h3")).toHaveText([
    "Google Solution Challenge 2024",
    "Hackathon IT Fair XIII",
    "Red Hat Certified System Administrator",
  ]);
  await expect(tiles.nth(0)).toContainText("Google for Developers · Apr 2024");
  await expect(tiles.nth(0)).toContainText("Led the team that built EduConnect.");
  await expect(tiles.nth(1)).toContainText("HIMATIF UIN Sunan Gunung Djati Bandung · Feb 2024");
  await expect(tiles.nth(2)).toContainText("Red Hat · Dec 2023");
  await expect(tiles.nth(2)).toContainText("Certification for running Linux servers.");
  await expect(page.locator("#awards h1")).toHaveCount(0);
});

test("the same dots are lit before and after the page's script runs", async ({ page, request }) => {
  const html = await (await request.get("/")).text();
  expect(html.match(/<i[^>]*data-dot/g)?.length).toBe(650);
  expect(html.match(/<i[^>]*data-lit/g)?.length).toBe(13);
  // The pattern can miss: nothing in the page is marked this way.
  expect(html.match(/<i[^>]*data-unlit/g)).toBeNull();
  // The server does not know the visitor's motion setting, so it leaves the button out.
  expect(html).not.toContain(">Replay<");
  expect(html).toContain("One dot per team. The 13 lit ones made the final cut.");

  const serverLit = [...html.matchAll(/<i([^>]*)data-dot[^>]*>/g)]
    .map((match, index) => (match[0].includes("data-lit") ? index : -1))
    .filter((index) => index >= 0);
  // The dots the rule picks, in page order.
  expect(serverLit).toEqual(litIndices(650, 13, 11).sort((a, b) => a - b));
  expect(serverLit).toContain(290);

  await page.goto("/");
  await expect(page.locator("#awards").getByRole("button", { name: "Replay" })).toBeVisible();
  const clientLit = await page
    .locator(dots)
    .evaluateAll((all) => all.map((dot, index) => (dot.hasAttribute("data-lit") ? index : -1)).filter((i) => i >= 0));
  expect(clientLit).toEqual(serverLit);
});

test("the lit dots are brass and the rest are dimmed", async ({ page }) => {
  await page.goto("/");
  const accent = await page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.background = "var(--color-accent)";
    document.body.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  });
  const styles = await page.locator(dots).evaluateAll((all) =>
    all.map((dot) => ({
      lit: dot.hasAttribute("data-lit"),
      colour: getComputedStyle(dot).backgroundColor,
      opacity: getComputedStyle(dot).opacity,
    })),
  );
  expect(styles.filter((s) => s.lit)).toHaveLength(13);
  expect(styles.filter((s) => !s.lit)).toHaveLength(637);
  expect(styles.filter((s) => s.lit).every((s) => s.colour === accent && s.opacity === "1")).toBe(true);
  expect(styles.filter((s) => !s.lit).every((s) => s.colour !== accent && s.opacity === "0.16")).toBe(true);
});

test("Replay starts from a full field and narrows it down again", async ({ page }) => {
  // Its own waits add up to about 25s of the default 30s, so on a busy machine
  // the test ran out of time while every check was still passing. Same checks,
  // more time.
  test.slow();
  await page.goto("/");
  const button = page.locator("#awards").getByRole("button", { name: "Replay" });
  await button.scrollIntoViewIfNeeded();
  // Let the replay that scrolling into view starts run out first.
  await expect.poll(() => bright(page), { timeout: 6000 }).toBe(13);
  await expectFullField(page, () => button.click());
  // The finalists start unlit like everyone else, and light up last.
  expect(await brass(page)).toBe(0);
  await expect.poll(() => bright(page), { timeout: 6000 }).toBe(13);
  await expect.poll(() => brass(page), { timeout: 3000 }).toBe(13);
  // A second press in the middle of a run starts over instead of breaking it.
  await button.click();
  await page.waitForTimeout(400);
  await expectFullField(page, () => button.click());
  await expect.poll(() => bright(page), { timeout: 6000 }).toBe(13);
  await expect(page.locator(lit)).toHaveCount(13);
});

// The cause of the old flake on "650 dots, 13 lit": a press that lands after
// the second frame has asked to narrow the field, but before React has drawn
// that, left the field full forever (0 lit). This makes that press happen on
// purpose: right after the nested frame callback that ends a run.
test("a press just as a run narrows the field still ends with 13 lit", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { pressAtNarrow: boolean; pressed: number };
    w.pressAtNarrow = false;
    w.pressed = 0;
    const original = window.requestAnimationFrame.bind(window);
    let depth = 0;
    window.requestAnimationFrame = (callback) => {
      const nested = depth > 0;
      return original((time) => {
        depth++;
        try {
          callback(time);
        } finally {
          depth--;
        }
        const field = document.querySelector("#awards [data-dots]");
        if (nested && w.pressAtNarrow && field?.getAttribute("data-phase") === "full") {
          w.pressAtNarrow = false;
          w.pressed++;
          [...document.querySelectorAll<HTMLButtonElement>("#awards button")]
            .find((button) => button.textContent === "Replay")
            ?.click();
        }
      });
    };
  });
  await page.goto("/");
  const button = page.locator("#awards").getByRole("button", { name: "Replay" });
  await button.scrollIntoViewIfNeeded();
  // Let the replay that scrolling into view starts run out first.
  await expect.poll(() => bright(page), { timeout: 6000 }).toBe(13);
  await page.evaluate(() => ((window as unknown as { pressAtNarrow: boolean }).pressAtNarrow = true));
  await button.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { pressed: number }).pressed)).toBe(1);
  await expect(page.locator("#awards [data-dots]")).toHaveAttribute("data-phase", "narrowed");
  await expect(page.locator(lit)).toHaveCount(13);
  await expect.poll(() => bright(page), { timeout: 6000 }).toBe(13);
});

test("the dots replay once when they first scroll into view", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#awards").getByRole("button", { name: "Replay" })).toBeAttached();
  // Out of view, nothing has run.
  expect(await bright(page)).toBe(13);
  await expectFullField(page, () => page.locator("#awards [data-dots]").scrollIntoViewIfNeeded(), 2000);
  await expect.poll(() => bright(page), { timeout: 6000 }).toBe(13);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.locator("#awards [data-dots]").scrollIntoViewIfNeeded();
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(100);
    expect(await bright(page)).toBe(13);
  }
});

for (const width of [390, 768, 1180, 1440]) {
  test(`awards fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.locator("#awards").scrollIntoViewIfNeeded();
    await expectNoHorizontalScroll(page);
    const overflow = await page.locator("#awards").evaluate((section) => {
      const limit = document.documentElement.clientWidth;
      return [...section.querySelectorAll("*")]
        .map((el) => el.getBoundingClientRect())
        .filter((box) => box.width > 0 && (box.left < 0 || box.right > limit + 0.5)).length;
    });
    expect(overflow).toBe(0);
  });
}

test("the tiles stand side by side on a desktop and stack on a phone", async ({ page }) => {
  const tops = () => page.locator("#awards [data-win]").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  expect(new Set(await tops()).size).toBe(1);
  // The big number sits beside the dots.
  const side = await page.locator("#awards [data-feature]").evaluate((feature) => {
    const result = feature.querySelector("[data-result]")!.getBoundingClientRect();
    const field = feature.querySelector("[data-dots]")!.getBoundingClientRect();
    return result.right <= field.left;
  });
  expect(side).toBe(true);

  await page.setViewportSize({ width: 390, height: 780 });
  expect(new Set(await tops()).size).toBe(3);
  const stacked = await page.locator("#awards [data-feature]").evaluate((feature) => {
    const result = feature.querySelector("[data-result]")!.getBoundingClientRect();
    const field = feature.querySelector("[data-dots]")!.getBoundingClientRect();
    return result.bottom <= field.top;
  });
  expect(stacked).toBe(true);
});

test("on a phone the Replay button is big enough for a thumb", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  const box = await page.locator("#awards").getByRole("button", { name: "Replay" }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 } });

  test("the Replay button is big enough for a thumb", async ({ page }) => {
    await page.goto("/");
    const box = await page.locator("#awards").getByRole("button", { name: "Replay" }).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });
});

test("on a desktop the card is the same height before and after the Replay button arrives", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("#awards").getByRole("button", { name: "Replay" })).toBeVisible();
  // The laid-out height, not the drawn box: without script the scroll reveal
  // still runs, and a card caught mid-tilt draws taller than it is.
  const height = (el: Element) => getComputedStyle(el).height;
  const withScript = await page.locator("#awards [data-feature]").evaluate(height);

  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const still = await context.newPage();
  await still.goto("/");
  await expect(still.locator("#awards button")).toHaveCount(0);
  // Without script the section is complete: the result is drawn, not waiting for a replay.
  await expect(still.locator(lit)).toHaveCount(13);
  const withoutScript = await still.locator("#awards [data-feature]").evaluate(height);
  await context.close();

  expect(withoutScript).toBe(withScript);
});
