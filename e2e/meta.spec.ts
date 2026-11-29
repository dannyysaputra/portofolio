import { readFileSync } from "node:fs";
import type { APIRequestContext, Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { profile } from "../data/profile";

/**
 * The social image URL in the HTML is absolute on the live domain
 * (metadataBase). Fetch the same path from the build under test instead.
 */
async function fetchOgImage(page: Page, request: APIRequestContext) {
  const content = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(content, "og:image has a URL").toBeTruthy();
  const url = new URL(content!);
  expect(url.origin).toBe(new URL(profile.siteUrl).origin);
  const res = await request.get(url.pathname + url.search);
  return res;
}

/** Width and height from a PNG's IHDR chunk. */
function pngSize(body: Buffer) {
  expect(body.subarray(1, 4).toString("latin1")).toBe("PNG");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test("home title and description are the portfolio's, not the sales page's", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Danny Suggi Saputra — Product Engineer");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", profile.intro);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", profile.intro);
});

test("home has a social image that is a real 1200 by 630 PNG", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /\S/);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(1);
  const res = await fetchOgImage(page, request);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toMatch(/^image\//);
  expect(pngSize(await res.body())).toEqual({ width: 1200, height: 630 });
});

test("a story page keeps its own title and still has the social image", async ({ page, request }) => {
  await page.goto("/projects/kasep");
  await expect(page).toHaveTitle("Kasep: Live MVP on AWS | Danny Suggi Saputra");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Kasep: Live MVP on AWS");
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute("content", "Kasep: Live MVP on AWS");
  await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(1);
  const res = await fetchOgImage(page, request);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toMatch(/^image\//);
});

test("the sales wording and the old static social image are gone", async ({ request }) => {
  const html = await (await request.get("/")).text();
  // Positive control: the scan reads the real page.
  expect(html).toContain(profile.name);
  expect(html).not.toContain("Turn hours of manual work");
  expect((await request.get("/og-image.png")).status()).toBe(404);
});

test("the JSON-LD names the person as a Product Engineer", async ({ page }) => {
  await page.goto("/");
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(raw ?? "{}");
  expect(data["@type"]).toBe("Person");
  expect(data.jobTitle).toBe("Product Engineer");
  expect(data.name).toBe(profile.name);
});

// The image cannot read CSS variables, so it spells out its colours. They must
// stay the tokens' colours: indigo ground, cream text, brass accent.
test("the social image uses the token colours", async () => {
  const css = readFileSync("app/globals.css", "utf8");
  const og = readFileSync("app/opengraph-image.tsx", "utf8");
  for (const token of ["--color-bg", "--color-fg", "--color-accent", "--color-muted"]) {
    const value = css.match(new RegExp(`${token}:\\s*(#[0-9a-f]{3,8})`, "i"))?.[1];
    expect(value, `${token} is defined`).toBeTruthy();
    expect(og.toLowerCase(), `${token} ${value}`).toContain(`"${value!.toLowerCase()}"`);
  }
  const literals = og.match(/#[0-9a-f]{3,8}\b/gi) ?? [];
  const tokenValues = [...css.matchAll(/--color-[a-z0-9-]+:\s*(#[0-9a-f]{3,8})/gi)].map((m) => m[1].toLowerCase());
  expect(literals.length).toBeGreaterThan(0);
  for (const lit of literals) expect(tokenValues).toContain(lit.toLowerCase());
});

// The browser chrome colour is metadata, which cannot read CSS variables either.
test("the browser theme colour is the page background token", async ({ page }) => {
  const css = readFileSync("app/globals.css", "utf8");
  const bg = css.match(/--color-bg:\s*(#[0-9a-f]{3,8})/i)?.[1];
  expect(bg, "--color-bg is defined").toBeTruthy();
  await page.goto("/");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", new RegExp(`^${bg}$`, "i"));
});
