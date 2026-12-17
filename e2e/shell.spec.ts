import { test, expect, expectNoHorizontalScroll } from "./fixtures";

test("desktop shows the masthead and section links", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("[data-nav] a")).toHaveText(["About", "Projects", "Experience", "Skills", "Awards", "Contact"]);
  await expect(page.locator("[data-dock]")).toBeHidden();
});

test("phone shows the bottom bar instead", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  await expect(page.locator("[data-dock] a")).toHaveText(["About", "Projects", "Experience", "Skills", "Awards"]);
  await expect(page.locator('[data-nav] a:visible')).toHaveText(["Contact"]);
});

test("the menu follows the scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('[data-nav] a[href="#skills"]').click();
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toContainText("Skills");
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveText("Contact");
});

for (const width of [390, 768, 1180, 1440]) {
  test(`no sideways scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    await expectNoHorizontalScroll(page);
  });
}

// Beyond the plan's tests: the breakpoint edge, the bottom bar's own marker,
// leaving the end of the page, and the landmarks the skip link depends on.
test("the full header shows above 900px and the bottom bar at 900px and below", async ({ page }) => {
  await page.setViewportSize({ width: 901, height: 800 });
  await page.goto("/");
  await expect(page.locator("[data-nav] a:visible")).toHaveCount(6);
  await expect(page.locator("[data-dock]")).toBeHidden();
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(page.locator('[data-nav] a:visible')).toHaveText(["Contact"]);
  await expect(page.locator("[data-dock]")).toBeVisible();
});

test("the bottom bar follows the scroll position and has thumb-sized targets", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  await page.locator('[data-dock] a[href="#experience"]').click();
  await expect(page.locator('[data-dock] a[aria-current="true"]')).toHaveText("Experience");
  const heights = await page.locator("[data-dock] a").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
});

test("scrolling back up from the end moves the menu off Contact", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  // Wait for hydration and font metrics before measuring the bottom of the document.
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveText("About");
  await page.evaluate(() => document.fonts.ready);
  // A short last section never reaches the band on its own.
  await page.addStyleTag({ content: "#contact { min-height: 0 !important; }" });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveText("Contact");
  // A small step up stays inside Awards, so no section crosses the band.
  await page.evaluate(() => scrollBy(0, -60));
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveText(/^Awards/);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveText("About");
  await expect(page.locator('[data-nav] a[aria-current="true"]')).toHaveCount(1);
});

test("six sections in order, one main landmark, and a skip link that reaches it", async ({ page }) => {
  await page.goto("/");
  expect(await page.locator("main > section").evaluateAll((els) => els.map((el) => `${el.id}:${el.getAttribute("data-cloud-shape")}`))).toEqual([
    "about:0",
    "projects:1",
    "experience:2",
    "skills:3",
    "awards:4",
    "contact:5",
  ]);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.locator("main")).toHaveAttribute("id", "main");
  await expect(page.locator("[data-cloud-dock]")).toHaveCount(0);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveAttribute("href", "#main");
});

test("a story page still has its main landmark", async ({ page }) => {
  await page.goto("/projects/kasep");
  await expect(page.locator("main#main")).toHaveCount(1);
});

// A tablet on its side is wide enough for the side menu and has no mouse.
test("every header link is thumb-sized on a touch screen", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1180, height: 820 } });
  const page = await context.newPage();
  await page.goto("/");
  expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
  const heights = await page.locator(".masthead a").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights.length).toBe(7);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  await context.close();
});
