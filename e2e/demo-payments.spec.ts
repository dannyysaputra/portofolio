import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

const SLUG = "subscription-payments-payouts";
const demo = `#projects [data-demo="${SLUG}"]`;
const status = (page: Page) => page.locator(`${demo} [data-status]`);
const note = (page: Page) => page.locator(`${demo} [data-note]`);
const products = (page: Page) => page.locator(`${demo} [data-products] button`);
const product = (page: Page, name: string) => products(page).filter({ hasText: name });
const clear = (page: Page) => page.locator(`${demo} [data-clear]`);
const tiles = (page: Page) => page.locator(`${demo} [data-tile] b`);
const tileLabels = (page: Page) => page.locator(`${demo} [data-tile] span`);
const flashing = (page: Page) =>
  page.locator(`${demo} [data-tile]`).evaluateAll((els) => els.map((el) => el.hasAttribute("data-flash")));
const ledger = (page: Page) => page.locator(`${demo} [data-ledger] li`);
const ledgerRows = (page: Page) =>
  ledger(page).evaluateAll((els) =>
    els.map((el) => [el.getAttribute("data-kind"), ...[...el.querySelectorAll("span")].map((s) => s.textContent)]),
  );
const lines = (page: Page) => page.locator(`${demo} [data-step] p`);
const states = (page: Page) =>
  page.locator(`${demo} [data-step]`).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));
const locked = (page: Page) =>
  page
    .locator(`${demo} [data-products] button, ${demo} [data-clear]`)
    .evaluateAll((els) => els.map((el) => el.getAttribute("aria-disabled") === "true"));

/** The first purchase starts this long after the demo appears. */
const AUTO_MS = 700;
const CHECK_MS = 650;
const SUB_MS = 550;
const PAYOUT_MS = 750;
const ADMIN_MS = 550;
const RUN_MS = CHECK_MS + SUB_MS + PAYOUT_MS + ADMIN_MS;
const FLASH_MS = 900;

const IDLE_LINES = ["Waiting for a purchase.", "No subscription yet.", "No payout yet.", "Nothing new yet."];
const DONE = ["done", "done", "done", "done"];
const IDLE = ["idle", "idle", "idle", "idle"];

/** Opens the home page and waits until its script has taken over the tabs. */
async function home(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/** Opens a tab and waits for it: a click before the page's script is ready can be lost or arrive late. */
async function pick(page: Page, name: RegExp) {
  const tab = page.locator("#projects").getByRole("tab", { name });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
  }).toPass();
}

/** Opens the Payments tab and waits until its demo is on screen. */
async function openPayments(page: Page) {
  await pick(page, /^Payments & payouts/);
  await expect(products(page)).toHaveCount(3);
}

/**
 * Waits until nothing in the demo is mid-animation: a new ledger line fades in
 * over 0.35s (kasep-rise), and the accessibility check would read its colours
 * half-faded. Endless animations are left alone; none of them fades text.
 */
async function settled(page: Page) {
  await page.locator(demo).evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

/** Stops the page's timers before it loads; only `page.clock.runFor` moves them. Call before `home()`. */
async function stopClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
}

/** The demo open on a stopped clock, before its first purchase. */
async function frozen(page: Page) {
  await stopClock(page);
  await home(page);
  await openPayments(page);
}

/** The demo open on a stopped clock, with its first purchase finished. */
async function bought(page: Page) {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
}

// The plan's test, as written.

test("Payments buys by itself, locks the shop while it runs, and the ledger can be cleared", async ({ page }) => {
  await home(page);
  await openPayments(page);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"], { timeout: 6000 });
  await expect.poll(() => states(page)).toEqual(DONE);
  await product(page, "Lesson pack").click();
  for (const button of await products(page).all()) await expect(button).toBeDisabled();
  await expect(tiles(page)).toHaveText(["2", "1", "$29.40"]);
  await expect(lines(page).nth(1)).toHaveText("One-time purchase, so there is nothing to start.");
  await clear(page).click();
  await expect(tiles(page)).toHaveText(["0", "0", "$0.00"]);
  await expect(note(page)).toBeVisible();
  await expect(note(page)).toHaveText("Sample prices. In this sample 70% of each purchase is paid out.");
});

// Beyond the plan.

test("before the first purchase: three products, empty totals and an empty ledger", async ({ page }) => {
  await frozen(page);
  await expect(page.locator(`${demo} [data-products] button > span`)).toHaveText([
    "Monthly subscriptionRenews on its own",
    "Yearly subscriptionRenews on its own",
    "Lesson packOne-time purchase",
  ]);
  await expect(page.locator(`${demo} [data-products] button > b`)).toHaveText(["$12", "$96", "$30"]);
  await expect(page.locator(`${demo} .device-bar b`)).toHaveText("Admin");
  await expect(status(page)).toHaveText("Up to date");
  await expect(tiles(page)).toHaveText(["0", "0", "$0.00"]);
  await expect(tileLabels(page)).toHaveText(["Purchases", "Active subscriptions", "Paid out automatically"]);
  await expect(ledger(page)).toHaveCount(0);
  await expect(clear(page)).toHaveText("Clear the ledger");
  expect(await locked(page)).toEqual([false, false, false, false]);
  await expect(lines(page)).toHaveText(IDLE_LINES);
  expect(await states(page)).toEqual(IDLE);
  await expect(note(page)).toHaveText("Sample prices. In this sample 70% of each purchase is paid out.");
});

test("the first purchase starts 700ms after the demo appears, then takes 650, 550, 750 and 550ms, and the totals change only at the end", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS - 1);
  expect(await states(page)).toEqual(IDLE);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await expect(lines(page).first()).toHaveText("Checking the payment for: Monthly subscription");
  await expect(status(page)).toHaveText("Receiving");
  expect(await locked(page)).toEqual([true, true, true, true]);
  await expect(ledger(page)).toHaveCount(0);

  await page.clock.runFor(CHECK_MS - 1);
  expect(await states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  await expect(lines(page).nth(0)).toHaveText("Recorded: Monthly subscription, $12.");
  await expect(lines(page).nth(1)).toHaveText("Checking the subscription...");
  expect(await ledgerRows(page)).toEqual([["in", "Purchase: Monthly subscription", "+$12.00"]]);

  await page.clock.runFor(SUB_MS - 1);
  expect(await states(page)).toEqual(["done", "on", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "done", "on", "idle"]);
  await expect(lines(page).nth(1)).toHaveText("Active. It will renew on its own.");
  await expect(lines(page).nth(2)).toHaveText("Creating the payout through Wise...");
  expect(await ledgerRows(page)).toEqual([
    ["info", "Subscription started", "Active"],
    ["in", "Purchase: Monthly subscription", "+$12.00"],
  ]);

  await page.clock.runFor(PAYOUT_MS - 1);
  expect(await states(page)).toEqual(["done", "done", "on", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "on"]);
  await expect(lines(page).nth(2)).toHaveText("$8.40 sent. No manual transfer.");
  await expect(lines(page).nth(3)).toHaveText("Updating the admin numbers...");
  expect(await ledgerRows(page)).toEqual([
    ["out", "Payout sent through Wise", "-$8.40"],
    ["info", "Subscription started", "Active"],
    ["in", "Purchase: Monthly subscription", "+$12.00"],
  ]);
  // The money has moved, but the admin numbers have not caught up yet.
  await expect(tiles(page)).toHaveText(["0", "0", "$0.00"]);
  expect(await flashing(page)).toEqual([false, false, false]);

  await page.clock.runFor(ADMIN_MS - 1);
  await expect(tiles(page)).toHaveText(["0", "0", "$0.00"]);
  await page.clock.runFor(1);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
  await expect.poll(() => states(page)).toEqual(DONE);
  await expect(lines(page).nth(3)).toHaveText("The admin screen shows the new totals.");
  await expect(status(page)).toHaveText("Up to date");
  expect(await locked(page)).toEqual([false, false, false, false]);
  expect(await ledger(page).count()).toBe(3);
});

test("only the totals that changed light up, for 900ms", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect.poll(() => flashing(page)).toEqual([true, true, true]);
  await page.clock.runFor(FLASH_MS - 1);
  expect(await flashing(page)).toEqual([true, true, true]);
  await page.clock.runFor(1);
  await expect.poll(() => flashing(page)).toEqual([false, false, false]);
  // A one-time purchase starts no subscription, so that total stays dark.
  await product(page, "Lesson pack").click();
  await page.clock.runFor(RUN_MS);
  await expect(tiles(page)).toHaveText(["2", "1", "$29.40"]);
  await expect.poll(() => flashing(page)).toEqual([true, false, true]);
  await page.clock.runFor(FLASH_MS);
  await expect.poll(() => flashing(page)).toEqual([false, false, false]);
});

test("a total that lights up again stays lit for the full 900ms from then", async ({ page }) => {
  await bought(page);
  await page.clock.runFor(500);
  await clear(page).click();
  await expect.poll(() => flashing(page)).toEqual([true, true, true]);
  // The purchase's own 900ms are over now; clearing gave them 900ms of their own.
  await page.clock.runFor(FLASH_MS - 1);
  expect(await flashing(page)).toEqual([true, true, true]);
  await page.clock.runFor(1);
  await expect.poll(() => flashing(page)).toEqual([false, false, false]);
});

test("a one-time purchase writes no subscription line and says why", async ({ page }) => {
  await bought(page);
  await product(page, "Lesson pack").click();
  // A new purchase starts from clean steps: nothing of the last one's lines is left below.
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await expect(lines(page)).toHaveText(["Checking the payment for: Lesson pack", ...IDLE_LINES.slice(1)]);
  await page.clock.runFor(CHECK_MS + SUB_MS);
  await expect(lines(page).nth(1)).toHaveText("One-time purchase, so there is nothing to start.");
  await expect(lines(page).nth(0)).toHaveText("Recorded: Lesson pack, $30.");
  await page.clock.runFor(PAYOUT_MS + ADMIN_MS);
  await expect(lines(page)).toHaveText([
    "Recorded: Lesson pack, $30.",
    "One-time purchase, so there is nothing to start.",
    "$21.00 sent. No manual transfer.",
    "The admin screen shows the new totals.",
  ]);
  expect((await ledgerRows(page)).slice(0, 2)).toEqual([
    ["out", "Payout sent through Wise", "-$21.00"],
    ["in", "Purchase: Lesson pack", "+$30.00"],
  ]);
});

test("the ledger keeps the newest seven lines, also while a purchase is coming in", async ({ page }) => {
  await bought(page);
  await product(page, "Yearly subscription").click();
  await page.clock.runFor(RUN_MS);
  await expect(tiles(page)).toHaveText(["2", "2", "$75.60"]);
  expect(await ledger(page).count()).toBe(6);
  await product(page, "Lesson pack").click();
  await page.clock.runFor(CHECK_MS);
  // The purchase line goes on top; the oldest line drops off the bottom.
  await expect(ledger(page)).toHaveCount(7);
  expect((await ledgerRows(page))[0]).toEqual(["in", "Purchase: Lesson pack", "+$30.00"]);
  await page.clock.runFor(SUB_MS + PAYOUT_MS + ADMIN_MS);
  await expect(tiles(page)).toHaveText(["3", "2", "$96.60"]);
  expect(await ledgerRows(page)).toEqual([
    ["out", "Payout sent through Wise", "-$21.00"],
    ["in", "Purchase: Lesson pack", "+$30.00"],
    ["out", "Payout sent through Wise", "-$67.20"],
    ["info", "Subscription started", "Active"],
    ["in", "Purchase: Yearly subscription", "+$96.00"],
    ["out", "Payout sent through Wise", "-$8.40"],
    ["info", "Subscription started", "Active"],
  ]);
});

test("nothing can be bought or cleared while a purchase is going through", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + CHECK_MS);
  await product(page, "Yearly subscription").click({ force: true });
  await clear(page).click({ force: true });
  // Clearing mid-purchase does nothing: the steps and the line already in are left as they were.
  expect(await states(page)).toEqual(["done", "on", "idle", "idle"]);
  await expect(lines(page).nth(0)).toHaveText("Recorded: Monthly subscription, $12.");
  expect(await ledger(page).count()).toBe(1);
  await page.clock.runFor(SUB_MS);
  await product(page, "Lesson pack").click({ force: true });
  await page.clock.runFor(PAYOUT_MS + ADMIN_MS);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
  await expect.poll(() => states(page)).toEqual(DONE);
  await expect(lines(page).nth(0)).toHaveText("Recorded: Monthly subscription, $12.");
  await page.clock.runFor(10 * RUN_MS);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
  expect(await ledger(page).count()).toBe(3);
});

test("clearing empties the ledger and the totals and puts the steps back, and the next purchase counts from zero", async ({ page }) => {
  await bought(page);
  await page.clock.runFor(FLASH_MS);
  await clear(page).click();
  await expect(tiles(page)).toHaveText(["0", "0", "$0.00"]);
  await expect(ledger(page)).toHaveCount(0);
  expect(await states(page)).toEqual(IDLE);
  await expect(lines(page)).toHaveText(IDLE_LINES);
  await expect(status(page)).toHaveText("Up to date");
  // The totals that changed light up, as after a purchase.
  await expect.poll(() => flashing(page)).toEqual([true, true, true]);
  // Clearing is not a run: the teaser keeps its one glint.
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(1);
  await product(page, "Lesson pack").click();
  await page.clock.runFor(RUN_MS);
  await expect(tiles(page)).toHaveText(["1", "0", "$21.00"]);
  expect(await ledger(page).count()).toBe(2);
});

test("the visitor's own purchase, made before the first one, is not followed by it", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS - 300);
  await product(page, "Yearly subscription").click();
  await page.clock.runFor(10 * RUN_MS);
  await expect(tiles(page)).toHaveText(["1", "1", "$67.20"]);
  expect((await ledgerRows(page)).at(-1)).toEqual(["in", "Purchase: Yearly subscription", "+$96.00"]);
});

test("the story teaser glints once a purchase has gone through, not before", async ({ page }) => {
  await frozen(page);
  const glint = page.locator(`${demo} [data-glint]`);
  await page.clock.runFor(AUTO_MS + RUN_MS - 1);
  await expect(glint).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(glint).toHaveCount(1);
  await expect(page.locator(`${demo} [data-pinged]`)).toHaveCount(1);
});

test("only a purchase the visitor makes is reported, with the project it belongs to", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await bought(page);
  // The purchase the demo made by itself, and clearing, are not runs.
  await clear(page).click();
  expect(sent).toEqual([]);
  await expect(clear(page)).not.toHaveAttribute("data-track", /.*/);
  for (const button of await products(page).all()) {
    await expect(button).toHaveAttribute("data-track", "demo_run");
    await expect(button).toHaveAttribute("data-track-location", SLUG);
  }
  await product(page, "Monthly subscription").click();
  await expect.poll(() => sent).toEqual([{ event: "demo_run", location: SLUG, path: "/" }]);
  // Not while it runs.
  await expect(product(page, "Lesson pack")).not.toHaveAttribute("data-track", /.*/);
  await product(page, "Lesson pack").click({ force: true });
  await page.clock.runFor(RUN_MS);
  await expect(product(page, "Lesson pack")).toHaveAttribute("data-track", "demo_run");
  expect(sent).toHaveLength(1);
});

test("the whole demo works from the keyboard, and focus stays on the product through a purchase", async ({ page }) => {
  await bought(page);
  const yearly = product(page, "Yearly subscription");
  // Reached with the Tab key, as a keyboard user would: a focus ring follows keyboard focus.
  await product(page, "Monthly subscription").focus();
  await page.keyboard.press("Tab");
  await expect(yearly).toBeFocused();
  expect(await yearly.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Receiving");
  await expect(yearly).toBeFocused();
  await page.clock.runFor(RUN_MS);
  await expect(tiles(page)).toHaveText(["2", "2", "$75.60"]);
  await expect(yearly).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(product(page, "Lesson pack")).toBeFocused();
  await page.keyboard.press("Space");
  await page.clock.runFor(RUN_MS);
  await expect(tiles(page)).toHaveText(["3", "2", "$96.60"]);
  await clear(page).focus();
  expect(await clear(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(tiles(page)).toHaveText(["0", "0", "$0.00"]);
});

test("the status is announced, and the demo passes the accessibility check before and after a purchase", async ({ page }) => {
  // The checker needs the page's timers, so this one runs in real time.
  await home(page);
  await openPayments(page);
  await expect(status(page)).toHaveAttribute("role", "status");
  await settled(page);
  const before = await new AxeBuilder({ page }).include(demo).analyze();
  expect(before.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"], { timeout: 6000 });
  await product(page, "Yearly subscription").click();
  await expect(tiles(page)).toHaveText(["2", "2", "$75.60"], { timeout: 6000 });
  await settled(page);
  const after = await new AxeBuilder({ page }).include(demo).analyze();
  expect(after.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
});

test("a purchase keeps going while another tab is open", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + CHECK_MS);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  await pick(page, /^Kasep/);
  await expect(page.locator(demo)).toBeHidden();
  await page.clock.runFor(SUB_MS + PAYOUT_MS + ADMIN_MS);
  await pick(page, /^Payments & payouts/);
  await expect.poll(() => states(page)).toEqual(DONE);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
});

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the first purchase is finished at once, and nothing moves", async ({ page }) => {
    await frozen(page);
    // The clock is stopped: nothing was waiting on it but a 0ms timer.
    await page.clock.runFor(0);
    await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
    expect(await states(page)).toEqual(DONE);
    expect(await ledger(page).count()).toBe(3);
    expect(await page.locator(`${demo} .device-screen`).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await page.locator(`${demo} [data-tile]`).first().evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    expect(await page.locator(`${demo} [data-step]`).first().evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    await product(page, "Lesson pack").click();
    await expect(tiles(page)).toHaveText(["2", "1", "$29.40"]);
  });
});

test("each ledger line rises in when motion is allowed", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + CHECK_MS);
  await expect(ledger(page)).toHaveCount(1);
  const animation = await ledger(page).first().evaluate((el) => {
    const style = getComputedStyle(el);
    return [style.animationName, style.animationDuration];
  });
  expect(animation).toEqual(["kasep-rise", "0.35s"]);
  // A line that is already there does not rise again when the purchase is booked.
  await ledger(page).first().evaluate((el) => el.setAttribute("data-same", "yes"));
  await page.clock.runFor(SUB_MS + PAYOUT_MS + ADMIN_MS);
  await expect(tiles(page)).toHaveText(["1", "1", "$8.40"]);
  await expect(ledger(page).last()).toHaveAttribute("data-same", "yes");
});

test("the look: money in is green, money out is brass, prices are brass, a lit total has a green edge", async ({ page }) => {
  await bought(page);
  const amount = (k: number) => ledger(page).nth(k).locator("span").last().evaluate((el) => getComputedStyle(el).color);
  expect(await amount(0)).toBe("rgb(217, 164, 65)");
  expect(await amount(1)).toBe("rgb(163, 179, 207)");
  expect(await amount(2)).toBe("rgb(123, 214, 160)");
  const price = page.locator(`${demo} [data-products] button > b`).first();
  expect(await price.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(217, 164, 65)");
  expect(await price.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Bricolage");
  expect(await tiles(page).first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Bricolage");
  // The edge fades over 0.4s of real time, so ask until it has settled.
  const edge = () => page.locator(`${demo} [data-tile]`).evaluateAll((els) => els.map((el) => getComputedStyle(el).borderTopColor));
  await expect.poll(edge).toEqual(Array(3).fill("rgb(123, 214, 160)"));
  await page.clock.runFor(FLASH_MS);
  await expect.poll(edge).toEqual(Array(3).fill("rgb(44, 61, 97)"));
  // The three totals sit side by side, the products stack 8px apart.
  const tops = await page.locator(`${demo} [data-tile]`).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  const gaps = await products(page).evaluateAll((els) =>
    els.slice(1).map((el, k) => Math.round(el.getBoundingClientRect().top - els[k].getBoundingClientRect().bottom)),
  );
  expect(gaps).toEqual([8, 8]);
  // A product's price sits at the right of its name.
  const place = await products(page).first().evaluate((row) => {
    const name = row.querySelector("span")!.getBoundingClientRect();
    const price = row.querySelector("b")!.getBoundingClientRect();
    return { sameRow: price.top < name.bottom && price.bottom > name.top, right: price.left > name.right };
  });
  expect(place).toEqual({ sameRow: true, right: true });
  // A ledger line's text sits at its left edge and its amount at its right, inside 10px of padding.
  const edges = await ledger(page).evaluateAll((rows) =>
    rows.map((row) => {
      const box = row.getBoundingClientRect();
      const [text, amount] = [...row.querySelectorAll("span")].map((s) => s.getBoundingClientRect());
      return [Math.round(text.left - box.left), Math.round(box.right - amount.right)];
    }),
  );
  expect(edges).toEqual(Array(3).fill([10, 10]));
  // A total's edge fades rather than snaps when motion is allowed.
  expect(await page.locator(`${demo} [data-tile]`).first().evaluate((el) => [getComputedStyle(el).transitionProperty, getComputedStyle(el).transitionDuration])).toEqual([
    "border-color",
    "0.4s",
  ]);
  // Clear the ledger is the quieter button: an outline, not brass.
  expect(await clear(page).evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color, getComputedStyle(el).borderTopColor])).toEqual([
    "rgba(0, 0, 0, 0)",
    "rgb(241, 234, 217)",
    "rgb(44, 61, 97)",
  ]);
  // A locked product is dimmed.
  expect(await products(page).first().evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await product(page, "Lesson pack").click();
  await expect.poll(() => products(page).first().evaluate((el) => getComputedStyle(el).opacity)).toBe("0.55");
  expect(await clear(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("0.55");
});

test("a step that is running is brass and a finished one is green", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + CHECK_MS);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  // The colours fade over 200ms of real time, so ask until they have settled.
  const look = () =>
    page.locator(`${demo} [data-step]`).evaluateAll((els) =>
      els.map((el) => `${getComputedStyle(el).borderTopColor} / ${getComputedStyle(el, "::before").backgroundColor}`),
    );
  const brass = "rgb(217, 164, 65)";
  const line = "rgb(44, 61, 97)";
  await expect.poll(look).toEqual([
    expect.stringMatching(/ \/ rgb\(123, 214, 160\)$/),
    `${brass} / ${brass}`,
    `${line} / rgb(29, 47, 82)`,
    `${line} / rgb(29, 47, 82)`,
  ]);
  expect((await look())[0]).not.toContain(line);
});

for (const width of [390, 768, 1180, 1440]) {
  test(`fits at ${width}px: no sideways scroll, a full ledger and the button stay on the screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await frozen(page);
    const check = async () => {
      await expectNoHorizontalScroll(page);
      return page.locator(demo).evaluate((root) => {
        const limit = document.documentElement.clientWidth;
        const screen = root.querySelector("[data-device] > div")!.getBoundingClientRect();
        const wide = [...root.querySelectorAll<HTMLElement>("*")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => el.getBoundingClientRect().right > limit + 0.5 || el.getBoundingClientRect().left < -0.5)
          .map((el) => `${el.tagName}.${el.className}`);
        const off = [...root.querySelectorAll<HTMLElement>("[data-device] [data-tile], [data-device] [data-ledger] li, [data-device] [data-ledger] span, [data-device] [data-clear], [data-device] [data-status]")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.left < screen.left - 0.5 || box.right > screen.right + 0.5 || box.top < screen.top - 0.5 || box.bottom > screen.bottom + 0.5;
          })
          .map((el) => `${el.tagName} ${el.textContent}`);
        // A ledger line's words and its amount never overlap; nor do a product's name and price.
        const clash = [...root.querySelectorAll<HTMLElement>("[data-ledger] li, [data-products] button")]
          .filter((row) => {
            const [a, b] = [...row.children].map((el) => el.getBoundingClientRect());
            return a.right > b.left + 0.5 && a.bottom > b.top + 0.5 && b.bottom > a.top + 0.5;
          })
          .map((row) => row.textContent);
        return { wide, off, clash };
      });
    };
    expect(await check()).toEqual({ wide: [], off: [], clash: [] });
    await page.clock.runFor(AUTO_MS + RUN_MS);
    for (const name of ["Yearly subscription", "Lesson pack"]) {
      await product(page, name).click();
      await page.clock.runFor(RUN_MS);
    }
    await expect(tiles(page)).toHaveText(["3", "2", "$96.60"]);
    await expect(ledger(page)).toHaveCount(7);
    expect(await check()).toEqual({ wide: [], off: [], clash: [] });
    // The products are thumb-sized everywhere.
    for (const h of await products(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
      expect(h).toBeGreaterThanOrEqual(44);
    }
    expect(await clear(page).evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  });
}

test("the home page serves the payments example before hydration", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/");
  await expect(products(page)).toHaveCount(3);
  await expect(ledger(page)).toHaveCount(0);
  await expect(page.locator(`${demo} [data-sim]`)).toBeVisible();
  await expect(page.locator(`${demo} [data-story-link]`)).toHaveAttribute("href", `/projects/${SLUG}`);
  await page.close();
});

test("a webhook replay cannot send a second payout and uncertain retries are blocked", async ({ page }) => {
  await home(page, "/#demo-lead-discovery-automation");
  await expect(page.getByRole("tab", { selected: true })).toContainText("Lead discovery");
  await page.getByRole("link", { name: /Try the payout exercise/ }).click();
  const lab = page.locator(".payout-lab");
  await expect(lab.locator("summary")).toBeInViewport();
  const button = (name: string) => lab.getByRole("button", { name, exact: true });
  await button("Lose response").click();
  await expect(button("Retry")).toBeDisabled();
  await button("Replay webhook").click();
  await expect(lab.locator("dd")).toHaveText(["2", "1", "?"]);
  await button("Check provider").click();
  await expect(lab.locator("dd")).toHaveText(["2", "1", "1"]);
  await expect(button("Retry")).toBeDisabled();
  await button("Reset").click();
  await button("Lose request").click();
  await expect(button("Retry")).toBeDisabled();
  await button("Check provider").click();
  await button("Retry").click();
  await button("Replay webhook").click();
  await expect(lab.locator("dd")).toHaveText(["2", "2", "1"]);
  await expect(button("Retry")).toBeDisabled();
  await button("Buy the same item again").click();
  await expect(lab).toContainText("Order 043 · Event 818");
  await expect(lab.locator("dd")).toHaveText(["3", "3", "2"]);
});
