import { test, expect } from "./fixtures";

test("page uses the indigo ground, the display face and the brass accent", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe("rgb(15, 26, 46)");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1")!).fontFamily)).toContain("Bricolage Grotesque");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim().toLowerCase())).toBe("#d9a441");
});

// The glow belongs to the root, so the browser paints it on the whole canvas.
// On `body` it stops with a hard edge where a short page (the 404) ends.
test("the page glow is painted on the root, not cut off at the end of a short page", async ({ page }) => {
  await page.goto("/");
  const images = await page.evaluate(() => ({
    root: getComputedStyle(document.documentElement).backgroundImage,
    body: getComputedStyle(document.body).backgroundImage,
  }));
  expect(images.root).toContain("radial-gradient");
  expect(images.body).toBe("none");
});
