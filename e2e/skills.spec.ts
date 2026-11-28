import { test, expect, expectNoHorizontalScroll } from "./fixtures";

test("a skill shows where it was used", async ({ page }) => {
  await page.goto("/#skills");
  await expect(page.locator("[data-proof] h3")).toHaveText("Where I used Python");
  await expect(page.locator("[data-proof] li")).toHaveCount(3);
  await page.getByRole("button", { name: /^Kafka/ }).click();
  await expect(page.locator("[data-proof] li")).toHaveCount(1);
  await expect(page.locator("[data-proof]")).toContainText("PT Muslim Seratus Satu");
  await page.locator("[data-proof] a").click();
  await expect(page.locator("[data-month]")).toHaveText("December 2025");
});
test("on a phone the proof opens right under the tapped group", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/#skills");
  await page.getByRole("button", { name: /^Wise API/ }).click();
  await expect(page.locator("[data-proof]")).toBeInViewport();
});

// Beyond the plan's tests.

const chips = "#skills button[aria-pressed]";

test("the section says what it is and lists every skill in its group", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#skills");
  await expect(section.locator("h2")).toHaveText("Skills");
  await expect(section).toContainText("No star ratings. Every skill here points to a project or a job where I used it.");
  await expect(section).toContainText("Pick a skill to see the proof.");
  await expect(section.locator("[data-skill-group] > h3")).toHaveText([
    "Web and backend",
    "AI and automation",
    "Data",
    "Payments",
    "Cloud and servers",
  ]);
  await expect(page.locator(chips)).toHaveCount(23);
  await expect(section.locator("[data-skill-group]").nth(3).locator("button")).toHaveText([
    /^In-app purchases\s*1$/,
    /^Subscriptions\s*1$/,
    /^Wise API\s*1$/,
  ]);
  // The number on a chip is how many proofs it has.
  await expect(page.getByRole("button", { name: /^REST APIs/ })).toHaveText(/^REST APIs\s*3$/);
  await expect(page.locator("#skills h1")).toHaveCount(0);
});

test("exactly one skill is picked at a time, starting with the first", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(`${chips}[aria-pressed="true"]`)).toHaveText(/^Python/);
  await page.getByRole("button", { name: /^YOLO/ }).click();
  await expect(page.locator(`${chips}[aria-pressed="true"]`)).toHaveCount(1);
  await expect(page.locator(`${chips}[aria-pressed="true"]`)).toHaveText(/^YOLO/);
  await expect(page.locator(`${chips}[aria-pressed="false"]`)).toHaveCount(22);
  await expect(page.locator("[data-proof] h3")).toHaveText("Where I used YOLO");
  await expect(page.locator("[data-proof]")).toHaveCount(1);
});

test("each proof names its kind, its source and what was done there", async ({ page }) => {
  await page.goto("/");
  const items = page.locator("[data-proof] li");
  await expect(items.nth(0)).toHaveText(/^Project\s*Kasep\s*The ingredient-detection service is written in Python\.\s*Try the project$/);
  await expect(items.nth(1)).toContainText("AI Screening Service");
  await expect(items.nth(2)).toContainText("Lead-discovery automation");
  await expect(items.nth(0).locator("a")).toHaveAttribute("href", "#demo-kasep");

  await page.getByRole("button", { name: /^REST APIs/ }).click();
  await expect(items).toHaveCount(3);
  await expect(items.nth(2)).toHaveText(
    /^Job\s*PT Muslim Seratus Satu\s*REST APIs for real-time data sync and notifications\.\s*See it on the timeline$/,
  );
  await expect(items.nth(2).locator("a")).toHaveAttribute("href", "#when-2025-12");

  await page.getByRole("button", { name: /^Laravel/ }).click();
  await expect(items.locator("a")).toHaveAttribute("href", "#when-2025-03");
});

test("the certification proof leads to the awards", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Linux/ }).click();
  const item = page.locator("[data-proof] li");
  await expect(item).toHaveText(
    /^Certification\s*Red Hat\s*Red Hat Certified System Administrator \(RHCSA\), Dec 2023\.\s*See it in awards$/,
  );
  await item.locator("a").click();
  await expect(page).toHaveURL(/#awards$/);
  await expect(page.locator("#awards")).toBeInViewport();
});

test("the first skill's proof is in the page before any script runs", async ({ request }) => {
  const html = await (await request.get("/")).text();
  // Rendered markup, not the data the page ships for the other skills.
  expect(html).toMatch(/<p[^>]*>The ingredient-detection service is written in Python\.<\/p>/);
  expect(html).toMatch(/<a[^>]*href="#demo-kasep"[^>]*>Try the project<\/a>/);
  expect(html).toMatch(/Where I used\s*(<!-- -->)?\s*<em[^>]*>Python<\/em>/);
  // Control: the same pattern for a skill that needs a click finds nothing.
  expect(html).not.toMatch(/<em[^>]*>Kafka<\/em>/);
  expect(html).not.toMatch(/<p[^>]*>Hosts the live MVP\.<\/p>/);
});

test("the panel is announced politely and skills work from the keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-proof]")).toHaveAttribute("aria-live", "polite");
  const docker = page.getByRole("button", { name: /^Docker/ });
  await docker.focus();
  await page.keyboard.press("Enter");
  await expect(docker).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-proof] h3")).toHaveText("Where I used Docker");
  // Focus stays on the chip, so the next arrow or Tab continues from there.
  await expect(docker).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.locator("[data-proof] h3")).toHaveText("Where I used AWS EC2");
});

test("on a desktop the proof sits beside the groups and stays in view", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  // Reduced motion makes the jump to the section instant, so positions are settled when measured.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#skills");
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  for (const name of [/^Python/, /^Wise API/, /^Linux/]) {
    await page.getByRole("button", { name }).click();
    const proof = await box("[data-proof]");
    const groups = await page.locator("[data-skill-group]").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top + window.scrollY };
      }),
    );
    for (const group of groups) expect(group.right).toBeLessThanOrEqual(proof.x);
    // Groups stay in one column, in order, whichever one the panel follows in the markup.
    expect(new Set(groups.map((g) => Math.round(g.left))).size).toBe(1);
    expect(groups.map((g) => g.top)).toEqual([...groups.map((g) => g.top)].sort((a, b) => a - b));
    // Top of the panel lines up with the first group (page coordinates; the panel may be stuck).
    const firstTop = groups[0].top - (await page.evaluate(() => window.scrollY));
    expect(proof.y).toBeGreaterThanOrEqual(Math.min(firstTop, 24) - 1);
    expect(proof.y).toBeLessThanOrEqual(Math.max(firstTop, 24) + 1);
    expect(proof.y + proof.height).toBeLessThanOrEqual(800);
  }
});

test("the groups do not spread apart when the proof is taller than they are", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/#skills");
  const gaps = () =>
    page.locator("[data-skill-group]").evaluateAll((els) => {
      const rects = els.map((el) => el.getBoundingClientRect());
      return rects.slice(1).map((r, i) => Math.round(r.top - rects[i].bottom));
    });
  const before = await gaps();
  // Make the panel far taller than the five groups.
  await page.locator("[data-proof]").evaluate((el) => {
    (el as HTMLElement).style.minHeight = "1400px";
  });
  expect(await gaps()).toEqual(before);
  expect(new Set(before).size).toBe(1);
});

test("on a phone the proof is directly under the group that was tapped, not at the end", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/#skills");
  const order = () =>
    page.locator("#skills [data-skill-group], #skills [data-proof]").evaluateAll((els) =>
      els
        .map((el) => ({ top: el.getBoundingClientRect().top, name: el.hasAttribute("data-proof") ? "proof" : el.querySelector("h3")!.textContent }))
        .sort((a, b) => a.top - b.top)
        .map((entry) => entry.name),
    );
  expect(await order()).toEqual(["Web and backend", "proof", "AI and automation", "Data", "Payments", "Cloud and servers"]);
  await page.getByRole("button", { name: /^BigQuery/ }).click();
  expect(await order()).toEqual(["Web and backend", "AI and automation", "Data", "proof", "Payments", "Cloud and servers"]);
  await page.getByRole("button", { name: /^Linux/ }).click();
  expect(await order()).toEqual(["Web and backend", "AI and automation", "Data", "Payments", "Cloud and servers", "proof"]);
  const proof = (await page.locator("[data-proof]").boundingBox())!;
  const group = (await page.locator("[data-skill-group]").last().boundingBox())!;
  expect(proof.y).toBeGreaterThanOrEqual(group.y + group.height);
  expect(proof.y - (group.y + group.height)).toBeLessThanOrEqual(24);
  expect(await page.locator("[data-proof]").evaluate((el) => getComputedStyle(el).position)).toBe("static");
});

for (const width of [390, 768, 1180, 1440]) {
  test(`the skills fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#skills");
    await page.getByRole("button", { name: /^Google Cloud Storage/ }).click();
    await expectNoHorizontalScroll(page);
    const outside = await page.locator("#skills *").evaluateAll(
      (els, vw) =>
        els
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.left < -0.5 || r.right > vw + 0.5);
          })
          .map((el) => el.className || el.tagName),
      width,
    );
    expect(outside).toEqual([]);
  });
}

test("on a phone every skill and proof link is a thumb-sized target", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/#skills");
  const heights = await page.locator(`${chips}, [data-proof] a`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights).toHaveLength(23 + 3);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
});

test("on a touch tablet in landscape the targets are thumb-sized too", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/#skills");
  const heights = await page.locator(`${chips}, [data-proof] a`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(heights).toHaveLength(23 + 3);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  await context.close();
});

test("under reduced motion a skill does not slide on hover", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#skills");
  const chip = page.getByRole("button", { name: /^Vue\.js/ });
  await chip.hover();
  const style = await chip.evaluate((el) => {
    const s = getComputedStyle(el);
    return { transform: s.transform, duration: s.transitionDuration };
  });
  expect(style.transform).toBe("none");
  expect(style.duration).toMatch(/^0s(, 0s)*$/);
});

test("with motion allowed a skill lifts on hover", async ({ page }) => {
  await page.goto("/#skills");
  const chip = page.getByRole("button", { name: /^Vue\.js/ });
  await chip.hover();
  await expect.poll(() => chip.evaluate((el) => getComputedStyle(el).transform)).toBe("matrix(1, 0, 0, 1, 0, -2)");
});
