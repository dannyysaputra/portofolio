import { test, expect, expectNoHorizontalScroll } from "./fixtures";

test("the opener identifies Danny, his focus and his availability", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".wordmark")).toHaveText("Danny Suggi Saputra");
  await expect(page.locator("h1")).toHaveText("Backend Engineer Payments & AI automation");
  await expect(page.locator("#about")).toHaveAttribute("aria-labelledby", "about-title");
  await expect(page.locator("h1")).toHaveAttribute("id", "about-title");
  const intro = page.locator("#about");
  for (const word of ["Open to full-time roles", "Remote or Bandung, Indonesia", "Node.js and Python", "Wise"]) {
    await expect(intro).toContainText(word);
  }
  for (const word of ["Solve Education", "Studyo", "GPA", "UIN Sunan Gunung Djati", "salary"]) {
    await expect(intro).not.toContainText(word);
  }
  const img = page.getByAltText("Portrait of Danny Suggi Saputra");
  await expect(img).toBeVisible();
  await img.evaluate((el: HTMLImageElement) => el.decode());
  await expect(page.locator("[data-glance] b")).toHaveText(["Wise API", "~50 per day", "Kafka", "Top 13"]);
  expect(await page.locator("[data-glance] a").evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual([
    "#demo-subscription-payments-payouts", "#demo-lead-discovery-automation", "#experience", "#awards",
  ]);
  await expect(page.locator('[data-nav] a[href="#contact"]')).toBeVisible();
});

test("the CV downloads and the primary link selects payouts even after exploring another project", async ({ page }) => {
  await page.goto("/");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download CV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Danny_Suggi_Saputra_CV.pdf");
  expect(await file.failure()).toBeNull();
  await page.locator("[data-glance] a").nth(1).click();
  await expect(page.getByRole("tab", { selected: true })).toContainText("Lead discovery");
  await page.getByRole("link", { name: "Try payout demo" }).click();
  await expect(page.getByRole("tab", { selected: true })).toContainText("Payments & payouts");
});

test("the portrait sits beside the words on desktop and above them on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  let portrait = await box("[data-cloud-anchor]");
  let heading = await box("h1");
  expect(portrait.x).toBeGreaterThan(heading.x + heading.width - 1);
  expect(portrait.width).toBeLessThanOrEqual(460);
  const desktop = await box('img[alt="Portrait of Danny Suggi Saputra"]');
  expect(desktop.height / desktop.width).toBeCloseTo(1, 1);

  await page.setViewportSize({ width: 390, height: 780 });
  portrait = await box("[data-cloud-anchor]");
  heading = await box("h1");
  expect(portrait.y + portrait.height).toBeLessThanOrEqual(heading.y);
  expect(portrait.width).toBeLessThanOrEqual(250);
  const phone = await box('img[alt="Portrait of Danny Suggi Saputra"]');
  expect(phone.height / phone.width).toBeCloseTo(1, 1);
  await expect(page.getByRole("link", { name: "Download CV" })).toBeInViewport();
});

for (const width of [390, 768, 1180, 1440]) {
  test(`About fits the page at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    await expectNoHorizontalScroll(page);
    // Nothing in About, excluding the clipped photo and its SVG drawing, pokes out of the viewport.
    const overflow = await page.locator("#about :is(a, h1, p, .portrait, .highlights)").evaluateAll((els) =>
      els
        .filter((el) => getComputedStyle(el).display !== "none")
        .map((el) => ({ tag: el.className || el.tagName, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => rect.width > 0 && (rect.left < -0.5 || rect.right > document.documentElement.clientWidth + 0.5))
        .map(({ tag }) => String(tag)),
    );
    expect(overflow).toEqual([]);
  });
}

test("every tile and button is at least 44px tall on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  const heights = await page.locator("#about a").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights.length).toBe(9);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
});

const tiltOf = (page: import("@playwright/test").Page) =>
  page.locator("[data-cloud-anchor] .tilt").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--tilt-ry"));

test("the portrait leans toward the mouse, up to ten degrees", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const frame = (await page.locator("[data-cloud-anchor] .tilt").boundingBox())!;
  await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2);
  await page.mouse.move(frame.x + frame.width - 2, frame.y + frame.height / 2);
  await expect.poll(async () => parseFloat(await tiltOf(page))).toBeGreaterThan(8);
  expect(parseFloat(await tiltOf(page))).toBeLessThanOrEqual(10);
  const transform = await page.locator("[data-cloud-anchor] .tilt").evaluate((el) => getComputedStyle(el).transform);
  expect(transform).toContain("matrix3d");
});

test("under reduced motion the portrait stays flat", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const frame = (await page.locator("[data-cloud-anchor] .tilt").boundingBox())!;
  await page.mouse.move(frame.x + frame.width - 2, frame.y + frame.height / 2);
  await page.waitForTimeout(150);
  expect(await page.locator("[data-cloud-anchor] .tilt").evaluate((el) => getComputedStyle(el).transform)).toBe("none");
});

test("under reduced motion a tile does not slide when pointed at", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const duration = () => page.locator("[data-glance] a").first().evaluate((el) => getComputedStyle(el).transitionDuration);
  // With motion allowed the tile does ease, so the check below can fail.
  expect(await duration()).not.toMatch(/^0s(, 0s)*$/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await duration()).toMatch(/^0s(, 0s)*$/);
});
