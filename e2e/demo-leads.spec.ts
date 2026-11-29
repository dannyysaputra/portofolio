import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

const SLUG = "lead-discovery-automation";
const demo = `#projects [data-demo="${SLUG}"]`;
const status = (page: Page) => page.locator(`${demo} [data-status]`);
const go = (page: Page) => page.locator(`${demo} [data-go]`);
const note = (page: Page) => page.locator(`${demo} [data-note]`);
const companies = (page: Page) => page.locator(`${demo} [data-companies] button`);
const company = (page: Page, name: string) => companies(page).filter({ hasText: name });
const companyStatus = (page: Page) => page.locator(`${demo} [data-companies] [data-company-status]`);
const briefs = (page: Page) => page.locator(`${demo} [data-brief]`);
const briefNames = (page: Page) => page.locator(`${demo} [data-brief] > b`);
const blank = (page: Page) => page.locator(`${demo} [data-blank]`);
const decide = (page: Page, index: number, choice: "yes" | "no") =>
  briefs(page).nth(index).locator(`[data-decision="${choice}"]`);
const lines = (page: Page) => page.locator(`${demo} [data-step] p`);
const states = (page: Page) =>
  page.locator(`${demo} [data-step]`).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));
const pressed = (page: Page) => companies(page).evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed")));
const decisions = (page: Page) =>
  briefs(page).evaluateAll((els) =>
    els.map((el) =>
      [...el.querySelectorAll("[data-decision]")]
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => b.getAttribute("data-decision"))
        .join(""),
    ),
  );

const NAMES = ["Coffee roaster", "Dental clinic group", "Same-day courier", "Tutoring centre", "Batik workshop"];

/** The first run starts this long after the demo appears. */
const AUTO_MS = 700;
const COLLECT_MS = 600;
/** Per company: reading about it, then writing its brief. */
const READ_MS = 520;
const WRITE_MS = 420;
const RUN_MS = COLLECT_MS + 5 * (READ_MS + WRITE_MS);

const IDLE_LINES = ["Waiting to start.", "Nothing gathered yet.", "No briefs yet.", "Waiting for briefs."];
const DONE_LINES = [
  "5 companies collected.",
  "Public information gathered for 5.",
  "5 briefs written in the same format.",
  "Your turn: mark each brief as contact or skip.",
];

/** Opens the home page and waits until its script has taken over the tabs. */
async function home(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/** Opens the Lead discovery tab and waits until its demo (loaded on demand) is on screen. */
async function openLeads(page: Page) {
  const tab = page.locator("#projects").getByRole("tab", { name: /^Lead discovery/ });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
  }).toPass();
  await expect(companies(page)).toHaveCount(5);
}

/** Stops the page's timers before it loads; only `page.clock.runFor` moves them. Call before `home()`. */
async function stopClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
}

/** The demo open on a stopped clock, before its first run. */
async function frozen(page: Page) {
  await stopClock(page);
  await home(page);
  await openLeads(page);
}

/** The demo open on a stopped clock, with its first run finished. */
async function researched(page: Page) {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("5 of 5 done");
  await expect(briefs(page)).toHaveCount(5);
}

// The plan's test, as written.

test("Lead discovery researches by itself, waits for the review, and starts over when the list changes", async ({ page }) => {
  await home(page);
  await openLeads(page);
  await expect(briefs(page)).toHaveCount(5, { timeout: 9000 });
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "on"]);
  await expect(lines(page).nth(3)).toHaveText("Your turn: mark each brief as contact or skip.");
  await decide(page, 0, "yes").click();
  await decide(page, 1, "yes").click();
  await decide(page, 2, "no").click();
  await decide(page, 3, "no").click();
  await decide(page, 4, "no").click();
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "done"]);
  await expect(lines(page).nth(3)).toHaveText("All 5 reviewed: 2 to contact, 3 skipped.");
  await company(page, "Same-day courier").click();
  await expect(status(page)).toHaveText("4 to look up");
  await expect(company(page, "Same-day courier").locator("[data-company-status]")).toHaveText("Left out");
  for (const name of ["Coffee roaster", "Dental clinic group", "Tutoring centre", "Batik workshop"]) await company(page, name).click();
  await expect(go(page)).toBeDisabled();
  await expect(note(page)).toHaveText("Keep at least one company in.");
});

// Beyond the plan.

test("before the first run: five companies in, all waiting, and no briefs yet", async ({ page }) => {
  await frozen(page);
  expect(await pressed(page)).toEqual(["true", "true", "true", "true", "true"]);
  await expect(page.locator(`${demo} [data-companies] button > span`)).toHaveText(NAMES);
  await expect(companyStatus(page)).toHaveText(Array(5).fill("Waiting"));
  await expect(page.locator(`${demo} .device-bar b`)).toHaveText("Research briefs");
  await expect(status(page)).toHaveText("5 to look up");
  await expect(blank(page)).toHaveText("No briefs yet. Run the research to fill this list.");
  await expect(briefs(page)).toHaveCount(0);
  await expect(go(page)).toHaveText("Run research");
  await expect(go(page)).toBeEnabled();
  await expect(lines(page)).toHaveText(IDLE_LINES);
  expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
  await expect(note(page)).toHaveText("");
});

test("the first run starts 700ms after the demo appears, then takes 600ms to collect and 520 + 420ms per company", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS - 1);
  expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await expect(lines(page).first()).toHaveText("Collecting the list...");
  await expect(go(page)).toHaveText("Researching...");
  await expect(go(page)).toBeDisabled();
  // The list empties: the briefs are on their way.
  await expect(blank(page)).toHaveCount(0);
  await expect(briefs(page)).toHaveCount(0);
  await expect(status(page)).toHaveText("5 to look up");

  await page.clock.runFor(COLLECT_MS - 1);
  expect(await states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  await expect(lines(page).nth(0)).toHaveText("5 companies collected.");

  for (let k = 0; k < 5; k++) {
    await expect(lines(page).nth(1)).toHaveText(`Reading about: ${NAMES[k]}`);
    await expect(companyStatus(page).nth(k)).toHaveText("Reading...");
    await expect(companyStatus(page)).toHaveText([...Array(k).fill("Done"), "Reading...", ...Array(4 - k).fill("Waiting")]);
    await page.clock.runFor(READ_MS - 1);
    await expect(lines(page).nth(2)).toHaveText(k === 0 ? "No briefs yet." : `Writing brief ${k} of 5...`);
    await page.clock.runFor(1);
    await expect(lines(page).nth(2)).toHaveText(`Writing brief ${k + 1} of 5...`);
    // Still the same company while its brief is written.
    await expect(companyStatus(page).nth(k)).toHaveText("Reading...");
    await expect(briefs(page)).toHaveCount(k);
    await page.clock.runFor(WRITE_MS - 1);
    await expect(briefs(page)).toHaveCount(k);
    await page.clock.runFor(1);
    await expect(briefs(page)).toHaveCount(k + 1);
    await expect(briefNames(page).nth(k)).toHaveText(NAMES[k]);
    await expect(companyStatus(page).nth(k)).toHaveText("Done");
    await expect(status(page)).toHaveText(`${k + 1} of 5 done`);
  }
  expect(await states(page)).toEqual(["done", "done", "done", "on"]);
  await expect(lines(page)).toHaveText(DONE_LINES);
  await expect(go(page)).toHaveText("Run again");
  await expect(go(page)).toBeEnabled();
  await expect(companyStatus(page)).toHaveText(Array(5).fill("Done"));
});

test("every brief is written the same way: what the company does and what is worth knowing", async ({ page }) => {
  await researched(page);
  await expect(briefNames(page)).toHaveText(NAMES);
  await expect(briefs(page).first().locator("dt")).toHaveText(["What they do", "Worth knowing"]);
  await expect(page.locator(`${demo} [data-brief] dd`)).toHaveText([
    "Roasts coffee and sells beans online and to cafes.",
    "Takes orders by chat and answers slowly at busy hours.",
    "Runs three clinics with booking by phone and chat.",
    "Sends appointment reminders by hand.",
    "Delivers parcels inside the city for online shops.",
    "Types delivery updates to customers manually.",
    "Runs after-school classes for high-school students.",
    "Keeps schedules and invoices in spreadsheets.",
    "Makes handmade batik and sells it to retailers.",
    "Small team that sells mostly offline.",
  ]);
  // Each brief has its own pair of buttons, named after its company for a screen reader.
  for (let k = 0; k < 5; k++) {
    const group = briefs(page).nth(k).getByRole("group", { name: NAMES[k] });
    await expect(group.getByRole("button")).toHaveText(["Contact", "Skip"]);
  }
  expect(await decisions(page)).toEqual(["", "", "", "", ""]);
});

test("a decision can be changed or taken back, and the last step follows the count", async ({ page }) => {
  await researched(page);
  await decide(page, 2, "yes").click();
  expect(await decisions(page)).toEqual(["", "", "yes", "", ""]);
  await expect(lines(page).nth(3)).toHaveText("1 of 5 reviewed.");
  // Contact then Skip: one decision, not two.
  await decide(page, 2, "no").click();
  expect(await decisions(page)).toEqual(["", "", "no", "", ""]);
  await expect(lines(page).nth(3)).toHaveText("1 of 5 reviewed.");
  // Pressing it again takes it back.
  await decide(page, 2, "no").click();
  expect(await decisions(page)).toEqual(["", "", "", "", ""]);
  await expect(lines(page).nth(3)).toHaveText("0 of 5 reviewed.");
  expect(await states(page)).toEqual(["done", "done", "done", "on"]);

  for (let k = 0; k < 5; k++) await decide(page, k, k % 2 ? "no" : "yes").click();
  await expect(lines(page).nth(3)).toHaveText("All 5 reviewed: 3 to contact, 2 skipped.");
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "done"]);
  // Taking one back after the end reopens the review.
  await decide(page, 4, "yes").click();
  await expect(lines(page).nth(3)).toHaveText("4 of 5 reviewed.");
  await expect.poll(() => states(page)).toEqual(["done", "done", "done", "on"]);
  // The rest of the run is untouched by the review.
  await expect(lines(page).nth(2)).toHaveText("5 briefs written in the same format.");
  await expect(status(page)).toHaveText("5 of 5 done");
});

const stages: [string, number][] = [
  ["while it collects the list", 300],
  ["while it reads about the second company", COLLECT_MS + READ_MS + WRITE_MS + 100],
  ["while it writes the third brief", COLLECT_MS + 2 * (READ_MS + WRITE_MS) + READ_MS + 100],
  ["just after the last brief", RUN_MS - WRITE_MS + 10],
];
for (const [when, at] of stages) {
  test(`leaving a company out ${when} ends the run for good`, async ({ page }) => {
    await frozen(page);
    await page.clock.runFor(AUTO_MS + at);
    await company(page, "Tutoring centre").click();
    // Read at once: a cancelled wait ends straight away, so a run that does not check would write now.
    await expect(status(page)).toHaveText("4 to look up");
    await expect(briefs(page)).toHaveCount(0);
    await expect(blank(page)).toBeVisible();
    await expect(companyStatus(page)).toHaveText(["Waiting", "Waiting", "Waiting", "Left out", "Waiting"]);
    await expect(lines(page)).toHaveText(IDLE_LINES);
    expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
    await expect(go(page)).toHaveText("Run research");
    await expect(go(page)).toBeEnabled();
    await expect(company(page, "Tutoring centre")).toHaveAttribute("aria-pressed", "false");
    // Long after the old run would have ended, nothing of it has turned up.
    await page.clock.runFor(RUN_MS * 2);
    await expect(status(page)).toHaveText("4 to look up");
    await expect(briefs(page)).toHaveCount(0);
    await expect(companyStatus(page)).toHaveText(["Waiting", "Waiting", "Waiting", "Left out", "Waiting"]);
    expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
    await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(0);
  });
}

test("changing the list during the review clears the briefs and the decisions", async ({ page }) => {
  await researched(page);
  await decide(page, 0, "yes").click();
  await decide(page, 1, "no").click();
  await company(page, "Coffee roaster").click();
  await expect(briefs(page)).toHaveCount(0);
  await expect(lines(page)).toHaveText(IDLE_LINES);
  await company(page, "Coffee roaster").click();
  await go(page).click();
  await page.clock.runFor(RUN_MS);
  await expect(briefs(page)).toHaveCount(5);
  expect(await decisions(page)).toEqual(["", "", "", "", ""]);
  await expect(lines(page).nth(3)).toHaveText("Your turn: mark each brief as contact or skip.");
});

test("a run after leaving companies out looks up only the ones still in, in list order", async ({ page }) => {
  await frozen(page);
  await company(page, "Dental clinic group").click();
  await company(page, "Batik workshop").click();
  await expect(status(page)).toHaveText("3 to look up");
  await page.clock.runFor(AUTO_MS + COLLECT_MS);
  await expect(lines(page).nth(0)).toHaveText("3 companies collected.");
  await expect(lines(page).nth(1)).toHaveText("Reading about: Coffee roaster");
  await page.clock.runFor(READ_MS);
  await expect(lines(page).nth(2)).toHaveText("Writing brief 1 of 3...");
  await page.clock.runFor(WRITE_MS);
  await expect(status(page)).toHaveText("1 of 3 done");
  await expect(lines(page).nth(1)).toHaveText("Reading about: Same-day courier");
  await expect(companyStatus(page)).toHaveText(["Done", "Left out", "Reading...", "Waiting", "Left out"]);
  await page.clock.runFor(2 * (READ_MS + WRITE_MS));
  await expect(briefNames(page)).toHaveText(["Coffee roaster", "Same-day courier", "Tutoring centre"]);
  await expect(status(page)).toHaveText("3 of 3 done");
  await expect(companyStatus(page)).toHaveText(["Done", "Left out", "Done", "Done", "Left out"]);
  await expect(lines(page)).toHaveText([
    "3 companies collected.",
    "Public information gathered for 3.",
    "3 briefs written in the same format.",
    "Your turn: mark each brief as contact or skip.",
  ]);
  for (let k = 0; k < 3; k++) await decide(page, k, "no").click();
  await expect(lines(page).nth(3)).toHaveText("All 3 reviewed: 0 to contact, 3 skipped.");
});

test("one company is counted in the singular", async ({ page }) => {
  await frozen(page);
  for (const name of NAMES.slice(1)) await company(page, name).click();
  await expect(status(page)).toHaveText("1 to look up");
  await page.clock.runFor(AUTO_MS + COLLECT_MS + READ_MS + WRITE_MS);
  await expect(status(page)).toHaveText("1 of 1 done");
  await expect(lines(page)).toHaveText([
    "1 company collected.",
    "Public information gathered for 1.",
    "1 brief written in the same format.",
    "Your turn: mark each brief as contact or skip.",
  ]);
});

test("Run again starts a fresh run at once, without the old briefs or decisions", async ({ page }) => {
  await researched(page);
  await decide(page, 0, "yes").click();
  await go(page).click();
  await expect(go(page)).toHaveText("Researching...");
  await expect(briefs(page)).toHaveCount(0);
  await expect(blank(page)).toHaveCount(0);
  await expect(companyStatus(page)).toHaveText(Array(5).fill("Waiting"));
  await expect(status(page)).toHaveText("5 to look up");
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await expect(lines(page)).toHaveText(["Collecting the list...", ...IDLE_LINES.slice(1)]);
  await page.clock.runFor(RUN_MS);
  await expect(briefs(page)).toHaveCount(5);
  expect(await decisions(page)).toEqual(["", "", "", "", ""]);
  await expect(lines(page)).toHaveText(DONE_LINES);
});

test("the button does nothing while a run is going", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + COLLECT_MS + READ_MS + WRITE_MS + 10);
  await expect(briefs(page)).toHaveCount(1);
  await go(page).click({ force: true });
  await expect(briefs(page)).toHaveCount(1);
  await expect(lines(page).nth(1)).toHaveText("Reading about: Dental clinic group");
  await page.clock.runFor(4 * (READ_MS + WRITE_MS) - 10);
  await expect(briefs(page)).toHaveCount(5);
  await expect(lines(page)).toHaveText(DONE_LINES);
});

test("a decision taken while briefs are still coming in counts once the research ends", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + COLLECT_MS + 2 * (READ_MS + WRITE_MS));
  await expect(briefs(page)).toHaveCount(2);
  await decide(page, 0, "yes").click();
  await decide(page, 1, "no").click();
  expect(await decisions(page)).toEqual(["yes", "no"]);
  // The review step waits for the briefs.
  expect(await states(page)).toEqual(["done", "on", "on", "idle"]);
  await expect(lines(page).nth(3)).toHaveText("Waiting for briefs.");
  await page.clock.runFor(3 * (READ_MS + WRITE_MS));
  await expect(briefs(page)).toHaveCount(5);
  expect(await decisions(page)).toEqual(["yes", "no", "", "", ""]);
  await expect(lines(page).nth(3)).toHaveText("2 of 5 reviewed.");
  expect(await states(page)).toEqual(["done", "done", "done", "on"]);
  for (const k of [2, 3, 4]) await decide(page, k, "yes").click();
  await expect(lines(page).nth(3)).toHaveText("All 5 reviewed: 4 to contact, 1 skipped.");
});

test("the visitor's own run, started before the first one, is not started over by it", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(300);
  await go(page).click();
  await expect(go(page)).toHaveText("Researching...");
  // The first run's moment passes at 700; the visitor's run carries on and finishes collecting at 300 + 600.
  await page.clock.runFor(COLLECT_MS - 1);
  expect(await states(page)).toEqual(["on", "idle", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle", "idle"]);
  await page.clock.runFor(5 * (READ_MS + WRITE_MS));
  await expect(briefs(page)).toHaveCount(5);
  await expect(lines(page)).toHaveText(DONE_LINES);
});

test("with every company left out nothing runs, and putting one back clears the note", async ({ page }) => {
  await frozen(page);
  for (const name of NAMES) await company(page, name).click();
  expect(await pressed(page)).toEqual(["false", "false", "false", "false", "false"]);
  await expect(companyStatus(page)).toHaveText(Array(5).fill("Left out"));
  await expect(status(page)).toHaveText("0 to look up");
  await expect(note(page)).toHaveText("Keep at least one company in.");
  await expect(go(page)).toBeDisabled();
  await expect(go(page)).not.toHaveAttribute("data-track", /.*/);
  // The first run's moment passes with nothing to look up.
  await page.clock.runFor(AUTO_MS + RUN_MS);
  expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
  await go(page).click({ force: true });
  await page.clock.runFor(RUN_MS);
  expect(await states(page)).toEqual(["idle", "idle", "idle", "idle"]);
  await expect(blank(page)).toBeVisible();
  await company(page, "Batik workshop").click();
  await expect(note(page)).toHaveText("");
  await expect(go(page)).toBeEnabled();
  await go(page).click();
  await page.clock.runFor(RUN_MS);
  await expect(briefNames(page)).toHaveText(["Batik workshop"]);
});

test("the story teaser glints once the briefs are written, not before", async ({ page }) => {
  await frozen(page);
  const glint = page.locator(`${demo} [data-glint]`);
  await page.clock.runFor(AUTO_MS + RUN_MS - 1);
  await expect(glint).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(glint).toHaveCount(1);
  await expect(page.locator(`${demo} [data-pinged]`)).toHaveCount(1);
  // The review is not a run.
  for (let k = 0; k < 5; k++) await decide(page, k, "yes").click();
  await page.clock.runFor(2000);
  await expect(glint).toHaveCount(1);
});

test("only a run the visitor starts is reported, with the project it belongs to", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await researched(page);
  // Reviewing and changing the list are not runs.
  await decide(page, 0, "yes").click();
  await company(page, "Batik workshop").click();
  expect(sent).toEqual([]);
  await expect(go(page)).toHaveAttribute("data-track", "demo_run");
  await expect(go(page)).toHaveAttribute("data-track-location", SLUG);
  await go(page).click();
  await expect.poll(() => sent).toEqual([{ event: "demo_run", location: SLUG, path: "/" }]);
  // Not while it runs.
  await expect(go(page)).not.toHaveAttribute("data-track", /.*/);
  await go(page).click({ force: true });
  await page.clock.runFor(RUN_MS);
  await expect(go(page)).toHaveText("Run again");
  // Run again is a run.
  await go(page).click();
  await expect.poll(() => sent).toHaveLength(2);
});

test("the whole demo works from the keyboard, and focus stays on the button through a run", async ({ page }) => {
  await frozen(page);
  await company(page, "Batik workshop").focus();
  await page.keyboard.press("Space");
  await expect(company(page, "Batik workshop")).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Enter");
  await expect(company(page, "Batik workshop")).toHaveAttribute("aria-pressed", "true");
  expect(await company(page, "Batik workshop").evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await go(page).focus();
  expect(await go(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(go(page)).toHaveText("Researching...");
  await expect(go(page)).toBeFocused();
  await page.clock.runFor(RUN_MS);
  await expect(go(page)).toHaveText("Run again");
  await expect(go(page)).toBeFocused();
  await decide(page, 0, "yes").focus();
  expect(await decide(page, 0, "yes").evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(decide(page, 0, "yes")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Tab");
  await expect(decide(page, 0, "no")).toBeFocused();
  await page.keyboard.press("Space");
  expect(await decisions(page)).toEqual(["no", "", "", "", ""]);
});

test("the status is announced, and the demo passes the accessibility check before and after a run", async ({ page }) => {
  // The checker needs the page's timers, so this one runs in real time.
  await home(page);
  await openLeads(page);
  await expect(status(page)).toHaveAttribute("role", "status");
  const before = await new AxeBuilder({ page }).include(demo).analyze();
  expect(before.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  await expect(briefs(page)).toHaveCount(5, { timeout: 9000 });
  await expect(go(page)).toHaveText("Run again");
  await decide(page, 0, "yes").click();
  await decide(page, 1, "no").click();
  const after = await new AxeBuilder({ page }).include(demo).analyze();
  expect(after.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
});

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the first run is finished at once, and the briefs do not rise in", async ({ page }) => {
    await frozen(page);
    // The clock is stopped: nothing was waiting on it but a 0ms timer.
    await page.clock.runFor(0);
    await expect(briefs(page)).toHaveCount(5);
    expect(await states(page)).toEqual(["done", "done", "done", "on"]);
    await expect(lines(page)).toHaveText(DONE_LINES);
    expect(await page.locator(`${demo} .device-screen`).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await company(page, "Batik workshop").click();
    await go(page).click();
    await expect(briefs(page)).toHaveCount(4);
    await expect(status(page)).toHaveText("4 of 4 done");
  });
});

test("each brief rises in when motion is allowed", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + COLLECT_MS + READ_MS + WRITE_MS);
  await expect(briefs(page)).toHaveCount(1);
  const animation = await briefs(page).first().evaluate((el) => {
    const style = getComputedStyle(el);
    return [style.animationName, style.animationDuration];
  });
  expect(animation).toEqual(["kasep-rise", "0.35s"]);
});

test("the look: a pressed Contact is green, a pressed Skip is grey, a left-out company says so in grey", async ({ page }) => {
  await researched(page);
  const style = (sel: string, prop: "color" | "backgroundColor" | "borderRadius") =>
    page.locator(`${demo} ${sel}`).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
  await decide(page, 0, "yes").click();
  await decide(page, 1, "no").click();
  // The colours fade over 150ms of real time, so ask until they have settled.
  await expect.poll(() => decide(page, 0, "yes").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(123, 214, 160)");
  expect(await decide(page, 0, "yes").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(6, 36, 15)");
  await expect.poll(() => decide(page, 1, "no").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(163, 179, 207)");
  expect(await decide(page, 1, "no").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(15, 26, 46)");
  // Not pressed: an outline only.
  expect(await decide(page, 0, "no").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  expect(await style("[data-decision]", "borderRadius")).toBe("999px");
  expect(await style("[data-company-status]", "color")).toBe("rgb(163, 179, 207)");
  // The briefs are cards 8px apart, with the company's name in the display face.
  const gaps = await briefs(page).evaluateAll((els) =>
    els.slice(1).map((el, k) => Math.round(el.getBoundingClientRect().top - els[k].getBoundingClientRect().bottom)),
  );
  expect(gaps).toEqual([8, 8, 8, 8]);
  expect(await style("[data-brief] > b", "color")).toBe("rgb(241, 234, 217)");
  expect(await briefNames(page).first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Bricolage");
  // Each company's status sits on its row, at the right.
  const place = await companies(page).first().evaluate((row) => {
    const name = row.querySelector("span")!.getBoundingClientRect();
    const small = row.querySelector("small")!.getBoundingClientRect();
    return { sameLine: small.top < name.bottom && small.bottom > name.top, rightOfName: small.left > name.right };
  });
  expect(place).toEqual({ sameLine: true, rightOfName: true });
  // The company rows are 8px apart.
  const rowGaps = await companies(page).evaluateAll((els) =>
    els.slice(1).map((el, k) => Math.round(el.getBoundingClientRect().top - els[k].getBoundingClientRect().bottom)),
  );
  expect(rowGaps).toEqual([8, 8, 8, 8]);
  // In a brief, each label sits on the same line as its answer, to its left.
  const pairs = await briefs(page).first().locator("dt").evaluateAll((dts) =>
    dts.map((dt) => {
      const label = dt.getBoundingClientRect();
      const answer = dt.nextElementSibling!.getBoundingClientRect();
      return { sameLine: Math.round(label.top) === Math.round(answer.top), leftOfAnswer: label.right <= answer.left };
    }),
  );
  expect(pairs).toEqual([
    { sameLine: true, leftOfAnswer: true },
    { sameLine: true, leftOfAnswer: true },
  ]);
});

for (const width of [390, 768, 1180, 1440]) {
  test(`fits at ${width}px: no sideways scroll, every brief and the button stay on the screen`, async ({ page }) => {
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
        const off = [...root.querySelectorAll<HTMLElement>("[data-device] [data-brief], [data-device] [data-brief] *, [data-device] [data-go], [data-device] [data-status], [data-device] [data-blank]")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.left < screen.left - 0.5 || box.right > screen.right + 0.5 || box.top < screen.top - 0.5 || box.bottom > screen.bottom + 0.5;
          })
          .map((el) => `${el.tagName} ${el.textContent}`);
        // A company's name and its status never overlap.
        const clash = [...root.querySelectorAll<HTMLElement>("[data-companies] button")]
          .filter((button) => {
            const name = button.querySelector("span")!.getBoundingClientRect();
            const small = button.querySelector("small")!.getBoundingClientRect();
            return name.right > small.left + 0.5 && name.bottom > small.top + 0.5 && small.bottom > name.top + 0.5;
          })
          .map((button) => button.textContent);
        return { wide, off, clash };
      });
    };
    expect(await check()).toEqual({ wide: [], off: [], clash: [] });
    await page.clock.runFor(AUTO_MS + RUN_MS);
    await expect(briefs(page)).toHaveCount(5);
    expect(await check()).toEqual({ wide: [], off: [], clash: [] });
  });
}

for (const [width, touch] of [[390, false], [1180, true], [1440, false]] as const) {
  test(`the companies and the review buttons are ${width === 1440 ? "compact with a mouse" : "thumb-sized"} at ${width}px${touch ? " on touch" : ""}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: touch, isMobile: false });
    const page = await context.newPage();
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 60_000);
    await home(page);
    await openLeads(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(touch);
    await page.clock.runFor(AUTO_MS + RUN_MS);
    await expect(briefs(page)).toHaveCount(5);
    // The last brief is still rising in (a CSS animation the paused clock does
    // not hold), and a box read mid-rise is off by a sub-pixel. Measure the
    // laid-out page: wait for every finite animation to end first.
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.timeline instanceof DocumentTimeline)
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => undefined)),
      ),
    );
    const small = await page
      .locator(`${demo} [data-companies] button, ${demo} [data-decision]`)
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(small).toHaveLength(15);
    for (const h of small) {
      if (width === 1440) expect(h).toBeLessThan(44);
      else expect(h).toBeGreaterThanOrEqual(44);
    }
    expect(await go(page).evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await context.close();
  });
}
