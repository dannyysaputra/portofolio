import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

const SLUG = "ai-screening-service";
const demo = `#projects [data-demo="${SLUG}"]`;
const status = (page: Page) => page.locator(`${demo} [data-status]`);
const go = (page: Page) => page.locator(`${demo} [data-go]`);
const note = (page: Page) => page.locator(`${demo} [data-note]`);
const raw = (page: Page) => page.locator(`${demo} [data-raw]`);
const req = (page: Page, name: string) => page.locator(`${demo} [data-reqs]`).getByRole("button", { name, exact: true });
const rows = (page: Page) => page.locator(`${demo} [data-cv]`);
const names = (page: Page) => page.locator(`${demo} [data-cv] b`);
const scores = (page: Page) => page.locator(`${demo} [data-score]`);
const lines = (page: Page) => page.locator(`${demo} [data-step] p`);
const states = (page: Page) =>
  page.locator(`${demo} [data-step]`).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));
const pressed = (page: Page) =>
  page.locator(`${demo} [data-reqs] button`).evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed")));
const meters = (page: Page) =>
  page.locator(`${demo} [data-meter]`).evaluateAll((els) => els.map((el) => (el as HTMLElement).style.width));
const tags = (page: Page, index: number) =>
  rows(page).nth(index).locator("[data-tags] span").evaluateAll((els) => els.map((el) => `${el.textContent}${el.hasAttribute("data-gap") ? " (gap)" : ""}`));

/** The first run starts this long after the demo appears. */
const AUTO_MS = 700;
const READ_MS = 700;
/** Per CV. */
const CV_MS = 480;
const RANK_MS = 800;
const RUN_MS = READ_MS + 3 * CV_MS + RANK_MS;

const IDLE_LINES = ["Waiting for CVs.", "Nothing compared yet.", "No scores yet."];
const DASH = "–";

/** Opens the home page and waits until its script has taken over the tabs. */
async function home(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/** Opens the AI Screening tab and waits until its demo (loaded on demand) is on screen. */
async function openScreening(page: Page) {
  const tab = page.locator("#projects").getByRole("tab", { name: /^AI Screening/ });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
  }).toPass();
  await expect(page.locator(`${demo} [data-reqs] button`)).toHaveCount(6);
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
  await openScreening(page);
}

// The plan's test, as written.

test("AI Screening ranks the CVs by itself and re-scores when the job changes", async ({ page }) => {
  await home(page);
  await openScreening(page);
  await expect(status(page)).toHaveText("Ranked", { timeout: 7000 });
  await expect(names(page).first()).toHaveText("Candidate A");
  await expect(scores(page).first()).toHaveText("100%");
  await req(page, "Docker").click();
  await expect(status(page)).toHaveText("3 CVs waiting");
  await page.getByRole("button", { name: "Screen 3 CVs" }).click();
  await expect(status(page)).toHaveText("Ranked", { timeout: 7000 });
  await expect(names(page)).toHaveText(["Candidate A", "Candidate B", "Candidate C"]);
  await expect(scores(page)).toHaveText(["100%", "67%", "33%"]);
  for (const name of ["Python", "REST APIs", "PostgreSQL"]) await req(page, name).click();
  await expect(go(page)).toBeDisabled();
  await expect(note(page)).toHaveText("Switch on at least one requirement.");
});

// Beyond the plan.

test("before the first run: four requirements on, three CVs waiting, nothing scored", async ({ page }) => {
  await frozen(page);
  expect(await pressed(page)).toEqual(["true", "true", "true", "true", "false", "false"]);
  await expect(page.locator(`${demo} [data-reqs] button`)).toHaveText(["Python", "REST APIs", "PostgreSQL", "Docker", "Cloud deployment", "Testing"]);
  await expect(page.locator(`${demo} .device-bar b`)).toHaveText("Backend Engineer");
  await expect(status(page)).toHaveText("3 CVs waiting");
  await expect(names(page)).toHaveText(["Candidate A", "Candidate B", "Candidate C"]);
  await expect(rows(page).locator("p")).toHaveText([
    "Four years of backend work at a logistics startup.",
    "Two years as a data analyst, moving into backend.",
    "Five years of frontend work with some cloud projects.",
  ]);
  await expect(scores(page)).toHaveText([DASH, DASH, DASH]);
  expect(await meters(page)).toEqual(["0%", "0%", "0%"]);
  await expect(go(page)).toHaveText("Screen 3 CVs");
  await expect(go(page)).toBeEnabled();
  await expect(lines(page)).toHaveText(IDLE_LINES);
  await expect(note(page)).toHaveText("");
});

test("the first run starts 700ms after the demo appears, and walks its steps at 700, 480 per CV and 800ms", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS - 1);
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect(status(page)).toHaveText("Screening");
  await expect(go(page)).toHaveText("Screening...");
  await expect(go(page)).toBeDisabled();
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle"]);
  await expect(lines(page).first()).toHaveText("Reading 3 CVs...");

  await page.clock.runFor(READ_MS - 1);
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle"]);
  await expect(lines(page)).toHaveText(["3 CVs read.", "Checking 4 requirements...", "No scores yet."]);
  await expect(scores(page)).toHaveText([DASH, DASH, DASH]);

  // The CVs are scored one at a time, in the order they came in.
  const expected = ["100%", "50%", "25%"];
  for (let k = 0; k < 3; k++) {
    await page.clock.runFor(CV_MS - 1);
    await expect(scores(page).nth(k)).toHaveText(DASH);
    await page.clock.runFor(1);
    await expect(scores(page)).toHaveText([...expected.slice(0, k + 1), ...Array(2 - k).fill(DASH)]);
  }
  await expect.poll(() => states(page)).toEqual(["done", "done", "on"]);
  await expect(lines(page)).toHaveText(["3 CVs read.", "Compared against: Python, REST APIs, PostgreSQL, Docker.", "Ranking the candidates..."]);
  await expect(status(page)).toHaveText("Screening");

  await page.clock.runFor(RANK_MS - 1);
  await expect(status(page)).toHaveText("Screening");
  await page.clock.runFor(1);
  await expect(status(page)).toHaveText("Ranked");
  expect(await states(page)).toEqual(["done", "done", "done"]);
  await expect(lines(page).nth(2)).toHaveText("Best fit: Candidate A at 100%.");
  await expect(go(page)).toHaveText("Screen again");
  await expect(go(page)).toBeEnabled();
});

test("a ranked CV shows its score as a bar and its skills as found or needed", async ({ page }) => {
  await frozen(page);
  await req(page, "Testing").click();
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  // Python, REST APIs, PostgreSQL, Docker, Testing: A has all five, C two, B two. C came in later than B but ties keep the input order.
  await expect(names(page)).toHaveText(["Candidate A", "Candidate B", "Candidate C"]);
  await expect(scores(page)).toHaveText(["100%", "40%", "40%"]);
  expect(await meters(page)).toEqual(["100%", "40%", "40%"]);
  expect(await tags(page, 0)).toEqual(["Python", "REST APIs", "PostgreSQL", "Docker", "Testing"]);
  expect(await tags(page, 1)).toEqual(["Python", "PostgreSQL", "needs REST APIs (gap)", "needs Docker (gap)", "needs Testing (gap)"]);
  expect(await tags(page, 2)).toEqual(["REST APIs", "Testing", "needs Python (gap)", "needs PostgreSQL (gap)", "needs Docker (gap)"]);
  expect(await rows(page).evaluateAll((els) => els.map((el) => el.hasAttribute("data-done")))).toEqual([true, true, true]);
});

test("the block under the steps shows what the platform receives, and is closed until asked for", async ({ page }) => {
  await frozen(page);
  const box = page.locator(`${demo} details`);
  await expect(box.locator("summary")).toHaveText("See what the platform receives");
  await expect(box).not.toHaveAttribute("open", /.*/);
  await expect(raw(page)).toBeHidden();
  await box.locator("summary").click();
  await expect(raw(page)).toHaveText("[]");
  await page.clock.runFor(AUTO_MS + RUN_MS - 1);
  await expect(raw(page)).toHaveText("[]");
  await page.clock.runFor(1);
  await expect(status(page)).toHaveText("Ranked");
  expect(JSON.parse((await raw(page).textContent())!)).toEqual([
    { candidate: "Candidate A", score: 100, skills_found: ["Python", "REST APIs", "PostgreSQL", "Docker"], skills_missing: [] },
    { candidate: "Candidate B", score: 50, skills_found: ["Python", "PostgreSQL"], skills_missing: ["REST APIs", "Docker"] },
    { candidate: "Candidate C", score: 25, skills_found: ["REST APIs"], skills_missing: ["Python", "PostgreSQL", "Docker"] },
  ]);
  // Pretty-printed, two spaces, as the prototype shows it.
  expect(await raw(page).textContent()).toContain('\n  {\n    "candidate": "Candidate A",');
  // Changing the job puts it back.
  await req(page, "Docker").click();
  await expect(raw(page)).toHaveText("[]");
});

const stages: [string, number][] = [
  ["while it reads the CVs", 300],
  ["after the first CV is scored", READ_MS + CV_MS + 10],
  ["after the second CV is scored", READ_MS + 2 * CV_MS + 10],
  ["while it ranks", READ_MS + 3 * CV_MS + 10],
];
for (const [when, at] of stages) {
  test(`switching a requirement ${when} ends the run for good`, async ({ page }) => {
    await frozen(page);
    await page.clock.runFor(AUTO_MS);
    await expect(status(page)).toHaveText("Screening");
    await page.clock.runFor(at);
    await req(page, "Docker").click();
    // Read at once: a cancelled wait ends straight away, so a run that does not check would write now.
    await expect(status(page)).toHaveText("3 CVs waiting");
    await expect(scores(page)).toHaveText([DASH, DASH, DASH]);
    expect(await meters(page)).toEqual(["0%", "0%", "0%"]);
    await expect(lines(page)).toHaveText(IDLE_LINES);
    expect(await states(page)).toEqual(["idle", "idle", "idle"]);
    await expect(go(page)).toHaveText("Screen 3 CVs");
    await expect(go(page)).toBeEnabled();
    await expect(req(page, "Docker")).toHaveAttribute("aria-pressed", "false");
    // Long after the old run would have ended, nothing of it has turned up.
    await page.clock.runFor(RUN_MS * 2);
    await expect(status(page)).toHaveText("3 CVs waiting");
    await expect(scores(page)).toHaveText([DASH, DASH, DASH]);
    expect(await states(page)).toEqual(["idle", "idle", "idle"]);
    await expect(raw(page)).toHaveText("[]");
    await expect(page.locator(`${demo} [data-glint]`)).toHaveCount(0);
  });
}

test("a new run after a cancelled one scores against the new requirements only", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + READ_MS + CV_MS + 10);
  await req(page, "Docker").click();
  await go(page).click();
  await page.clock.runFor(RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  await expect(scores(page)).toHaveText(["100%", "67%", "33%"]);
  await expect(lines(page).nth(1)).toHaveText("Compared against: Python, REST APIs, PostgreSQL.");
  await expect(lines(page).nth(2)).toHaveText("Best fit: Candidate A at 100%.");
});

test("Screen again starts a fresh run at once, from the waiting screen", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  await go(page).click();
  await expect(status(page)).toHaveText("Screening");
  await expect(scores(page)).toHaveText([DASH, DASH, DASH]);
  await expect(names(page)).toHaveText(["Candidate A", "Candidate B", "Candidate C"]);
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle"]);
  await expect(raw(page)).toHaveText("[]");
  await page.clock.runFor(RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  await expect(scores(page)).toHaveText(["100%", "50%", "25%"]);
});

test("the button does nothing while a run is going", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(AUTO_MS + READ_MS + CV_MS + 10);
  await go(page).click({ force: true });
  await expect(scores(page)).toHaveText(["100%", DASH, DASH]);
  await page.clock.runFor(2 * CV_MS + RANK_MS - 10);
  await expect(status(page)).toHaveText("Ranked");
  await expect(scores(page)).toHaveText(["100%", "50%", "25%"]);
});

test("the job changed before the first run is the one it screens against", async ({ page }) => {
  await frozen(page);
  await req(page, "Cloud deployment").click();
  await req(page, "Python").click();
  await page.clock.runFor(AUTO_MS);
  await expect(status(page)).toHaveText("Screening");
  await page.clock.runFor(READ_MS);
  await expect(lines(page).nth(1)).toHaveText("Checking 4 requirements...");
  // Scored in the order the CVs came in (A, B, C), not the order they will rank in (A, C, B).
  await page.clock.runFor(CV_MS);
  await expect(scores(page)).toHaveText(["75%", DASH, DASH]);
  await page.clock.runFor(CV_MS);
  await expect(scores(page)).toHaveText(["75%", "25%", DASH]);
  await expect(names(page)).toHaveText(["Candidate A", "Candidate B", "Candidate C"]);
  await page.clock.runFor(CV_MS + RANK_MS);
  await expect(status(page)).toHaveText("Ranked");
  // REST APIs, PostgreSQL, Docker, Cloud deployment.
  await expect(names(page)).toHaveText(["Candidate A", "Candidate C", "Candidate B"]);
  await expect(scores(page)).toHaveText(["75%", "50%", "25%"]);
});

test("the visitor's own run, started before the first one, is not started over by it", async ({ page }) => {
  await frozen(page);
  await page.clock.runFor(300);
  await go(page).click();
  await expect(status(page)).toHaveText("Screening");
  // The first run's moment passes at 700; the visitor's run carries on and finishes reading at 300 + 700.
  await page.clock.runFor(READ_MS);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle"]);
  await page.clock.runFor(3 * CV_MS + RANK_MS);
  await expect(status(page)).toHaveText("Ranked");
});

test("the requirements are compared in the order they are listed, whatever order they were switched on in", async ({ page }) => {
  await frozen(page);
  await req(page, "Python").click();
  await req(page, "Testing").click();
  await req(page, "Python").click();
  expect(await pressed(page)).toEqual(["true", "true", "true", "true", "false", "true"]);
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  await expect(lines(page).nth(1)).toHaveText("Compared against: Python, REST APIs, PostgreSQL, Docker, Testing.");
  expect(await tags(page, 1)).toEqual(["Python", "PostgreSQL", "needs REST APIs (gap)", "needs Docker (gap)", "needs Testing (gap)"]);
});

test("one requirement is counted in the singular", async ({ page }) => {
  await frozen(page);
  for (const name of ["REST APIs", "PostgreSQL", "Docker"]) await req(page, name).click();
  await page.clock.runFor(AUTO_MS + READ_MS);
  await expect(lines(page).nth(1)).toHaveText("Checking 1 requirement...");
});

test("with every requirement off nothing runs, and switching one back on clears the note", async ({ page }) => {
  await frozen(page);
  for (const name of ["Python", "REST APIs", "PostgreSQL", "Docker"]) await req(page, name).click();
  await expect(note(page)).toHaveText("Switch on at least one requirement.");
  await expect(go(page)).toBeDisabled();
  await expect(go(page)).not.toHaveAttribute("data-track", /.*/);
  // The first run's moment passes with nothing to screen against.
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("3 CVs waiting");
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  await go(page).click({ force: true });
  await page.clock.runFor(RUN_MS);
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  await req(page, "Testing").click();
  await expect(note(page)).toHaveText("");
  await expect(go(page)).toBeEnabled();
  await go(page).click();
  await page.clock.runFor(RUN_MS);
  await expect(scores(page)).toHaveText(["100%", "100%", "0%"]);
  await expect(names(page)).toHaveText(["Candidate A", "Candidate C", "Candidate B"]);
});

test("the story teaser glints once the CVs are ranked, not before", async ({ page }) => {
  await frozen(page);
  const glint = page.locator(`${demo} [data-glint]`);
  await page.clock.runFor(AUTO_MS + RUN_MS - 1);
  await expect(glint).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(glint).toHaveCount(1);
  await expect(page.locator(`${demo} [data-pinged]`)).toHaveCount(1);
});

test("only a run the visitor starts is reported, with the project it belongs to", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await frozen(page);
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  // Switching a requirement is not a run.
  await req(page, "Testing").click();
  expect(sent).toEqual([]);
  await expect(go(page)).toHaveAttribute("data-track", "demo_run");
  await expect(go(page)).toHaveAttribute("data-track-location", SLUG);
  await go(page).click();
  await expect.poll(() => sent).toEqual([{ event: "demo_run", location: SLUG, path: "/" }]);
  // Not while it runs.
  await expect(go(page)).not.toHaveAttribute("data-track", /.*/);
  await go(page).click({ force: true });
  await page.clock.runFor(RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  // Screen again is a run.
  await go(page).click();
  await expect.poll(() => sent).toHaveLength(2);
});

test("the whole demo works from the keyboard, and focus stays on the button through a run", async ({ page }) => {
  await frozen(page);
  await req(page, "Testing").focus();
  await page.keyboard.press("Space");
  await expect(req(page, "Testing")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(req(page, "Testing")).toHaveAttribute("aria-pressed", "false");
  expect(await req(page, "Testing").evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await go(page).focus();
  expect(await go(page).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Screening");
  await expect(go(page)).toBeFocused();
  await page.clock.runFor(RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  await expect(go(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText("Screening");
});

test("the status is announced, and the demo passes the accessibility check before and after a run", async ({ page }) => {
  // The checker needs the page's timers, so this one runs in real time.
  await home(page);
  await openScreening(page);
  await expect(status(page)).toHaveAttribute("role", "status");
  const before = await new AxeBuilder({ page }).include(demo).analyze();
  expect(before.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  await expect(status(page)).toHaveText("Ranked", { timeout: 7000 });
  await page.locator(`${demo} details summary`).click();
  const after = await new AxeBuilder({ page }).include(demo).analyze();
  expect(after.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
});

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the first run is finished at once, and the bars do not slide", async ({ page }) => {
    await frozen(page);
    // The clock is stopped: nothing was waiting on it but a 0ms timer.
    await page.clock.runFor(0);
    await expect(status(page)).toHaveText("Ranked");
    expect(await states(page)).toEqual(["done", "done", "done"]);
    await expect(scores(page)).toHaveText(["100%", "50%", "25%"]);
    expect(await page.locator(`${demo} [data-meter]`).first().evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    expect(await page.locator(`${demo} .device-screen`).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await req(page, "Docker").click();
    await go(page).click();
    await expect(status(page)).toHaveText("Ranked");
    await expect(scores(page)).toHaveText(["100%", "67%", "33%"]);
  });
});

test("the bar slides to its score when motion is allowed", async ({ page }) => {
  await frozen(page);
  const meter = page.locator(`${demo} [data-meter]`).first();
  expect(await meter.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("width");
  expect(await meter.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0.6s");
});

test("a score in the waiting screen is grey, a given one is green, and a missing skill is brass", async ({ page }) => {
  await frozen(page);
  const color = (sel: string) => page.locator(`${demo} ${sel}`).first().evaluate((el) => getComputedStyle(el).color);
  const muted = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-muted").trim());
  expect(muted).toBe("#a3b3cf");
  expect(await color("[data-score]")).toBe("rgb(163, 179, 207)");
  await page.clock.runFor(AUTO_MS + RUN_MS);
  await expect(status(page)).toHaveText("Ranked");
  expect(await color("[data-score]")).toBe("rgb(123, 214, 160)");
  expect(await color("[data-tags] span:not([data-gap])")).toBe("rgb(123, 214, 160)");
  expect(await color("[data-tags] span[data-gap]")).toBe("rgb(217, 164, 65)");
  expect(await page.locator(`${demo} [data-meter]`).first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(123, 214, 160)");
  // The requirements are pills.
  expect(await req(page, "Python").evaluate((el) => getComputedStyle(el).borderRadius)).toBe("999px");
  // The score sits on the name's line, at the right of the card.
  const place = await rows(page).first().evaluate((row) => {
    const card = row.getBoundingClientRect();
    const name = row.querySelector("b")!.getBoundingClientRect();
    const score = row.querySelector("[data-score]")!.getBoundingClientRect();
    return { sameLine: score.top < name.bottom && score.bottom > name.top, gapRight: card.right - score.right, leftOfName: score.left > name.right };
  });
  expect(place.sameLine).toBe(true);
  expect(place.leftOfName).toBe(true);
  expect(place.gapRight).toBeLessThan(16);
  // The CVs are cards 8px apart.
  const gaps = await rows(page).evaluateAll((els) =>
    els.slice(1).map((el, k) => Math.round(el.getBoundingClientRect().top - els[k].getBoundingClientRect().bottom)),
  );
  expect(gaps).toEqual([8, 8]);
});

for (const width of [390, 768, 1180, 1440]) {
  test(`fits at ${width}px: no sideways scroll, every CV and the button stay on the screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await frozen(page);
    for (const name of ["Cloud deployment", "Testing"]) await req(page, name).click();
    const check = async () => {
      await expectNoHorizontalScroll(page);
      return page.locator(demo).evaluate((root) => {
        const limit = document.documentElement.clientWidth;
        const screen = root.querySelector("[data-device] > div")!.getBoundingClientRect();
        const wide = [...root.querySelectorAll<HTMLElement>("*")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => el.getBoundingClientRect().right > limit + 0.5 || el.getBoundingClientRect().left < -0.5)
          .map((el) => `${el.tagName}.${el.className}`);
        const off = [...root.querySelectorAll<HTMLElement>("[data-device] [data-cv], [data-device] [data-tags] span, [data-device] [data-go], [data-device] [data-status]")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.left < screen.left - 0.5 || box.right > screen.right + 0.5 || box.top < screen.top - 0.5 || box.bottom > screen.bottom + 0.5;
          })
          .map((el) => `${el.tagName} ${el.textContent}`);
        return { wide, off };
      });
    };
    expect(await check()).toEqual({ wide: [], off: [] });
    await page.clock.runFor(AUTO_MS + RUN_MS);
    await expect(status(page)).toHaveText("Ranked");
    // Six requirements on: the most tags a CV can carry.
    expect(await page.locator(`${demo} [data-tags] span`).count()).toBe(18);
    expect(await check()).toEqual({ wide: [], off: [] });
  });
}

for (const [width, touch] of [[390, false], [1180, true], [1440, false]] as const) {
  test(`the requirement pills are ${width === 1440 ? "compact with a mouse" : "thumb-sized"} at ${width}px${touch ? " on touch" : ""}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: touch, isMobile: false });
    const page = await context.newPage();
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 60_000);
    await home(page);
    await openScreening(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(touch);
    const heights = await page.locator(`${demo} [data-reqs] button`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(heights).toHaveLength(6);
    for (const h of heights) {
      if (width === 1440) expect(h).toBeLessThan(44);
      else expect(h).toBeGreaterThanOrEqual(44);
    }
    for (const sel of ["[data-go]", "summary"]) {
      expect(await page.locator(`${demo} ${sel}`).evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    }
    await context.close();
  });
}
