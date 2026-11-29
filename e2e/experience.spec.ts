import { test, expect, expectNoHorizontalScroll } from "./fixtures";

test("the slider moves through time", async ({ page }) => {
  await page.goto("/#experience");
  const slider = page.getByLabel("Month on the timeline");
  await expect(page.locator('[data-row][data-active="true"]')).toHaveCount(2);
  await slider.fill("14");
  await expect(page.locator("[data-month]")).toHaveText("December 2025");
  await expect(page.locator('[data-row="m101"]')).toHaveAttribute("data-active", "true");
  await expect(page.locator('[data-row="solve"]')).toHaveAttribute("data-active", "false");
  await slider.press("ArrowLeft");
  await expect(page.locator("[data-month]")).toHaveText("November 2025");
});
test("a month link lands on that month", async ({ page }) => {
  await page.goto("/#when-2025-12");
  await expect(page.locator("[data-month]")).toHaveText("December 2025");
  await expect(page.locator("#experience")).toBeInViewport();
});
test("rows carry the result and the link to the project", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-row="m101"]')).toContainText("50% lower system latency");
  await expect(page.locator('[data-row="studyo"] a')).toHaveAttribute("href", "#demo-subscription-payments-payouts");
  await page.setViewportSize({ width: 390, height: 780 });
  await expectNoHorizontalScroll(page);
});

// Beyond the plan's tests.

/** The month the server built the page in, as the timeline writes it. */
const nowLabel = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", month: "long", year: "numeric" }).format(new Date());

test("the section opens on the current month and says so", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#experience h2")).toHaveText("Experience");
  await expect(page.locator("#experience")).toContainText("Four companies since October 2024, all started while I was still at university.");
  await expect(page.locator("#experience")).toContainText("Drag the slider to move through time.");
  await expect(page.locator("[data-month]")).toHaveText(nowLabel);
  await expect(page.locator("[data-month-sentence]")).toHaveText(
    /^Right now: Product Engineer at Solve Education! and part-time Backend Developer at Studyo\.io/,
  );
  const slider = page.getByLabel("Month on the timeline");
  await expect(slider).toHaveAttribute("aria-valuetext", nowLabel);
  expect(await slider.evaluate((el: HTMLInputElement) => [el.min, el.value === el.max])).toEqual(["0", true]);
  await expect(page.locator('[data-row="solve"]')).toHaveAttribute("data-active", "true");
  await expect(page.locator('[data-row="studyo"]')).toHaveAttribute("data-active", "true");
  await expect(page.locator('[data-row="solve"] h3')).toContainText("Now");
  await expect(page.locator('[data-row="m101"] h3')).not.toContainText("Now");
});

test("each month has its own sentence, and the degree row lights up while it runs", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByLabel("Month on the timeline");
  await slider.fill("14");
  await expect(page.locator("[data-month-sentence]")).toHaveText(
    "Backend Developer at PT Muslim Seratus Satu, while studying Informatics Engineering. This is also the year I built Kasep, Arabicara and AI Screening Service.",
  );
  await expect(slider).toHaveAttribute("aria-valuetext", "December 2025");
  await expect(page.locator('[data-row="study"]')).toHaveAttribute("data-active", "true");
  await expect(page.locator('[data-row][data-active="true"]')).toHaveCount(2);
  await slider.fill("0");
  await expect(page.locator("[data-month]")).toHaveText("October 2024");
  await expect(page.locator('[data-row="medisoft"]')).toHaveAttribute("data-active", "true");
  await slider.fill("8");
  await expect(page.locator("[data-month]")).toHaveText("June 2025");
  await expect(page.locator('[data-row][data-active="true"]')).toHaveCount(1);
  await expect(page.locator("[data-month-sentence]")).toHaveText(/^Studying Informatics Engineering at UIN Sunan Gunung Djati Bandung\./);
});

test("all five rows read in full in the server HTML, before any script runs", async ({ request }) => {
  const html = (await (await request.get("/")).text()).replace(/<!-- -->/g, "");
  for (const text of [
    "Solve Education!",
    "Product engineering and workflow automation for an education technology organization.",
    "Apr 2026 – now",
    "Backend Developer, part-time",
    "Try what I built there",
    "Nov 2025 – Dec 2025 · 2 months",
    "50% lower system latency",
    "Oct 2024 – Mar 2025 · 6 months",
    "Near-100% data accuracy",
    "Hospital information system (SIMRS) in Vue.js and Laravel, with lab-equipment integration.",
    "Aug 2022 – Jul 2026 · GPA 3.87 / 4.00",
    "My degree. It started before this timeline begins.",
  ]) {
    expect(html, text).toContain(text.replace(/&/g, "&amp;"));
  }
  // Control: the check can fail.
  expect(html).not.toContain("Oct 2024 – Mar 2025 · 7 months");
});

test("bars and the cursor sit where the dates say", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const slider = page.getByLabel("Month on the timeline");
  const months = Number(await slider.getAttribute("max")) + 1;
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  const inner = await box('[data-row="m101"] .track-in');
  const bar = await box('[data-row="m101"] .bar');
  // PT Muslim Seratus Satu: months 13 and 14 of the timeline.
  expect((bar.x - inner.x) / inner.width).toBeCloseTo(13 / months, 2);
  expect(bar.width / inner.width).toBeCloseTo(2 / months, 2);
  // A current job runs to the right edge.
  const solveInner = await box('[data-row="solve"] .track-in');
  const solveBar = await box('[data-row="solve"] .bar');
  expect(solveBar.x + solveBar.width).toBeCloseTo(solveInner.x + solveInner.width, 0);
  // The cursor is on the same line in every row and follows the slider.
  await slider.fill("0");
  const first = await box('[data-row="m101"] .cursor');
  expect(first.x + first.width / 2).toBeCloseTo(inner.x, 0);
  await slider.fill(String(months - 1));
  const last = await box('[data-row="study"] .cursor');
  expect(last.x + last.width / 2).toBeCloseTo(inner.x + inner.width, 0);
  // Year marks: 2025 is three months in.
  const tick = await box(".scale-in span:first-child");
  await expect(page.locator(".scale-in span").first()).toHaveText("2025");
  expect((tick.x + tick.width / 2 - inner.x) / inner.width).toBeCloseTo(3 / months, 2);
});

test("a hash that asks for nothing real is ignored", async ({ page }) => {
  for (const hash of ["#when-9999-99", "#when-2031-01", "#when-2024-09", "#demo-nope", "#when-<script>"]) {
    await page.goto("/");
    await page.goto(`/${hash}`);
    await expect(page.getByLabel("Month on the timeline")).toHaveAttribute("aria-valuetext", nowLabel);
    await expect(page.locator("[data-month]")).toHaveText(nowLabel);
    expect(await page.evaluate(() => scrollY), hash).toBe(0);
  }
});

test("a month link works after the page has loaded, and again after the slider moved", async ({ page }) => {
  await page.goto("/");
  // The probe goes in only once React has hydrated, and outside the markup it
  // hydrates: a node slipped into #about before then is a hydration mismatch
  // (React error #418), which the fixture's console guard fails on.
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
  await page.evaluate(() => {
    const box = document.createElement("div");
    const link = document.createElement("a");
    link.href = "#when-2025-01";
    link.textContent = "January";
    link.id = "probe";
    box.append(link);
    document.body.append(box);
  });
  await page.locator("#probe").click();
  await expect(page.locator("[data-month]")).toHaveText("January 2025");
  await expect(page.locator("#experience")).toBeInViewport();
  await page.getByLabel("Month on the timeline").fill("14");
  await expect(page.locator("[data-month]")).toHaveText("December 2025");
  // Same link, same hash: the browser fires no hashchange.
  await page.locator("#probe").click();
  await expect(page.locator("[data-month]")).toHaveText("January 2025");
  await page.goBack();
  await page.evaluate(() => (location.hash = "#when-2026-02"));
  await expect(page.locator("[data-month]")).toHaveText("February 2026");
});

for (const width of [390, 768, 1180, 1440]) {
  test(`nothing in Experience sticks out of the page at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    await expectNoHorizontalScroll(page);
    const out = await page.locator("#experience *").evaluateAll((els) =>
      els
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0 && (box.left < -0.5 || box.right > document.documentElement.clientWidth + 0.5))
        .map(({ el, box }) => `${el.tagName}.${el.className} ${Math.round(box.left)}..${Math.round(box.right)}`),
    );
    expect(out).toEqual([]);
    // Every row shows its words and its bar.
    for (const id of ["solve", "studyo", "m101", "medisoft", "study"]) {
      await expect(page.locator(`[data-row="${id}"] h3`)).toBeVisible();
      await expect(page.locator(`[data-row="${id}"] .bar`)).toBeVisible();
    }
  });
}

test("on a phone the slider and the project link are thumb-sized", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/");
  const slider = await page.getByLabel("Month on the timeline").boundingBox();
  expect(slider!.height).toBeGreaterThanOrEqual(44);
  const link = await page.locator('[data-row="studyo"] a').boundingBox();
  expect(link!.height).toBeGreaterThanOrEqual(44);
  await context.close();
});

test("at phone width the project link is thumb-sized whatever the pointer says", async ({ page }) => {
  // No touch emulation: a narrow screen alone is enough, as for every other control on the page.
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  const link = await page.locator('[data-row="studyo"] a').boundingBox();
  expect(link!.height).toBeGreaterThanOrEqual(44);
  const slider = await page.getByLabel("Month on the timeline").boundingBox();
  expect(slider!.height).toBeGreaterThanOrEqual(44);
});

test("under reduced motion the bars change without a transition", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await page.locator('[data-row="m101"] .bar').evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
});

// A month link scrolls to the timeline and moves it. Focus has to follow to
// the slider: nothing carries the id `when-YYYY-MM`, so the browser would
// leave it on the link, now off screen.
test("a month link moves keyboard focus to the slider", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
  await page.getByRole("button", { name: /^Laravel/ }).click();
  const link = page.locator('[data-proof] a[href="#when-2025-03"]');
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-month]")).toHaveText("March 2025");
  await expect(page.getByLabel("Month on the timeline")).toBeFocused();
});

test("opening the page on a month link does not take the focus", async ({ page }) => {
  await page.goto("/#when-2025-12");
  await expect(page.locator("[data-month]")).toHaveText("December 2025");
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});
