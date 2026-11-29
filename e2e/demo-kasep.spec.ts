import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

// The plan's three tests, as written.

test("Kasep runs once on its own and shows recipes", async ({ page }) => {
  await page.goto("/#projects");
  await expect(page.locator("[data-status]")).toHaveText("Recipes", { timeout: 8000 });
  await expect(page.locator("[data-dish]")).toHaveText(["Telur dadar", "Nasi goreng", "Sambal tomat"]);
  await expect(page.locator('[data-step][data-state="done"]')).toHaveCount(3);
  await page.getByRole("button", { name: "Retake photo" }).click();
  await expect(page.locator("[data-status]")).toHaveText("Camera");
});
test("the board refuses a seventh ingredient and an empty photo", async ({ page }) => {
  await page.goto("/#projects");
  for (const n of ["Tofu", "Garlic", "Carrot"]) await page.getByRole("button", { name: n, exact: true }).click();
  await expect(page.getByText("The board fits six. Take one off first.")).toBeVisible();
  for (const n of ["Egg", "Rice", "Shallot", "Chili", "Tofu", "Garlic"]) await page.getByRole("button", { name: n, exact: true }).click();
  await expect(page.getByText("The board is empty. Pick an ingredient.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Take photo" })).toBeDisabled();
});
test("changing the board mid-scan cancels the scan for good", async ({ page }) => {
  await page.goto("/#projects");
  await expect(page.locator("[data-status]")).toHaveText("Scanning");
  await page.getByRole("button", { name: "Tofu", exact: true }).click();
  await expect(page.locator("[data-status]")).toHaveText("Camera");
  await page.waitForTimeout(3500);
  await expect(page.locator("[data-status]")).toHaveText("Camera");
  await expect(page.locator('[data-step][data-state="idle"]')).toHaveCount(3);
});

// Beyond the plan. Most of these stop the page's clock before it loads, so
// the demo's own timings can be walked through a millisecond at a time.

const demo = '#projects [data-demo="kasep"]';
const status = (page: Page) => page.locator(`${demo} [data-status]`);
const go = (page: Page) => page.locator(`${demo} [data-go]`);
const ingredient = (page: Page, name: string) => page.locator(`${demo} [data-pantry]`).getByRole("button", { name, exact: true });
const lines = (page: Page) => page.locator(`${demo} [data-step] p`);
const states = (page: Page) =>
  page.locator(`${demo} [data-step]`).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));
/** The names on the board, and which of them the scan has boxed. */
const board = (page: Page) =>
  page
    .locator(`${demo} [data-cell]`)
    .evaluateAll((els) => els.map((el) => `${el.textContent}${el.hasAttribute("data-found") ? " (found)" : ""}`));
const raw = (page: Page) => page.locator(`${demo} [data-raw]`).evaluate((el) => el.textContent);

const IDLE = ["Waiting for a photo.", "Nothing found yet.", "No recipes yet."];
const MOUNT_MS = 900;
const SEND_MS = 700;
const ITEM_MS = 330;
const SETTLE_MS = 450;
const MATCH_MS = 650;

async function hydrated(page: Page) {
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/** Opens the page with its timers stopped: only `page.clock.runFor` moves them. */
async function frozenHome(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.goto("/");
  await hydrated(page);
  await expect(status(page)).toHaveText("Camera");
}

/** Lets the automatic first run finish (four ingredients on the board). */
const finishFirstRun = (page: Page) => page.clock.runFor(MOUNT_MS + SEND_MS + 4 * ITEM_MS + SETTLE_MS + MATCH_MS);

test("the first run starts 900ms after the demo appears, not before", async ({ page }) => {
  await frozenHome(page);
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  await expect(lines(page)).toHaveText(IDLE);
  expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili"]);
  await expect(go(page)).toHaveText("Take photo");
  await expect(go(page)).toBeEnabled();

  await page.clock.runFor(MOUNT_MS - 1);
  await expect(status(page)).toHaveText("Camera");
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect(status(page)).toHaveText("Scanning");
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle"]);
});

test("a scan sends the photo, boxes one ingredient at a time, then matches recipes", async ({ page }) => {
  await frozenHome(page);
  await page.clock.runFor(MOUNT_MS);
  await expect(status(page)).toHaveText("Scanning");
  await expect(lines(page)).toHaveText(["Sending the photo...", IDLE[1], IDLE[2]]);
  await expect(go(page)).toHaveText("Looking...");
  await expect(go(page)).toBeDisabled();
  await expect(page.locator(`${demo} [data-board]`)).toHaveAttribute("data-busy", "");

  await page.clock.runFor(SEND_MS - 1);
  await expect(lines(page)).toHaveText(["Sending the photo...", IDLE[1], IDLE[2]]);
  await page.clock.runFor(1);
  await expect(lines(page)).toHaveText(["Photo received.", "Looking at the photo...", IDLE[2]]);
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili"]);

  await page.clock.runFor(ITEM_MS - 1);
  expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili"]);
  await page.clock.runFor(1);
  await expect.poll(() => board(page)).toEqual(["Egg (found)", "Rice", "Shallot", "Chili"]);
  await expect(lines(page).nth(1)).toHaveText("Egg");
  await page.clock.runFor(ITEM_MS);
  await expect.poll(() => board(page)).toEqual(["Egg (found)", "Rice (found)", "Shallot", "Chili"]);
  await expect(lines(page).nth(1)).toHaveText("Egg, Rice");
  await page.clock.runFor(2 * ITEM_MS);
  await expect.poll(() => board(page)).toEqual(["Egg (found)", "Rice (found)", "Shallot (found)", "Chili (found)"]);
  await expect(lines(page).nth(1)).toHaveText("Egg, Rice, Shallot, Chili");
  expect(await states(page)).toEqual(["done", "on", "idle"]);

  await page.clock.runFor(SETTLE_MS - 1);
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await page.clock.runFor(1);
  await expect(lines(page)).toHaveText(["Photo received.", "Found 4: Egg, Rice, Shallot, Chili", "Matching recipes..."]);
  expect(await states(page)).toEqual(["done", "done", "on"]);
  // The scan line stops once everything is found; the screen still says it is scanning.
  await expect(page.locator(`${demo} [data-board]`)).not.toHaveAttribute("data-busy", "");
  await expect(status(page)).toHaveText("Scanning");
  await expect(page.locator(`${demo} [data-dish]`)).toHaveCount(0);
  expect(await raw(page)).toBe("{}");

  await page.clock.runFor(MATCH_MS - 1);
  await expect(status(page)).toHaveText("Scanning");
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(status(page)).toHaveText("Recipes");
  await expect(lines(page)).toHaveText(["Photo received.", "Found 4: Egg, Rice, Shallot, Chili", "3 recipes matched."]);
  expect(await states(page)).toEqual(["done", "done", "done"]);
  await expect(go(page)).toHaveText("Retake photo");
  await expect(go(page)).toBeEnabled();
  await expect(page.locator(`${demo} [data-board]`)).toBeHidden();
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(1);
});

test("the recipes say what they use and what is still missing", async ({ page }) => {
  await frozenHome(page);
  await finishFirstRun(page);
  await expect(status(page)).toHaveText("Recipes");
  const results = page.locator(`${demo} [data-results]`);
  await expect(results.locator("[data-results-title]")).toHaveText("You can cook");
  // The list scrolls inside the screen when it is long, so the keyboard can reach it, by name.
  await expect(page.locator(demo).getByRole("group", { name: "You can cook" })).toHaveAttribute("tabindex", "0");
  expect(await results.evaluate((el) => getComputedStyle(el).overflowY)).toBe("auto");
  await expect(results.locator("[data-recipe]")).toHaveText([
    /^Telur dadar\s*Omelette with shallot and chili\s*Uses 3 of your ingredients$/,
    /^Nasi goreng\s*Fried rice with egg, shallot and chili\s*Uses 4 of your ingredients\s*Still needs garlic$/,
    /^Sambal tomat\s*Tomato and chili relish\s*Uses 2 of your ingredients\s*Still needs tomato$/,
  ]);
});

test("the block under the steps shows what the app receives, and is closed until asked for", async ({ page }) => {
  await frozenHome(page);
  const details = page.locator(`${demo} details`);
  await expect(details.locator("summary")).toHaveText("See what the app receives");
  expect(await details.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  expect(await raw(page)).toBe("{}");
  await finishFirstRun(page);
  await expect(status(page)).toHaveText("Recipes");
  expect(JSON.parse((await raw(page))!)).toEqual({
    ingredients: ["egg", "rice", "shallot", "chili"],
    recipes: [
      { name: "Telur dadar", uses: 3, missing: [] },
      { name: "Nasi goreng", uses: 4, missing: ["garlic"] },
      { name: "Sambal tomat", uses: 2, missing: ["tomato"] },
    ],
  });
  // Laid out over several lines, as data is read.
  expect(await raw(page)).toContain('\n  "ingredients": [\n    "egg",');
  await details.locator("summary").click();
  await expect(page.locator(`${demo} [data-raw]`)).toBeVisible();
  // The token's own stack, not the browser's default for <pre> (which is also a monospace).
  expect(await page.locator(`${demo} [data-raw]`).evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^ui-monospace,/);
});

test("Retake photo puts everything back: the board, the steps and the data", async ({ page }) => {
  await frozenHome(page);
  await finishFirstRun(page);
  await expect(status(page)).toHaveText("Recipes");
  await go(page).click();
  await expect(status(page)).toHaveText("Camera");
  await expect(go(page)).toHaveText("Take photo");
  await expect(lines(page)).toHaveText(IDLE);
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili"]);
  await expect(page.locator(`${demo} [data-board]`)).toBeVisible();
  await expect(page.locator(`${demo} [data-dish]`)).toHaveCount(0);
  expect(await raw(page)).toBe("{}");
  // Nothing starts by itself a second time.
  await page.clock.runFor(10_000);
  await expect(status(page)).toHaveText("Camera");
  // And the button takes a new photo.
  await go(page).click();
  await expect(status(page)).toHaveText("Scanning");
  await page.clock.runFor(SEND_MS + 4 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await expect(page.locator(`${demo} [data-dish]`)).toHaveCount(3);
});

// Review focus 1: one case per wait in the sequence. `after` is how far into
// the run (counted from the photo) the visitor changes the board.
const STAGES: [string, number][] = [
  ["while the photo is being sent", 300],
  ["between two ingredients", SEND_MS + ITEM_MS + 100],
  ["after the last ingredient is found", SEND_MS + 4 * ITEM_MS + 100],
  ["while recipes are being matched", SEND_MS + 4 * ITEM_MS + SETTLE_MS + 100],
];
for (const [when, after] of STAGES) {
  test(`changing the board ${when} leaves nothing of the old scan behind`, async ({ page }) => {
    await frozenHome(page);
    await page.clock.runFor(MOUNT_MS + after);
    await expect(status(page)).toHaveText("Scanning");
    await ingredient(page, "Tofu").click();
    await expect(status(page)).toHaveText("Camera");
    await expect(go(page)).toHaveText("Take photo");
    await expect(go(page)).toBeEnabled();
    const clean = async () => {
      await expect(status(page)).toHaveText("Camera");
      await expect(lines(page)).toHaveText(IDLE);
      expect(await states(page)).toEqual(["idle", "idle", "idle"]);
      expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili", "Tofu"]);
      await expect(page.locator(`${demo} [data-board]`)).not.toHaveAttribute("data-busy", "");
      await expect(page.locator(`${demo} [data-dish]`)).toHaveCount(0);
      await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(0);
      expect(await raw(page)).toBe("{}");
      await expect(go(page)).toHaveText("Take photo");
    };
    await clean();
    // Walk past every moment the old scan would have written something.
    for (let passed = 0; passed < 6000; passed += 50) await page.clock.runFor(50);
    await clean();
  });
}

test("a new photo after a cancelled scan runs on the new board only", async ({ page }) => {
  await frozenHome(page);
  await page.clock.runFor(MOUNT_MS + SEND_MS + ITEM_MS + 100);
  await expect.poll(() => board(page)).toEqual(["Egg (found)", "Rice", "Shallot", "Chili"]);
  await ingredient(page, "Egg").click();
  expect(await board(page)).toEqual(["Rice", "Shallot", "Chili"]);
  await go(page).click();
  await expect(status(page)).toHaveText("Scanning");
  // 230ms later the old scan would have boxed its second ingredient.
  await page.clock.runFor(230);
  expect(await board(page)).toEqual(["Rice", "Shallot", "Chili"]);
  await expect(lines(page)).toHaveText(["Sending the photo...", IDLE[1], IDLE[2]]);
  await page.clock.runFor(SEND_MS - 230 + 3 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await expect(lines(page)).toHaveText(["Photo received.", "Found 3: Rice, Shallot, Chili", "3 recipes matched."]);
  await expect(page.locator(`${demo} [data-dish]`)).toHaveText(["Telur dadar", "Sambal tomat", "Nasi goreng"]);
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(1);
});

test("changing the board after the recipes are shown goes back to the camera", async ({ page }) => {
  await frozenHome(page);
  await finishFirstRun(page);
  await expect(status(page)).toHaveText("Recipes");
  await ingredient(page, "Garlic").click();
  await expect(status(page)).toHaveText("Camera");
  expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili", "Garlic"]);
  await expect(lines(page)).toHaveText(IDLE);
  await expect(page.locator(`${demo} [data-dish]`)).toHaveCount(0);
  expect(await raw(page)).toBe("{}");
});

test("the visitor's own photo, taken before the first run, is not started over by it", async ({ page }) => {
  await frozenHome(page);
  await page.clock.runFor(400);
  await go(page).click();
  await expect(status(page)).toHaveText("Scanning");
  // The automatic run is due 500ms from now; the visitor's run is then 500ms in.
  await page.clock.runFor(SEND_MS);
  await expect(lines(page)).toHaveText(["Photo received.", "Looking at the photo...", IDLE[2]]);
  await page.clock.runFor(4 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(1);
});

test("a board changed before the first run is the one that gets scanned", async ({ page }) => {
  await frozenHome(page);
  await page.clock.runFor(400);
  await ingredient(page, "Rice").click();
  await ingredient(page, "Chili").click();
  await ingredient(page, "Tofu").click();
  expect(await board(page)).toEqual(["Egg", "Shallot", "Tofu"]);
  await page.clock.runFor(MOUNT_MS - 400 + SEND_MS + 3 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await expect(lines(page).nth(1)).toHaveText("Found 3: Egg, Shallot, Tofu");
  await expect(page.locator(`${demo} [data-dish]`)).toHaveText(["Telur dadar", "Tahu telur", "Perkedel kentang"]);
});

test("an empty board at the moment of the first run takes no photo", async ({ page }) => {
  await frozenHome(page);
  for (const name of ["Egg", "Rice", "Shallot", "Chili"]) await ingredient(page, name).click();
  await expect(page.locator(`${demo} [data-board]`)).toHaveText("The board is empty. Pick an ingredient.");
  // Dark brown on wood passes only as large text: at least 18.66px and bold.
  const words = await page.locator(`${demo} [data-board] p`).evaluate((el) => ({
    size: parseFloat(getComputedStyle(el).fontSize),
    weight: Number(getComputedStyle(el).fontWeight),
    color: getComputedStyle(el).color,
  }));
  expect(words.size).toBeGreaterThanOrEqual(18.66);
  expect(words.weight).toBeGreaterThanOrEqual(700);
  expect(words.color).toBe("rgb(44, 28, 8)");
  await expect(go(page)).toBeDisabled();
  await page.clock.runFor(10_000);
  await expect(status(page)).toHaveText("Camera");
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  // The disabled button does nothing when pressed anyway.
  await go(page).click({ force: true });
  await page.clock.runFor(10_000);
  await expect(status(page)).toHaveText("Camera");
  // One ingredient is enough to take a photo again.
  await ingredient(page, "Tofu").click();
  await expect(go(page)).toBeEnabled();
});

test("a board no recipe fits says so, and one match is counted in the singular", async ({ page }) => {
  await frozenHome(page);
  for (const name of ["Egg", "Shallot", "Chili", "Kangkung"]) await ingredient(page, name).click();
  expect(await board(page)).toEqual(["Rice", "Kangkung"]);
  await go(page).click();
  await page.clock.runFor(SEND_MS + 2 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await expect(lines(page)).toHaveText(["Photo received.", "Found 2: Rice, Kangkung", "No recipe uses two or more of these yet."]);
  const results = page.locator(`${demo} [data-results]`);
  await expect(results.locator("[data-results-title]")).toHaveText("Nothing to cook yet");
  await expect(results.locator("[data-recipe]")).toHaveText([
    /^Try another mix\s*Add egg, garlic or shallot\. Most recipes here use one of them\.$/,
  ]);
  // The advice is not a dish.
  await expect(page.locator(`${demo} [data-dish]`)).toHaveCount(0);
  expect(JSON.parse((await raw(page))!)).toEqual({ ingredients: ["rice", "kangkung"], recipes: [] });

  await ingredient(page, "Rice").click();
  await ingredient(page, "Garlic").click();
  await go(page).click();
  await page.clock.runFor(SEND_MS + 2 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(lines(page).nth(2)).toHaveText("1 recipe matched.");
  await expect(page.locator(`${demo} [data-dish]`)).toHaveText(["Tumis kangkung"]);
  await expect(results.locator("[data-recipe]")).toHaveText([
    /^Tumis kangkung\s*Stir-fried water spinach with garlic\s*Uses 2 of your ingredients\s*Still needs chili$/,
  ]);
});

test("the twelve ingredients are toggle buttons, and the note goes when the board changes", async ({ page }) => {
  await frozenHome(page);
  const buttons = page.locator(`${demo} [data-pantry] button`);
  await expect(buttons).toHaveText(["Egg", "Rice", "Tempe", "Tofu", "Chicken", "Kangkung", "Carrot", "Potato", "Tomato", "Chili", "Garlic", "Shallot"]);
  const pressed = () => buttons.evaluateAll((els) => els.filter((el) => el.getAttribute("aria-pressed") === "true").map((el) => el.textContent));
  expect(await pressed()).toEqual(["Egg", "Rice", "Chili", "Shallot"]);
  expect(await buttons.evaluateAll((els) => els.every((el) => el.querySelector("svg[aria-hidden='true']") !== null))).toBe(true);

  await ingredient(page, "Tofu").click();
  await ingredient(page, "Garlic").click();
  const note = page.locator(`${demo} [data-note]`);
  await expect(note).toHaveText("");
  await ingredient(page, "Carrot").click();
  await expect(note).toHaveText("The board fits six. Take one off first.");
  expect(await pressed()).toEqual(["Egg", "Rice", "Tofu", "Chili", "Garlic", "Shallot"]);
  expect(await board(page)).toEqual(["Egg", "Rice", "Shallot", "Chili", "Tofu", "Garlic"]);
  // Taking one off clears the note, and there is room again.
  await ingredient(page, "Egg").click();
  await expect(note).toHaveText("");
  await ingredient(page, "Carrot").click();
  await expect(note).toHaveText("");
  expect(await board(page)).toEqual(["Rice", "Shallot", "Chili", "Tofu", "Garlic", "Carrot"]);
});

test("a refused seventh ingredient does not stop a scan that is running", async ({ page }) => {
  await frozenHome(page);
  await ingredient(page, "Tofu").click();
  await ingredient(page, "Garlic").click();
  await page.clock.runFor(MOUNT_MS + 300);
  await expect(status(page)).toHaveText("Scanning");
  await ingredient(page, "Carrot").click();
  await expect(page.locator(`${demo} [data-note]`)).toHaveText("The board fits six. Take one off first.");
  await expect(status(page)).toHaveText("Scanning");
  await page.clock.runFor(SEND_MS + 6 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
});

test("the whole demo works from the keyboard, and focus stays on the photo button through a scan", async ({ page }) => {
  await frozenHome(page);
  await ingredient(page, "Tofu").focus();
  await page.keyboard.press("Space");
  await expect(ingredient(page, "Tofu")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(ingredient(page, "Tofu")).toHaveAttribute("aria-pressed", "false");
  expect(await ingredient(page, "Tofu").evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");

  await go(page).focus();
  expect(await go(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Scanning");
  await expect(go(page)).toBeFocused();
  // Pressing again while it looks does not start over.
  await page.clock.runFor(SEND_MS);
  await page.keyboard.press("Enter");
  await expect(lines(page).first()).toHaveText("Photo received.");
  await page.clock.runFor(4 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await expect(go(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Camera");
  await expect(go(page)).toBeFocused();
});

test("only a photo the visitor takes is reported, with the project it belongs to", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await frozenHome(page);
  await finishFirstRun(page);
  await expect(status(page)).toHaveText("Recipes");
  // Retake is not a run, and neither is picking an ingredient.
  await go(page).click();
  await expect(status(page)).toHaveText("Camera");
  await ingredient(page, "Tofu").click();
  expect(sent).toEqual([]);
  await go(page).click();
  await expect(status(page)).toHaveText("Scanning");
  await expect.poll(() => sent).toEqual([{ event: "demo_run", location: "kasep", path: "/" }]);
  // A press while it is looking takes no photo, so it reports none.
  await go(page).click({ force: true });
  await page.clock.runFor(SEND_MS + 5 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  await go(page).click();
  await expect(status(page)).toHaveText("Camera");
  expect(sent).toHaveLength(1);
});

test("the status is announced, and both views pass the accessibility check", async ({ page }) => {
  // The checker needs the page's timers, so this one runs in real time.
  await page.goto("/");
  await expect(status(page)).toHaveAttribute("role", "status");
  await expect(status(page)).toHaveText("Recipes", { timeout: 10_000 });
  const report = await new AxeBuilder({ page }).include(demo).analyze();
  expect(report.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(" ")}`)).toEqual([]);
  await go(page).click();
  await ingredient(page, "Tofu").click();
  await ingredient(page, "Garlic").click();
  await ingredient(page, "Carrot").click();
  const camera = await new AxeBuilder({ page }).include(demo).analyze();
  expect(camera.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(" ")}`)).toEqual([]);
});

test("the default board is in the page before any script runs", async ({ browser, request }) => {
  const html = (await (await request.get("/")).text()).replace(/<!-- -->/g, "");
  const start = html.indexOf('data-demo="kasep"');
  expect(start).toBeGreaterThan(-1);
  const panel = html.slice(start, html.indexOf('data-demo="arabicara"', start));
  expect(panel.match(/aria-pressed="true"/g) ?? []).toHaveLength(4);
  expect(panel.match(/aria-pressed="false"/g) ?? []).toHaveLength(8);
  expect(panel.match(/data-cell/g) ?? []).toHaveLength(4);
  expect(panel).toContain(">Take photo<");
  expect(panel).toContain(">Camera<");
  expect(panel).toContain("See what the app receives");
  // Control: nothing a run produces is there yet.
  expect(panel).not.toContain("data-dish");
  expect(panel).not.toContain("data-found");

  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator(`${demo} [data-status]`)).toHaveText("Camera");
  await expect(page.locator(`${demo} [data-cell]`)).toHaveCount(4);
  await expect(page.locator(`${demo} [data-sim]`)).toBeVisible();
  await context.close();
});

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the first run is finished at once, and nothing on the screen animates", async ({ page }) => {
    await frozenHome(page);
    // The clock is stopped and never moved on: nothing was waiting on it but a 0ms timer.
    await page.clock.runFor(0);
    await expect(status(page)).toHaveText("Recipes");
    expect(await states(page)).toEqual(["done", "done", "done"]);
    await expect(page.locator(`${demo} [data-dish]`)).toHaveText(["Telur dadar", "Nasi goreng", "Sambal tomat"]);
    expect(await page.locator(demo).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);

    await go(page).click();
    await expect(status(page)).toHaveText("Camera");
    await ingredient(page, "Tofu").click();
    await go(page).click();
    await expect(status(page)).toHaveText("Recipes");
    await expect(lines(page).nth(1)).toHaveText("Found 5: Egg, Rice, Shallot, Chili, Tofu");
    expect(await page.locator(demo).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await ingredient(page, "Tofu").evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  });
});

test("while it scans a green line sweeps the board, and the recipes rise in one after another", async ({ page }) => {
  await frozenHome(page);
  const names = () =>
    page.locator(demo).evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((animation) => "animationName" in animation)
        .map((animation) => (animation as CSSAnimation).animationName)
        .sort(),
    );
  expect(await names()).toEqual([]);
  await page.clock.runFor(MOUNT_MS);
  await expect(status(page)).toHaveText("Scanning");
  expect(await names()).toEqual(["kasep-sweep"]);
  // The line is decoration: it never takes a press and never leaves the board.
  const line = page.locator(`${demo} [data-scan]`);
  expect(await line.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
  expect(await page.locator(`${demo} [data-board]`).evaluate((el) => getComputedStyle(el).overflow)).toBe("hidden");
  await page.clock.runFor(SEND_MS + 4 * ITEM_MS + SETTLE_MS + MATCH_MS);
  await expect(status(page)).toHaveText("Recipes");
  const delays = await page
    .locator(`${demo} [data-recipe]`)
    .evaluateAll((els) => els.map((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDelay}`));
  expect(delays).toEqual(["kasep-rise 0s", "kasep-rise 0.09s", "kasep-rise 0.18s"]);
});

test("a found ingredient gets a green box with its name on it", async ({ page }) => {
  await frozenHome(page);
  const look = () =>
    page.locator(`${demo} [data-cell]`).evaluateAll((els) =>
      els.map((el) => `${getComputedStyle(el).borderTopColor} ${getComputedStyle(el.querySelector("span")!).opacity}`),
    );
  expect(await look()).toEqual(Array(4).fill("rgba(0, 0, 0, 0) 0"));
  await page.clock.runFor(MOUNT_MS + SEND_MS + ITEM_MS);
  await expect.poll(look).toEqual(["rgb(123, 214, 160) 1", ...Array(3).fill("rgba(0, 0, 0, 0) 0")]);
});

for (const width of [240, 390, 768, 1180, 1440]) {
  test(`a full board and its recipes fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await frozenHome(page);
    await ingredient(page, "Kangkung").click();
    await ingredient(page, "Chicken").click();
    await expectNoHorizontalScroll(page);
    const inside = async () =>
      page.locator(demo).evaluate((root) => {
        const limit = document.documentElement.clientWidth;
        const screen = root.querySelector("[data-device] > div")!.getBoundingClientRect();
        const wide = [...root.querySelectorAll<HTMLElement>("*")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => el.getBoundingClientRect().right > limit + 0.5 || el.getBoundingClientRect().left < -0.5)
          .map((el) => `${el.tagName}.${el.className}`);
        // Everything on the device's screen stays on it.
        const off = [...root.querySelectorAll<HTMLElement>("[data-device] [data-cell], [data-device] [data-go], [data-device] [data-recipe], [data-device] [data-status]")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.left < screen.left - 0.5 || box.right > screen.right + 0.5 || box.top < screen.top - 0.5 || box.bottom > screen.bottom + 0.5;
          })
          .map((el) => `${el.tagName} ${el.textContent}`);
        return { wide, off, screen: Math.round(screen.height) };
      });
    const camera = await inside();
    expect(camera.wide).toEqual([]);
    expect(camera.off).toEqual([]);
    expect(await page.locator(`${demo} [data-cell]`).count()).toBe(6);

    await page.clock.runFor(MOUNT_MS + SEND_MS + 6 * ITEM_MS + SETTLE_MS + MATCH_MS);
    await expect(status(page)).toHaveText("Recipes");
    await expectNoHorizontalScroll(page);
    const recipes = await inside();
    expect(recipes.wide).toEqual([]);
    // The screen is the same size whichever view it shows; a long list scrolls inside it.
    expect(recipes.screen).toBe(camera.screen);
    expect(await go(page).evaluate((el) => {
      const box = el.getBoundingClientRect();
      const screen = el.closest("[data-device]")!.getBoundingClientRect();
      return box.bottom <= screen.bottom && box.top >= screen.top;
    })).toBe(true);
  });
}

for (const width of [390, 1440]) {
  test(`every control of the demo is thumb-sized at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await frozenHome(page);
    const sizes = await page
      .locator(`${demo} [data-pantry] button, ${demo} [data-go], ${demo} summary`)
      .evaluateAll((els) => els.map((el) => Math.min(el.getBoundingClientRect().height, el.getBoundingClientRect().width)));
    expect(sizes).toHaveLength(14);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(44);
  });
}

test("the ingredients sit four to a row and the board two to a row", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await frozenHome(page);
  const columns = (selector: string) =>
    page.locator(`${demo} ${selector}`).evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().left))).size);
  expect(await columns("[data-pantry] button")).toBe(4);
  await ingredient(page, "Tofu").click();
  await ingredient(page, "Garlic").click();
  expect(await columns("[data-cell]")).toBe(2);
  // Six cells, none on top of another, all inside the board.
  const cells = await page.locator(`${demo} [data-cell]`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  const boardBox = (await page.locator(`${demo} [data-board]`).boundingBox())!;
  for (const [index, cell] of cells.entries()) {
    expect(cell.height).toBeGreaterThan(60);
    expect(cell.top).toBeGreaterThanOrEqual(boardBox.y);
    expect(cell.bottom).toBeLessThanOrEqual(boardBox.y + boardBox.height + 0.5);
    for (const other of cells.slice(index + 1)) {
      const apart = cell.right <= other.left + 0.5 || other.right <= cell.left + 0.5 || cell.bottom <= other.top + 0.5 || other.bottom <= cell.top + 0.5;
      expect(apart).toBe(true);
    }
  }
});

test("a picked ingredient is outlined in brass, and the photo button is the brass one", async ({ page }) => {
  await frozenHome(page);
  const border = (name: string) => ingredient(page, name).evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(await border("Egg")).toBe("rgb(217, 164, 65)");
  expect(await border("Tofu")).toBe("rgb(44, 61, 97)");
  expect(await go(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(217, 164, 65)");
  await finishFirstRun(page);
  await expect(go(page)).toHaveText("Retake photo");
  await expect.poll(() => go(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(217, 164, 65)");
});
