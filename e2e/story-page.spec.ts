import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";
import { projects } from "../data/projects";

// The story page's layout and copy (Task 19). The step-through and the
// round trips between the home page and a story are in e2e/story.spec.ts.

const SLUGS = ["kasep", "arabicara", "ai-screening-service", "lead-discovery-automation", "subscription-payments-payouts"];
const TABS = ["Kasep", "Arabicara", "AI Screening", "Lead discovery", "Payments & payouts"];
const byslug = (slug: string) => projects.find((p) => p.slug === slug)!;

/** Waits until the page's script has taken over, so a click is answered. */
async function hydrated(page: Page) {
  await page.waitForFunction(() => {
    const link = document.querySelector("[data-nav] a");
    return !!link && document.readyState === "complete";
  });
}

test("the Kasep story has every part, in order", async ({ page }) => {
  await page.goto("/projects/kasep");
  await expect(page.locator("h1")).toHaveText("Kasep");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("main h2")).toHaveText(["The problem", "How it works", "Results", "Decisions", "What I learned"]);
  await expect(page.locator("main > section")).toHaveCount(7);
  expect(await page.locator("main > section").evaluateAll((els) => els.map((el) => el.id))).toEqual([
    "s-top",
    "s-why",
    "s-how",
    "s-results",
    "s-choices",
    "s-learned",
    "s-next",
  ]);
});

test("the side menu names the person, leads back, and lists the parts and every story", async ({ page }) => {
  await page.goto("/projects/kasep");
  const rail = page.locator("[data-cloud-dock]");
  await expect(rail).toHaveCount(1);
  await expect(rail).toContainText("Danny Suggi Saputra");
  await expect(rail).toContainText("Bandung, Indonesia");
  await expect(rail.getByRole("link", { name: "Back to the portfolio" })).toHaveAttribute("href", "/#projects");
  await expect(rail).toContainText("In this story");
  await expect(rail).toContainText("All stories");

  const nav = page.locator("[data-nav] a");
  await expect(nav).toHaveText(["Overview", "The problem", "How it works", "Results", "Decisions", "What I learned"]);
  expect(await nav.evaluateAll((els) => els.map((el) => el.getAttribute("href")))).toEqual([
    "#s-top",
    "#s-why",
    "#s-how",
    "#s-results",
    "#s-choices",
    "#s-learned",
  ]);

  const stories = page.locator("[data-stories] a");
  await expect(stories).toHaveText(TABS);
  expect(await stories.evaluateAll((els) => els.map((el) => el.getAttribute("href")))).toEqual(
    SLUGS.map((slug) => `/projects/${slug}`),
  );
  await expect(page.locator('[data-stories] [aria-current="page"]')).toHaveText("Kasep");
  await expect(page.locator('[data-stories] [aria-current="page"]')).toHaveCount(1);
});

test("every story marks itself in the list of stories", async ({ page }) => {
  for (const [i, slug] of SLUGS.entries()) {
    await page.goto(`/projects/${slug}`);
    await expect(page.locator('[data-stories] [aria-current="page"]')).toHaveText(TABS[i]);
  }
});

test("the opening says what the project is, its result and its pitch", async ({ page }) => {
  await page.goto("/projects/kasep");
  const top = page.locator("#s-top");
  await expect(top.getByRole("link", { name: "Portfolio", exact: true })).toHaveAttribute("href", "/#projects");
  await expect(top).toContainText("Project story");
  await expect(top).toContainText("AI recipe app");
  await expect(top).toContainText("Live MVP on AWS");
  await expect(top).toContainText(
    "Take a photo of what's in your kitchen. Kasep recognises the ingredients and suggests what to cook.",
  );
  await expect(top.getByRole("link", { name: "Try the demo" })).toHaveAttribute("href", "/#demo-kasep");
  await expect(top.getByRole("link", { name: "Next story: Arabicara" })).toHaveAttribute("href", "/projects/arabicara");
});

test("the poster shows the big result, its caption and one numbered mark per step", async ({ page }) => {
  await page.goto("/projects/kasep");
  const poster = page.locator("[data-poster]");
  await expect(poster).toContainText("AI recipe app");
  await expect(poster.locator("[data-poster-big]")).toHaveText("Live");
  await expect(poster.locator("[data-poster-big]")).not.toHaveClass(/\bsm\b/);
  await expect(poster).toContainText("MVP running on AWS");
  await expect(poster.locator("[data-trail] i")).toHaveText(["1", "2", "3"]);
  const tags = page.locator("#s-top .portrait-tag");
  await expect(tags).toHaveText(["Fullstack AI Engineer2025", "Solo build"]);

  await page.goto("/projects/subscription-payments-payouts");
  await expect(page.locator("[data-poster-big]")).toHaveText("In & out");
  await expect(page.locator("[data-poster-big]")).toHaveClass(/\bsm\b/);
  await expect(page.locator("[data-trail] i")).toHaveText(["1", "2", "3", "4"]);
  await expect(page.locator("#s-top .portrait-tag")).toHaveText(["Backend Developer, part-time2026", "Team project"]);
});

test("a project with no role, year or team has no tags and fewer number tiles", async ({ page }) => {
  await page.goto("/projects/lead-discovery-automation");
  await expect(page.locator("#s-top .portrait-tag")).toHaveCount(0);
  await expect(page.locator("#s-top .glance-tile")).toHaveText(["4steps from input to result", "3tools in the stack"]);
});

test("the number tiles give year, team, steps and stack size", async ({ page }) => {
  await page.goto("/projects/kasep");
  await expect(page.locator("#s-top .glance-tile")).toHaveText([
    "2025project year",
    "Solobuilt on my own",
    "3steps from input to result",
    "6tools in the stack",
  ]);
  await page.goto("/projects/arabicara");
  await expect(page.locator("#s-top .glance-tile").nth(1)).toHaveText("Teambuilt as part of a team");
});

test("the problem sits beside what was built", async ({ page }) => {
  const kasep = byslug("kasep");
  await page.goto("/projects/kasep");
  const why = page.locator("#s-why");
  await expect(why).toContainText(kasep.card.problem);
  const panes = why.locator("[data-pane]");
  await expect(panes).toHaveCount(2);
  await expect(panes.nth(0)).toContainText("Before");
  await expect(panes.nth(0)).toContainText(kasep.problem);
  await expect(panes.nth(1)).toContainText("What I built");
  await expect(panes.nth(1)).toContainText(kasep.solution);
  await expect(panes.nth(1)).toHaveAttribute("data-lit", "");
  await expect(panes.nth(0)).not.toHaveAttribute("data-lit", "");
});

test("how it works lists the steps, the whole stack and the extra line", async ({ page }) => {
  const kasep = byslug("kasep");
  await page.goto("/projects/kasep");
  const how = page.locator("#s-how");
  await expect(how).toContainText("Each step in plain words, with the technology behind it.");
  for (const step of kasep.showcase.steps) await expect(how).toContainText(step.title);
  // The whole stack row under the step-through (the panel above has its own step chips).
  await expect(how.locator(".demo-foot .facts li")).toHaveText(kasep.technical.stack);
  await expect(how).toContainText("The whole service is containerised with Docker.");
});

test("results put each label over its result, and only Kasep has the screenshot", async ({ page }) => {
  const kasep = byslug("kasep");
  await page.goto("/projects/kasep");
  await expect(page.locator("#s-results")).toContainText(kasep.card.result);
  await expect(page.locator("[data-result-label]")).toHaveText(["Live", "Real time", "One step"]);
  await expect(page.locator("#s-results .win p")).toHaveText(kasep.results);
  const shot = page.getByAltText(/Screenshot of the live Kasep app/);
  await expect(shot).toBeVisible();
  // Through next/image, cropped to a phone-shaped frame.
  expect(await shot.getAttribute("srcset")).toContain("/_next/image");
  const box = await page.locator("[data-shot]").boundingBox();
  expect(box!.width).toBeCloseTo(190, 0);
  expect(box!.height / box!.width).toBeCloseTo(860 / 415, 1);
  await expect(page.locator("#s-results")).toContainText("This one is live");

  await page.goto("/projects/arabicara");
  await expect(page.locator("[data-result-label]")).toHaveText(["Generated speech", "Thousands", "Photo to text"]);
  await expect(page.locator("[data-shot]")).toHaveCount(0);
});

test("decisions set what was chosen against what it cost", async ({ page }) => {
  const kasep = byslug("kasep");
  await page.goto("/projects/kasep");
  const choices = page.locator("#s-choices");
  await expect(choices).toContainText("What I chose, and what each choice cost.");
  const panes = choices.locator("[data-pane]");
  await expect(panes.nth(0)).toContainText("What I chose");
  await expect(panes.nth(0)).toHaveAttribute("data-lit", "");
  await expect(panes.nth(0).locator("li")).toHaveText(kasep.technical.decisions!);
  await expect(panes.nth(1)).toContainText("What it cost");
  await expect(panes.nth(1).locator("li")).toHaveText(kasep.technical.tradeOffs!);
});

test("what I learned quotes the lesson beside the next steps", async ({ page }) => {
  const kasep = byslug("kasep");
  await page.goto("/projects/kasep");
  const learned = page.locator("#s-learned");
  await expect(learned.locator("[data-quote]")).toHaveText(kasep.technical.lessons!);
  await expect(learned).toContainText("Next steps");
  await expect(learned.locator("li")).toHaveText(kasep.technical.nextSteps!);
});

test("a story with less data shows fewer parts and a shorter menu", async ({ page }) => {
  await page.goto("/projects/lead-discovery-automation");
  await expect(page.locator("main h2")).toHaveText(["The problem", "How it works", "Results"]);
  await expect(page.locator("[data-nav] a")).toHaveText(["Overview", "The problem", "How it works", "Results"]);
  await expect(page.locator("#s-choices, #s-learned")).toHaveCount(0);
});

test("the next story is one card, and the links go round all five", async ({ page }) => {
  for (const [i, slug] of SLUGS.entries()) {
    const next = byslug(SLUGS[(i + 1) % SLUGS.length]);
    await page.goto(`/projects/${slug}`);
    const card = page.locator("[data-next-story]");
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute("href", `/projects/${next.slug}`);
    await expect(card).toContainText("Next story");
    await expect(card).toContainText(next.title);
    await expect(card).toContainText(next.showcase.pitch);
    await expect(card).toContainText(next.showcase.big);
  }
});

test("the end of a story leads back and into its own demo", async ({ page }) => {
  await page.goto("/projects/arabicara");
  const end = page.locator("#s-next");
  await expect(end.getByRole("link", { name: "Back to the portfolio" })).toHaveAttribute("href", "/#projects");
  await expect(end.getByRole("link", { name: "Try the Arabicara demo" })).toHaveAttribute("href", "/#demo-arabicara");
});

test("a part's menu link takes the reader there and is marked as current", async ({ page }) => {
  await page.goto("/projects/kasep");
  await hydrated(page);
  await page.locator("[data-nav] a", { hasText: "Results" }).click();
  await expect(page).toHaveURL(/#s-results$/);
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveText("Results");
});

test("on a phone the story has its own bottom bar and no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/projects/subscription-payments-payouts");
  const dock = page.locator("[data-dock] a");
  await expect(dock).toHaveText(["Portfolio", "Try the demo", "Next story"]);
  expect(await dock.evaluateAll((els) => els.map((el) => el.getAttribute("href")))).toEqual([
    "/#projects",
    "/#demo-subscription-payments-payouts",
    "/projects/kasep",
  ]);
  await expect(page.locator("[data-dock]")).toBeVisible();
  await expect(page.locator("[data-cloud-dock]")).toBeHidden();
  for (const el of await dock.all()) expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expectNoHorizontalScroll(page);
});

test("the bottom bar is hidden where the side menu shows", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects/kasep");
  await expect(page.locator("[data-dock]")).toBeHidden();
  await expect(page.locator("[data-cloud-dock]")).toBeVisible();
});

for (const width of [390, 768, 1180, 1440]) {
  test(`no story scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of SLUGS) {
      await page.goto(`/projects/${slug}`);
      await expectNoHorizontalScroll(page);
    }
  });
}

test("on a phone the poster sits above the words and the parts stack", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/projects/kasep");
  const poster = (await page.locator("[data-poster]").boundingBox())!;
  const h1 = (await page.locator("h1").boundingBox())!;
  expect(poster.y + poster.height).toBeLessThan(h1.y);
  expect(Math.abs(poster.width - poster.height)).toBeLessThan(2);
  const panes = page.locator("#s-why [data-pane]");
  const [a, b] = [(await panes.nth(0).boundingBox())!, (await panes.nth(1).boundingBox())!];
  expect(b.y).toBeGreaterThan(a.y + a.height - 1);
});

test("on a wide screen the words sit beside the poster and the parts sit side by side", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects/kasep");
  const poster = (await page.locator("[data-poster]").boundingBox())!;
  const h1 = (await page.locator("h1").boundingBox())!;
  expect(poster.x).toBeGreaterThan(h1.x + 100);
  expect(poster.height / poster.width).toBeCloseTo(5 / 4, 1);
  // The hero is a two-column grid: the number tiles take a full row under both columns.
  const glance = (await page.locator("#s-top .glance").boundingBox())!;
  expect(glance.y).toBeGreaterThan(poster.y + poster.height);
  expect(glance.x).toBeLessThanOrEqual(h1.x + 1);
  expect(glance.x + glance.width).toBeGreaterThanOrEqual(poster.x + poster.width - 1);
  const panes = page.locator("#s-why [data-pane]");
  const [a, b] = [(await panes.nth(0).boundingBox())!, (await panes.nth(1).boundingBox())!];
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
  expect(await page.locator("#s-results .win").evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().y))).size)).toBe(1);
});

test("the small links are thumb-sized on a touch screen", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1180, height: 820 } });
  const page = await context.newPage();
  await page.goto("/projects/kasep");
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
  const links = page.locator("[data-cloud-dock] a, #s-top .story-crumb a");
  const heights = await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights.length).toBe(1 + 6 + 5 + 1);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  await context.close();
});

test("everything a reader needs is in the server HTML", async ({ request }) => {
  const kasep = byslug("kasep");
  const html = (await (await request.get("/projects/kasep")).text()).replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
  for (const text of [
    kasep.showcase.pitch,
    kasep.problem,
    kasep.solution,
    ...kasep.results,
    ...kasep.technical.decisions!,
    ...kasep.technical.tradeOffs!,
    kasep.technical.lessons!,
    ...kasep.technical.nextSteps!,
    ...kasep.showcase.steps.map((s) => s.title),
  ]) {
    expect(html, text).toContain(text);
  }
});

test("the page title names the project and its result", async ({ page }) => {
  await page.goto("/projects/kasep");
  await expect(page).toHaveTitle(/^Kasep: Live MVP on AWS \| Danny Suggi Saputra$/);
});

// Through `request`, not `page`: the browser logs every 404 response as a
// console error, which the shared fixture treats as a failure.
test("an unknown story is a 404", async ({ request }) => {
  const res = await request.get("/projects/nope");
  expect(res.status()).toBe(404);
});

test("the story page passes an accessibility scan", async ({ page }) => {
  for (const slug of ["kasep", "lead-discovery-automation"]) {
    await page.goto(`/projects/${slug}`);
    const report = await new AxeBuilder({ page }).analyze();
    expect(report.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  }
});

test("under reduced motion the next-story card does not lift on hover", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects/kasep");
  const card = page.locator("[data-next-story]");
  await card.hover();
  expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
});

// The 404 page is the site's own: indigo, one heading, a way back, and the
// layout's skip link has a target. A fresh context, not `page`: the browser
// logs the 404 response as a console error, which the shared fixture fails on.
test("an unknown story shows the site's own not-found page with a way back", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const res = await page.goto("/projects/nope");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText("Page not found");
  await expect(page.locator("main#main")).toHaveCount(1);
  await expect(page.locator('main a[href="/"]')).toHaveText("Back to the portfolio");
  const colours = await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).backgroundColor,
    body: getComputedStyle(document.body).backgroundColor,
  }));
  expect(colours.html).not.toBe("rgb(255, 255, 255)");
  expect(colours.body).not.toBe("rgb(255, 255, 255)");
  // The story route names its own miss ("Story not found"), not Next's "404: ...".
  await expect(page).toHaveTitle(/^Story not found \| /);
  // Any other unknown address gets the same page.
  expect((await page.goto("/nope"))?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Page not found");
  await expect(page).toHaveTitle(/^Page not found \| /);
  await context.close();
});

test("the payment study links directly into the independent exercise", async ({ page }) => {
  await page.goto("/projects/subscription-payments-payouts");
  await expect(page.getByRole("link", { name: /Download SQLite/ })).toHaveAttribute("href", "/payout-example.sql");
  await page.getByRole("link", { name: /Simulate a timeout/ }).click();
  await expect(page.getByRole("button", { name: "Lose response" })).toBeInViewport();
});

test("the screening study exposes every synthetic label behind its comparison", async ({ page }) => {
  await page.goto("/projects/ai-screening-service");
  await expect(page.getByRole("table")).toContainText("3/4 · 3/4");
  const examples = page.locator(".sample-review");
  await examples.locator("summary").click();
  await expect(examples.locator("li")).toHaveCount(30);
});
