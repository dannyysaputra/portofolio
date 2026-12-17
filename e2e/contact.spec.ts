import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

const EMAIL = "dannysaputra3003@gmail.com";
const contact = (page: Page) => page.locator("#contact");
const copyButton = (page: Page) => contact(page).getByRole("button");

/** The text the visitor has selected, as the browser reports it. */
const selectedText = (page: Page) => page.evaluate(() => getSelection()?.toString() ?? "");

/** Freezes the page's timers, so only `clock.runFor` moves them. Needs `clock.install()` before the page loads. */
const stopClock = async (page: Page) => page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));

test("contact shows the availability line, the three links, the address and a working copy button", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const section = contact(page);
  await expect(section).toContainText("I’m looking for a full-time backend role, remote from Indonesia or based in Bandung. I’d consider Jakarta for the right role. I’m also open to part-time work and projects");

  const whatsapp = section.getByRole("link", { name: "WhatsApp" });
  expect(await whatsapp.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/6289531519787/);
  await expect(whatsapp).toHaveAttribute("data-track", "whatsapp_click");
  await expect(whatsapp).toHaveAttribute("data-track-location", "contact");
  await expect(section.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://linkedin.com/in/dannyysaputra");
  await expect(section.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/dannyysaputra");

  await expect(section.getByText(EMAIL, { exact: true })).toBeVisible();

  await section.getByRole("button", { name: "Copy email" }).click();
  await expect(copyButton(page)).toHaveText("Copied");
});

test("the section has its heading and names itself by it", async ({ page }) => {
  await page.goto("/");
  await expect(contact(page).getByRole("heading", { level: 2 })).toHaveText("Contact");
  await expect(contact(page)).toHaveAttribute("aria-labelledby", "contact-title");
  await expect(page.locator("#contact-title")).toHaveText("Contact");
  await expect(contact(page).locator("p").first()).toHaveText("I’m looking for a full-time backend role, remote from Indonesia or based in Bandung. I’d consider Jakarta for the right role. I’m also open to part-time work and projects.");
});

test("the three links come in order, WhatsApp filled in brass, and open in a new tab", async ({ page }) => {
  await page.goto("/");
  const links = contact(page).locator("[data-contact-links] a");
  await expect(links).toHaveText(["WhatsApp", "LinkedIn", "GitHub"]);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    expect(await link.getAttribute("rel")).toContain("noopener");
  }
  const fills = await links.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundColor));
  expect(fills[0]).toBe("rgb(217, 164, 65)");
  expect(fills[1]).toBe("rgba(0, 0, 0, 0)");
  expect(fills[2]).toBe("rgba(0, 0, 0, 0)");
  // The WhatsApp message is filled in for the visitor.
  expect(await links.first().getAttribute("href")).toContain("?text=");
});

test("the address is a mail link, and both mail controls report the contact section", async ({ page }) => {
  await page.goto("/");
  const address = contact(page).getByRole("link", { name: EMAIL });
  await expect(address).toHaveAttribute("href", `mailto:${EMAIL}`);
  await expect(address).toHaveAttribute("data-track", "email_click");
  await expect(address).toHaveAttribute("data-track-location", "contact");
  await expect(copyButton(page)).toHaveAttribute("data-track", "email_copy");
  await expect(copyButton(page)).toHaveAttribute("data-track-location", "contact");
  await expect(copyButton(page)).toHaveAttribute("type", "button");
});

test("copying puts the address on the clipboard and reports the click", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await page.goto("/");
  await page.evaluate(() => navigator.clipboard.writeText("something else"));
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
  await expect.poll(() => sent).toEqual([{ event: "email_copy", location: "contact", path: "/" }]);
});

test("the button goes back to its label a moment after copying", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.clock.install();
  await page.goto("/");
  await stopClock(page);
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveText("Copied");
  await page.clock.runFor(2100);
  await expect(copyButton(page)).toHaveText("Copied");
  await page.clock.runFor(200);
  await expect(copyButton(page)).toHaveText("Copy email");
});

test("a second press restarts the wait instead of cutting it short", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.clock.install();
  await page.goto("/");
  await stopClock(page);
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveText("Copied");
  await page.clock.runFor(1500);
  await copyButton(page).click();
  // 1.5s after the second press the first press's wait is long over.
  await page.clock.runFor(1500);
  await expect(copyButton(page)).toHaveText("Copied");
  await page.clock.runFor(800);
  await expect(copyButton(page)).toHaveText("Copy email");
});

test("when the clipboard is blocked the address is selected and the button says so", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("blocked")) },
    });
  });
  await page.goto("/");
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveText("Selected, now copy it");
  expect(await selectedText(page)).toBe(EMAIL);
});

test("when the browser has no clipboard at all the address is still selected", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  });
  await page.goto("/");
  await copyButton(page).click();
  await expect(copyButton(page)).toHaveText("Selected, now copy it");
  expect(await selectedText(page)).toBe(EMAIL);
});

test("the copy button works from the keyboard and shows its focus", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await contact(page).getByRole("link", { name: EMAIL }).focus();
  await page.keyboard.press("Tab");
  await expect(copyButton(page)).toBeFocused();
  const outline = await copyButton(page).evaluate((el) => {
    const style = getComputedStyle(el);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  await expect(copyButton(page)).toHaveText("Copied");
});

test("the result of copying is announced", async ({ page }) => {
  await page.goto("/");
  expect(await copyButton(page).locator("[aria-live=polite]").count()).toBe(1);
});

test("the links, the address and the button are in the page before any script runs", async ({ browser, request }) => {
  const html = await (await request.get("/")).text();
  const start = html.indexOf('id="contact"');
  expect(start).toBeGreaterThan(-1);
  const section = html.slice(start, html.indexOf("</section>", start));
  expect(section).toContain("I’m looking for a full-time backend role, remote from Indonesia or based in Bandung. I’d consider Jakarta for the right role. I’m also open to part-time work and projects.");
  expect(section).toContain("https://wa.me/6289531519787");
  expect(section).toContain("https://linkedin.com/in/dannyysaputra");
  expect(section).toContain("https://github.com/dannyysaputra");
  expect(section).toContain(`mailto:${EMAIL}`);
  expect(section).toContain("Copy email");
  // Control: the scan is not matching everything.
  expect(section).not.toContain("Selected, now copy it</");

  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#contact").getByRole("link", { name: EMAIL })).toBeVisible();
  await expect(page.locator("#contact [data-contact-links] a")).toHaveCount(3);
  await context.close();
});

for (const width of [390, 768, 1180, 1440]) {
  test(`contact fits a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await contact(page).scrollIntoViewIfNeeded();
    await expectNoHorizontalScroll(page);
    const overflow = await contact(page).evaluate((section) => {
      const limit = document.documentElement.clientWidth;
      return [...section.querySelectorAll("*")]
        .map((el) => el.getBoundingClientRect())
        .filter((box) => box.width > 0 && (box.left < 0 || box.right > limit + 0.5)).length;
    });
    expect(overflow).toBe(0);
  });
}

test("a long address wraps instead of widening a very narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 240, height: 700 });
  await page.goto("/");
  // The words themselves, not the link's box: the box can shrink while its text runs on past it.
  const text = await contact(page)
    .getByRole("link", { name: EMAIL })
    .evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const { left, right } = range.getBoundingClientRect();
      return { left, right, lines: range.getClientRects().length };
    });
  expect(text.left).toBeGreaterThanOrEqual(0);
  expect(text.right).toBeLessThanOrEqual(240);
  expect(text.lines).toBeGreaterThan(1);
  await expectNoHorizontalScroll(page);
});

const controlHeights = (page: Page) =>
  contact(page)
    .locator("a, button")
    .evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().height)));

test("every control in contact is thumb-sized on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  const heights = await controlHeights(page);
  expect(heights).toHaveLength(5);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
});

test.describe("on a touch tablet", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 } });
  test("every control in contact is thumb-sized", async ({ page }) => {
    await page.goto("/");
    const heights = await controlHeights(page);
    expect(heights).toHaveLength(5);
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  });
});

test("with a mouse the copy button is the small outline pill", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const look = await copyButton(page).evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      height: el.getBoundingClientRect().height,
      radius: parseFloat(style.borderTopLeftRadius),
      border: `${style.borderTopWidth} ${style.borderTopStyle}`,
    };
  });
  expect(look.height).toBeLessThan(44);
  expect(look.height).toBeGreaterThanOrEqual(24);
  expect(look.border).toBe("1px solid");
  expect(look.radius).toBeGreaterThanOrEqual(look.height / 2);
});

test("contact no longer carries the placeholder height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const height = await contact(page).evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeLessThan(900 * 0.6);
});
