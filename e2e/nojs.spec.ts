import type { Browser, Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { awards, certifications, experience, profile } from "../data/profile";
import { contactLinks } from "../data/contact";
import { projects } from "../data/projects";
import { skillGroups } from "../data/skills";

/**
 * Task 27 (Review Focus 3): with JavaScript off, every fact is still on the
 * page. Next.js also puts the page's data in inline scripts (the RSC payload),
 * so a plain search of the HTML would pass even if nothing were rendered.
 * The text below is read from the document with every script, style and
 * template removed, which leaves only what a visitor without JavaScript sees.
 */

async function withoutJs(browser: Browser, path: string, check: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  try {
    const page = await context.newPage();
    await page.goto(path);
    // Control: the page's scripts really did not run. With JavaScript on, the
    // first inline script defines this array.
    expect(await page.evaluate(() => typeof (self as unknown as { __next_f?: unknown }).__next_f)).toBe("undefined");
    await check(page);
  } finally {
    await context.close();
  }
}

/**
 * The text a visitor without JavaScript can read: every text node whose element
 * is rendered. Scripts, styles and templates are never rendered, and neither is
 * anything `hidden`, `display: none` or `visibility: hidden` (a closed panel the
 * page would only open with JavaScript). The case is the source's, not the
 * CSS text-transform's.
 */
function renderedText(page: Page) {
  return page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const parts: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (el && el.checkVisibility({ visibilityProperty: true })) parts.push(node.textContent ?? "");
    }
    return parts.join("").replace(/\s+/g, " ");
  });
}

test("with JavaScript off, the home page still holds every project, job, skill, award and contact", async ({ browser }) => {
  await withoutJs(browser, "/", async (page) => {
    const text = await renderedText(page);
    // Control: the scripts were really stripped (this name exists only in them).
    expect(text).not.toContain("__next_f");

    const skills = skillGroups.flatMap((group) => group.skills.map((skill) => skill.name));
    expect(projects).toHaveLength(5);
    expect(experience).toHaveLength(4);
    expect(skills).toHaveLength(23);

    const expected = [
      ...projects.map((p) => p.title),
      ...experience.map((job) => job.company),
      ...skills,
      "Top 13",
      "Top 100",
      "3rd Winner",
      "RHCSA",
      profile.email,
    ];
    expect(expected.filter((want) => !text.includes(want))).toEqual([]);
    // The award values above are the data's own, not made up here.
    expect([...awards, ...certifications].map((award) => award.big).sort()).toEqual(
      ["3rd Winner", "RHCSA", "Top 100", "Top 13"].sort(),
    );

    const hrefs = await page.locator("#contact a[href]").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    expect(contactLinks).toHaveLength(3);
    for (const link of contactLinks) expect(hrefs).toContain(link.href);
    expect(hrefs).toContain(`mailto:${profile.email}`);
  });
});

test("with JavaScript off, a story page still holds its problem, solution and all three results", async ({ browser }) => {
  const arabicara = projects.find((p) => p.slug === "arabicara")!;
  expect(arabicara.results).toHaveLength(3);
  await withoutJs(browser, "/projects/arabicara", async (page) => {
    const text = await renderedText(page);
    const expected = [arabicara.problem, arabicara.solution, ...arabicara.results];
    expect(expected.filter((want) => !text.includes(want.replace(/\s+/g, " ")))).toEqual([]);
  });
});
