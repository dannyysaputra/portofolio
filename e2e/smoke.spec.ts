import { test, expect } from "./fixtures";

test("home renders one h1", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
});

test("an existing story renders", async ({ page }) => {
  await page.goto("/projects/kasep");
  await expect(page.locator("h1")).toContainText("Kasep");
});
