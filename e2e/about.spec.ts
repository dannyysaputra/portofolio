import { test, expect, expectNoHorizontalScroll } from "./fixtures";

test("About opens the page with Danny himself", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("I build whole products. Try one.");
  await expect(page.locator("#about")).toContainText("Hi, I'm Danny Suggi Saputra");
  const img = page.getByAltText("Portrait of Danny Suggi Saputra");
  await expect(img).toBeVisible();
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("[data-glance] b")).toHaveText(["5", "4", "23", "Top 13", "3.87"]);
  expect(await page.locator("[data-glance] a").evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(["#projects", "#experience", "#skills", "#awards", "#experience"]);
  await expect(page.getByRole("link", { name: "Try my projects" })).toHaveAttribute("href", "#projects");
  await expect(page.getByRole("link", { name: "Get in touch" })).toHaveAttribute("href", "#contact");
});

// Beyond the plan's test: the exact copy, the heading wiring, the portrait at
// both layouts, and the tilt staying still when motion is not wanted.
test("the tiles, the study line and the portrait tags read as in the prototype", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("[data-glance] a")).toHaveText([
    /^5\s*projects you can try$/,
    /^4\s*companies, two of them right now$/,
    /^23\s*skills, each tied to real work$/,
    /^Top 13\s*of 650\+ teams at Hackfest$/,
    /^3\.87\s*GPA out of 4\.00$/,
  ]);
  await expect(page.locator("#about")).toContainText(
    "Informatics Engineering, UIN Sunan Gunung Djati Bandung · Aug 2022 – Jul 2026 · GPA 3.87 / 4.00",
  );
  await expect(page.locator("#about")).toContainText(
    "I'm a product engineer based in Bandung, Indonesia. I work on backend systems, AI automation, and the product around them.",
  );
  await expect(page.locator("[data-cloud-anchor] .portrait-tag")).toHaveText([/^Product Engineer\s*Solve Education!$/, /^Bandung\s*Indonesia$/]);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("#about")).toHaveAttribute("aria-labelledby", "about-title");
  await expect(page.locator("h1")).toHaveAttribute("id", "about-title");
});

test("the portrait sits beside the words on desktop and above them on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  let portrait = await box("[data-cloud-anchor]");
  let heading = await box("h1");
  expect(portrait.x).toBeGreaterThan(heading.x + heading.width - 1);
  expect(portrait.width).toBeLessThanOrEqual(400);
  const desktop = await box('img[alt="Portrait of Danny Suggi Saputra"]');
  expect(desktop.height / desktop.width).toBeCloseTo(1.25, 1);

  await page.setViewportSize({ width: 390, height: 780 });
  portrait = await box("[data-cloud-anchor]");
  heading = await box("h1");
  expect(portrait.y + portrait.height).toBeLessThanOrEqual(heading.y);
  expect(portrait.width).toBeLessThanOrEqual(250);
  const phone = await box('img[alt="Portrait of Danny Suggi Saputra"]');
  expect(phone.height / phone.width).toBeCloseTo(1, 1);
  // The second tag has no room on a phone; the first stays.
  await expect(page.locator("[data-cloud-anchor] .portrait-tag")).toHaveCount(2);
  await expect(page.locator("[data-cloud-anchor] .portrait-tag").nth(0)).toBeVisible();
  await expect(page.locator("[data-cloud-anchor] .portrait-tag").nth(1)).toBeHidden();
});

for (const width of [390, 768, 1180, 1440]) {
  test(`About fits the page at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    await expectNoHorizontalScroll(page);
    // Nothing in About, floating tags included, pokes out of the viewport.
    const overflow = await page.locator("#about *").evaluateAll((els) =>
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
  expect(heights.length).toBe(7);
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
