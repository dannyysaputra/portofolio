import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

const SLUGS = ["subscription-payments-payouts", "lead-discovery-automation", "ai-screening-service", "arabicara", "kasep"];
const tabs = '#projects [role="tablist"] [role="tab"]';
const selected = `${tabs}[aria-selected="true"]`;
/** The one demo that is on screen. */
const open = "#projects [data-demo]:not([hidden])";
const tab = (page: Page, name: RegExp) => page.locator("#projects").getByRole("tab", { name });

/**
 * Opens the home page and waits until its script has taken over the tabs.
 * Before that, a click, a key press or a hash change can go unanswered, which
 * shows up as a test that fails only when the machine is busy.
 */
async function home(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/**
 * Opens a project and waits until its demo is on screen. A click that lands
 * before the page's script is ready can be lost or arrive late, and a demo
 * other than the first loads its code on demand; a test that moves on at
 * once would act on the demo that was open before.
 */
/**
 * Stops the page's timers before it loads. The Kasep demo takes its first
 * photo by itself 900ms after it appears; a test that reads a demo as it is
 * before any run holds the clock still. Call before `home()`.
 */
async function stopClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
}

async function pick(page: Page, name: RegExp) {
  await expect(async () => {
    await tab(page, name).click();
    await expect(tab(page, name)).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
  }).toPass();
  await expect(page.locator(`${open} [data-sim]`)).toBeVisible();
}

test("five projects in tabs, Payments & payouts open, with one way into its story", async ({ page }) => {
  await home(page);
  await expect(page.locator(tabs)).toHaveText([
    /^Payments & payouts\s*Wise API · BigQuery$/,
    /^Lead discovery\s*Company research$/,
    /^AI Screening\s*CV scoring$/,
    /^Arabicara\s*Audio for learners$/,
    /^Kasep\s*AI recipe app$/,
  ]);
  await expect(page.locator(selected)).toHaveCount(1);
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator(`${open} [data-story-link]`)).toHaveCount(1);
  await expect(page.locator(`${open} [data-story-link]`)).toHaveAttribute("href", "/projects/subscription-payments-payouts");
});

// Beyond the plan's test.

test("the section says what it is and what to try", async ({ page }) => {
  await home(page);
  const section = page.locator("#projects");
  await expect(section.locator("h2")).toHaveText("Projects");
  await expect(section).toHaveAttribute("aria-labelledby", "projects-title");
  await expect(section).toContainText("Each demo runs on sample data.");
  await expect(section).toContainText("Pick a project, change the input, and run it.");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(section.locator("h1")).toHaveCount(0);
  // The floor that held the empty section open is gone.
  expect((await section.getAttribute("class")) ?? "").not.toContain("min-h-");
});

test("the open demo shows the project, its steps, its facts and the simulation line", async ({ page }) => {
  await stopClock(page);
  await home(page, "/#demo-kasep");
  const demo = page.locator(open);
  await expect(demo).toHaveAttribute("data-demo", "kasep");
  await expect(demo.locator("h3")).toHaveText("Kasep");
  await expect(demo).toContainText("Take a photo of what's in your kitchen. Kasep recognises the ingredients and suggests what to cook.");
  await expect(demo.locator("[data-demo-meta]")).toHaveText("AI recipe app · 2025 · built solo");
  await expect(demo.locator("[data-play] > div > h4")).toHaveText(["Your kitchen", "What happens behind it"]);
  await expect(demo).toContainText("Put up to six ingredients on the board, then take the photo.");
  await expect(demo).toContainText("The same three steps the real app runs, shown as they happen.");

  const steps = demo.locator("[data-step]");
  await expect(steps).toHaveText([
    /^The photo goes to the server\s*Waiting for a photo\.$/,
    /^A model I trained finds each ingredient\s*Nothing found yet\.$/,
    /^Recipes that use them come back\s*No recipes yet\.$/,
  ]);
  expect(await steps.evaluateAll((els) => els.map((el) => el.getAttribute("data-state")))).toEqual(["idle", "idle", "idle"]);

  await expect(demo.locator("[data-facts] > *")).toHaveText(["Live MVP on AWS", "Python", "YOLO", "OpenCV", "FastAPI", "Docker", "AWS EC2"]);
  await expect(demo.locator("[data-sim]")).toHaveText(
    "This is a simulation with sample ingredients and recipes. The real app reads an actual photo with a custom-trained image model.",
  );
  await expect(demo.locator("[data-status]")).not.toHaveCount(0);
  await expect(demo.locator("[data-note]")).toHaveAttribute("aria-live", "polite");
});

test("the teaser names the story, what is inside and how long it takes", async ({ page }) => {
  await home(page, "/#demo-kasep");
  const teaser = page.locator(`${open} [data-story-link]`);
  await expect(teaser).toHaveText(
    /^The story behind it\s*How I built and shipped Kasep on my own\s*Inside: the problem, how it works, the results, the decisions and what they cost, and what I learned\.\s*1-minute read\.\s*Read the story$/,
  );
  await expect(teaser).toHaveAttribute("data-track", "story_open");
  await expect(teaser).toHaveAttribute("data-track-location", "kasep");
  expect(await teaser.evaluate((el) => el.tagName)).toBe("A");

  await pick(page, /^Lead discovery/);
  const other = page.locator(`${open} [data-story-link]`);
  await expect(other).toHaveAttribute("href", "/projects/lead-discovery-automation");
  await expect(other).toHaveAttribute("data-track-location", "lead-discovery-automation");
  await expect(other).toContainText("How about 50 lookups a day stopped being manual work");
  await expect(other).toContainText("Inside: the problem, how it works, and the results. 1-minute read.");
});

test("the teaser opens the story and reports it", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await home(page);
  await pick(page, /^Arabicara/);
  await page.locator(`${open} [data-story-link]`).click();
  await expect(page).toHaveURL(/\/projects\/arabicara$/);
  await expect(page.locator("h1")).toContainText("Arabicara");
  await expect.poll(() => sent).toEqual([{ event: "story_open", location: "arabicara", path: "/" }]);
});

test("picking a tab shows that project and keeps the ones already opened", async ({ page }) => {
  await home(page, "/#demo-kasep");
  // One place per project from the start; only the open one holds a demo.
  await expect(page.locator("#projects [data-demo]")).toHaveCount(5);
  await expect(page.locator("#projects [data-story-link]")).toHaveCount(1);

  await pick(page, /^AI Screening/);
  await expect(page.locator(selected)).toHaveCount(1);
  await expect(page.locator(selected)).toHaveText(/^AI Screening/);
  await expect(page.locator(open)).toHaveCount(1);
  await expect(page.locator(open)).toHaveAttribute("data-demo", "ai-screening-service");
  await expect(page.locator(`${open} h3`)).toHaveText("AI Screening Service");
  await expect(page.locator(`${open} [data-demo-meta]`)).toHaveText(
    "CV screening for a recruitment platform · 2025 · backend and AI engineer in a team",
  );
  await expect(page.locator(`${open} [data-story-link]`)).toHaveCount(1);
  // Kasep is still there, out of sight.
  await expect(page.locator('#projects [data-demo="kasep"][hidden] [data-story-link]')).toHaveCount(1);
  await expect(page.locator("#projects [data-story-link]")).toHaveCount(2);

  await pick(page, /^Kasep/);
  await expect(page.locator(open)).toHaveAttribute("data-demo", "kasep");
  await expect(page.locator("#projects [data-story-link]")).toHaveCount(2);
  await expect(page.locator('#projects [data-demo="ai-screening-service"]')).toBeHidden();
});

test("every project shows its own simulation line and step count", async ({ page }) => {
  await stopClock(page);
  await home(page);
  const expected: [RegExp, string, number][] = [
    [/^Kasep/, "This is a simulation with sample ingredients and recipes.", 3],
    [/^Arabicara/, "This is a simulation with six sample words.", 3],
    [/^AI Screening/, "This is a simulation with three sample CVs and a simple match count.", 3],
    [/^Lead discovery/, "This is a simulation with five made-up companies.", 4],
    [/^Payments & payouts/, "This is a simulation. Prices and the 70% payout share are sample numbers, not Studyo's.", 4],
  ];
  for (const [name, sim, steps] of expected) {
    await pick(page, name);
    await expect(page.locator(`${open} [data-sim]`)).toContainText(sim);
    await expect(page.locator(`${open} [data-sim]`)).toBeVisible();
    await expect(page.locator(`${open} [data-step]`)).toHaveCount(steps);
    await expect(page.locator(`${open} [data-step][data-state="idle"]`)).toHaveCount(steps);
    await expect(page.locator(`${open} [data-story-link]`)).toHaveCount(1);
  }
  await expect(page.locator("#projects [data-sim]")).toHaveCount(5);
});

test("the tabs are a real tab list: names, panels and one stop for the Tab key", async ({ page }) => {
  await home(page);
  const list = page.locator('#projects [role="tablist"]');
  await expect(list).toHaveCount(1);
  await expect(list).toHaveAttribute("aria-label", "Projects");
  const wiring = await page.locator(tabs).evaluateAll((els) =>
    els.map((el) => {
      const panel = document.getElementById(el.getAttribute("aria-controls") ?? "");
      return {
        button: el.tagName === "BUTTON" && el.getAttribute("type") === "button",
        selected: el.getAttribute("aria-selected"),
        tabIndex: (el as HTMLElement).tabIndex,
        panelRole: panel?.getAttribute("role"),
        panelSlug: panel?.getAttribute("data-demo"),
        panelNamedBy: panel?.getAttribute("aria-labelledby") === el.id,
      };
    }),
  );
  expect(wiring).toEqual(
    SLUGS.map((slug, index) => ({
      button: true,
      selected: index === 0 ? "true" : "false",
      tabIndex: index === 0 ? 0 : -1,
      panelRole: "tabpanel",
      panelSlug: slug,
      panelNamedBy: true,
    })),
  );
});

test("the arrow keys move through the tabs and wrap around", async ({ page }) => {
  await home(page);
  await tab(page, /^Payments & payouts/).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(selected)).toHaveText(/^Lead discovery/);
  await expect(tab(page, /^Lead discovery/)).toBeFocused();
  await expect(page.locator(open)).toHaveAttribute("data-demo", "lead-discovery-automation");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(selected)).toHaveText(/^Kasep/);
  await expect(tab(page, /^Kasep/)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await page.keyboard.press("End");
  await expect(page.locator(selected)).toHaveText(/^Kasep/);
  await page.keyboard.press("Home");
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(tab(page, /^Payments & payouts/)).toBeFocused();
  // Up and Down belong to the page: they scroll it and leave the tabs alone.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(tab(page, /^Payments & payouts/)).toBeFocused();
  // Only the selected tab is a stop for the Tab key.
  expect(await page.locator(tabs).evaluateAll((els) => els.map((el) => (el as HTMLElement).tabIndex))).toEqual([0, -1, -1, -1, -1]);
  await expect(page.locator(selected)).toHaveCount(1);
});

test("a tab shows a brass focus ring from the keyboard", async ({ page }) => {
  await home(page);
  await tab(page, /^Payments & payouts/).focus();
  await page.keyboard.press("ArrowRight");
  const ring = await tab(page, /^Lead discovery/).evaluate((el) => {
    const style = getComputedStyle(el);
    return { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
  });
  expect(ring).toEqual({ style: "solid", width: "2px", color: "rgb(217, 164, 65)" });
});

test("a link to a demo opens it and brings the projects into view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await home(page, "/#demo-arabicara");
  await expect(page.locator(selected)).toHaveText(/^Arabicara/);
  await expect(page.locator(open)).toHaveAttribute("data-demo", "arabicara");
  await expect(page.locator("#projects h2")).toBeInViewport();
  await expect.poll(() => page.locator("#projects").evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeLessThan(60);

  // Later, from further down the page, another link asks for another demo.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator("#projects h2")).not.toBeInViewport();
  await page.evaluate(() => {
    location.hash = "#demo-subscription-payments-payouts";
  });
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator("#projects h2")).toBeInViewport();
});

test("a link to a demo that does not exist changes nothing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await home(page);
  await pick(page, /^Arabicara/);
  // From the foot of the page, so a wrong jump to the projects would show.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(500);
  for (const hash of ["#demo-nope", "#demo-", "#demo-KASEP", "#demo-kasep/x", "#when-9999-99"]) {
    await page.evaluate(async (value) => {
      location.hash = value;
      // Let the hash change be delivered and the page repaint.
      await new Promise((done) => setTimeout(done, 50));
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, hash);
    await expect(page.locator(selected)).toHaveText(/^Arabicara/);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  }
  // The same page still answers a good link.
  await page.evaluate(() => {
    location.hash = "#demo-kasep";
  });
  await expect(page.locator(selected)).toHaveText(/^Kasep/);
  await expect(page.locator("#projects h2")).toBeInViewport();
});

test("opening the page on an unknown demo link shows Payments & payouts at the top", async ({ page }) => {
  await home(page, "/#demo-nope");
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator("h1")).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("a skill's proof and a job's link both open the project they name", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await home(page);
  await page.getByRole("button", { name: /^Wise API/ }).click();
  await page.locator("[data-proof] a").click();
  await expect(page).toHaveURL(/#demo-subscription-payments-payouts$/);
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator("#projects h2")).toBeInViewport();

  // Pick another tab by hand, then use the same link again: it still works.
  await pick(page, /^Kasep/);
  await page.locator("[data-proof] a").click();
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator("#projects h2")).toBeInViewport();

  await pick(page, /^Kasep/);
  await page.locator('#experience a[href="#demo-subscription-payments-payouts"]').click();
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator("#projects h2")).toBeInViewport();
});

test("the tabs, the Payments & payouts demo and a list of every story are in the page before any script runs", async ({ browser, request }) => {
  const html = (await (await request.get("/")).text()).replace(/<!-- -->/g, "");
  const start = html.indexOf('id="projects"');
  expect(start).toBeGreaterThan(-1);
  const section = html.slice(start, html.indexOf("</section>", start));
  for (const name of ["Kasep", "Arabicara", "AI Screening", "Lead discovery", "Payments &amp; payouts"]) {
    expect(section).toContain(`>${name}<`);
  }
  expect(section).toContain("This is a simulation. Prices and the 70% payout share are sample numbers");
  expect(section).toContain("How money comes in and goes out with no manual transfers");
  expect(section).toContain('href="/projects/subscription-payments-payouts"');
  // Control: a demo that has not been opened is not rendered.
  expect(section).not.toContain("This is a simulation with six sample words.");

  const list = /<noscript>([\s\S]*?)<\/noscript>/.exec(section)?.[1] ?? "";
  expect(list.match(/<a /g) ?? []).toHaveLength(5);
  for (const slug of SLUGS) expect(list).toContain(`href="/projects/${slug}"`);

  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  const links = page.locator("#projects [data-story-list] a");
  await expect(links).toHaveText([
    "Subscriptions & automated payouts: I process purchases and subscriptions, automate payouts through Wise and send transaction records to BigQuery for admin reporting.",
    "Lead-discovery automation: Finding potential clients meant about 50 company lookups a day, done by hand. This pipeline does the research and writes every company up the same way.",
    "AI Screening Service: Recruiters used to read every CV by hand. This service reads each CV against the job and returns a fit score with the skills it found.",
    "Arabicara: Learners who can't see the screen depend on audio. The pipeline I built makes the audio for every word automatically, so nobody records it by hand.",
    "Kasep: Take a photo of what's in your kitchen. Kasep recognises the ingredients and suggests what to cook.",
  ]);
  for (const link of await links.all()) await expect(link).toBeVisible();
  expect(await links.evaluateAll((els) => els.map((el) => el.getAttribute("href")))).toEqual(SLUGS.map((slug) => `/projects/${slug}`));
  await expect(page.locator(`${open} [data-sim]`)).toBeVisible();
  await links.nth(1).click();
  await expect(page).toHaveURL(/\/projects\/lead-discovery-automation$/);
  await context.close();
});

test("with script running the story list is not shown twice", async ({ page }) => {
  await home(page);
  await expect(page.locator("#projects [data-story-list]")).toHaveCount(0);
});

/** How many columns the demo's play area has, and whether the steps span them all. */
async function playLayout(page: Page) {
  return page.locator(`${open} [data-play]`).evaluate((play) => {
    const boxes = [...play.children].map((el) => el.getBoundingClientRect());
    // The children that sit beside the first one make up the first row.
    const firstRow = boxes.filter((box) => Math.abs(box.top - boxes[0].top) < 1);
    const behind = boxes[boxes.length - 1];
    const area = play.getBoundingClientRect();
    return {
      children: boxes.length,
      columns: firstRow.length,
      behindIsFullWidth: Math.abs(behind.width - area.width) < 1,
      behindBelowDevice: behind.top >= boxes[1].bottom - 1,
    };
  });
}

test("the demo has three columns on a wide screen, two on a narrow desktop and one on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await home(page);
  expect(await playLayout(page)).toEqual({ children: 3, columns: 3, behindIsFullWidth: false, behindBelowDevice: false });
  await page.setViewportSize({ width: 1180, height: 900 });
  expect(await playLayout(page)).toEqual({ children: 3, columns: 2, behindIsFullWidth: true, behindBelowDevice: true });
  await page.setViewportSize({ width: 390, height: 780 });
  expect(await playLayout(page)).toEqual({ children: 3, columns: 1, behindIsFullWidth: true, behindBelowDevice: true });
});

test("a phone demo sits in a phone frame and a panel demo in a wider one", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await home(page, "/#demo-kasep");
  const frame = () => page.locator(`${open} [data-device]`);
  await expect(frame()).toHaveAttribute("data-device", "phone");
  const phone = (await frame().boundingBox())!;
  expect(phone.width).toBeLessThanOrEqual(290);
  await pick(page, /^AI Screening/);
  await expect(frame()).toHaveAttribute("data-device", "panel");
  const panel = (await frame().boundingBox())!;
  expect(panel.width).toBeGreaterThan(phone.width + 40);
});

test("on a narrow screen the phone frame keeps a phone's width, in the middle", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await home(page, "/#demo-kasep");
  const frame = (await page.locator(`${open} [data-device]`).boundingBox())!;
  const area = (await page.locator(`${open} [data-play]`).boundingBox())!;
  expect(area.width).toBeGreaterThan(400);
  expect(frame.width).toBeLessThanOrEqual(290);
  expect(frame.width).toBeGreaterThan(250);
  expect(Math.abs(frame.x + frame.width / 2 - (area.x + area.width / 2))).toBeLessThan(1);
  // A panel demo uses the whole width instead.
  await pick(page, /^AI Screening/);
  const panel = (await page.locator(`${open} [data-device]`).boundingBox())!;
  expect(Math.abs(panel.width - area.width)).toBeLessThan(1);
});

for (const width of [390, 768, 1180, 1440]) {
  test(`every project fits a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await home(page);
    for (const name of [/^Kasep/, /^Arabicara/, /^AI Screening/, /^Lead discovery/, /^Payments & payouts/]) {
      await pick(page, name);
      await expect(page.locator(selected)).toHaveText(name);
      await expectNoHorizontalScroll(page);
      const overflow = await page.locator("#projects").evaluate((section) => {
        const limit = document.documentElement.clientWidth;
        return [...section.querySelectorAll<HTMLElement>("*")]
          .filter((el) => el.getClientRects().length > 0)
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.right > limit + 0.5 || box.left < -0.5;
          })
          .map((el) => `${el.tagName}.${el.className}`);
      });
      expect(overflow).toEqual([]);
    }
  });
}

// Narrower than any phone: nothing may push the page wider, whichever project is open.
test("every project still fits a 240px screen", async ({ page }) => {
  await page.setViewportSize({ width: 240, height: 700 });
  await home(page);
  for (const name of [/^Kasep/, /^Arabicara/, /^AI Screening/, /^Lead discovery/, /^Payments & payouts/]) {
    await pick(page, name);
    await expectNoHorizontalScroll(page);
  }
});

/** Heights of everything in the projects section a finger can press. */
const controlHeights = (page: Page) =>
  page.locator(`${tabs}, ${open} [data-story-link]`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));

test("on a phone the tabs and the teaser are thumb-sized", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await home(page);
  const heights = await controlHeights(page);
  expect(heights).toHaveLength(6);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
});

test.describe("on a touch tablet", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 } });
  test("the tabs and the teaser are thumb-sized", async ({ page }) => {
    await home(page);
    const heights = await controlHeights(page);
    expect(heights).toHaveLength(6);
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  });
});

test("the teaser's pill sits beside its words on a wide screen and under them on a phone", async ({ page }) => {
  const boxes = async () => {
    const teaser = page.locator(`${open} [data-story-link]`);
    const words = (await teaser.locator("b").boundingBox())!;
    const pill = (await teaser.getByText("Read the story").boundingBox())!;
    return { words, pill };
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  await home(page);
  const wide = await boxes();
  expect(wide.pill.x).toBeGreaterThanOrEqual(wide.words.x + wide.words.width);
  await page.setViewportSize({ width: 390, height: 780 });
  const phone = await boxes();
  expect(phone.pill.y).toBeGreaterThanOrEqual(phone.words.y + phone.words.height);
  expect(Math.abs(phone.pill.x - phone.words.x)).toBeLessThan(2);
});

test("the selected tab is the brass one", async ({ page }) => {
  await home(page);
  const look = (name: RegExp) =>
    tab(page, name).evaluate((el) => {
      const style = getComputedStyle(el);
      return { background: style.backgroundColor, color: style.color };
    });
  expect(await look(/^Payments & payouts/)).toEqual({ background: "rgb(217, 164, 65)", color: "rgb(27, 20, 5)" });
  expect((await look(/^Arabicara/)).background).toBe("rgba(0, 0, 0, 0)");
  await pick(page, /^Arabicara/);
  expect(await look(/^Arabicara/)).toEqual({ background: "rgb(217, 164, 65)", color: "rgb(27, 20, 5)" });
  expect((await look(/^Payments & payouts/)).background).toBe("rgba(0, 0, 0, 0)");
});

test("the teaser does not move or glint on its own", async ({ page }) => {
  await home(page);
  const teaser = page.locator(`${open} [data-story-link]`);
  await teaser.scrollIntoViewIfNeeded();
  expect(await teaser.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(teaser.locator("[data-glint]")).toHaveCount(0);
});

test("the projects section has no accessibility violations", async ({ page }) => {
  await home(page);
  await pick(page, /^Lead discovery/);
  await expect(page.locator(open)).toHaveAttribute("data-demo", "lead-discovery-automation");
  // Each new brief fades in over 0.35s (kasep-rise). On a busy machine axe once read a
  // brief's labels half-faded and reported their contrast (Task 27 verify). Wait for
  // the finite animations in the section to end; endless ones never fade text.
  await page.locator("#projects").evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const results = await new AxeBuilder({ page }).include("#projects").analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
});

// Task 18: the projects section wired together, end to end. The plan's tests, as written,
// except that the two which click straight away wait for the page's script first (home()).

test("every project has exactly one way into its story", async ({ page }) => {
  await home(page, "/#projects");
  const expected = [
    ["Kasep", "How I built and shipped Kasep on my own", "/projects/kasep"],
    ["Arabicara", "How thousands of words got audio that nobody had to produce by hand", "/projects/arabicara"],
    ["AI Screening", "How hours of CV reading became a score", "/projects/ai-screening-service"],
    ["Lead discovery", "How about 50 lookups a day stopped being manual work", "/projects/lead-discovery-automation"],
    ["Payments & payouts", "How money comes in and goes out with no manual transfers", "/projects/subscription-payments-payouts"],
  ];
  for (const [tab, hook, href] of expected) {
    await page.getByRole("tab", { name: new RegExp("^" + tab) }).click();
    const link = page.locator("[data-demo]:visible [data-story-link]");
    await expect(link).toHaveCount(1);
    await expect(link).toContainText(hook);
    await expect(link).toContainText("1-minute read.");
    await expect(link).toHaveAttribute("href", href);
  }
});
test("a demo link opens that demo", async ({ page }) => {
  await page.goto("/#demo-arabicara");
  await expect(page.getByRole("tab", { name: /^Arabicara/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#projects")).toBeInViewport();
});
test("a skill's proof opens the project it names", async ({ page }) => {
  await home(page, "/#skills");
  await page.getByRole("button", { name: /^Wise API/ }).click();
  await page.locator("[data-proof] a").click();
  await expect(page.getByRole("tab", { name: /^Payments/ })).toHaveAttribute("aria-selected", "true");
});
test("a demo keeps its state when the visitor comes back to its tab", async ({ page }) => {
  await page.goto("/#demo-kasep");
  await expect(page.locator("[data-status]:visible")).toHaveText("Recipes", { timeout: 8000 });
  await page.getByRole("tab", { name: /^Arabicara/ }).click();
  await page.getByRole("tab", { name: /^Kasep/ }).click();
  await expect(page.locator("[data-status]:visible")).toHaveText("Recipes");
});
test("running a demo is reported", async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { dataLayer: unknown[] }).dataLayer = []; });
  await page.route("**/api/track", (route) => route.fulfill({ status: 204 }));
  await page.goto("/#demo-kasep");
  await page.getByRole("button", { name: "Retake photo" }).click({ timeout: 8000 });
  await page.getByRole("button", { name: "Take photo" }).click();
  const events = await page.evaluate(() => (window as unknown as { dataLayer: Record<string, unknown>[] }).dataLayer);
  expect(events.some((e) => e.event === "demo_run" && e.cta_location === "kasep")).toBe(true);
});
test("without JavaScript every project still links to its story", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator('noscript a[href^="/projects/"]')).toHaveCount(5);
  await ctx.close();
});

// Beyond the plan's tests. A Kasep demo mounted afresh runs itself again and
// reaches "Recipes" within a second, so the test above passes even if leaving
// the tab threw the demo away. Mark the screen the visitor saw and check that
// the same element is there on the way back.
test("coming back to a tab finds the same demo, not a new one", async ({ page }) => {
  await home(page, "/#demo-kasep");
  const status = page.locator(`${open} [data-status]`);
  await expect(status).toHaveText("Recipes", { timeout: 8000 });
  await status.evaluate((el) => el.setAttribute("data-seen", "yes"));
  await pick(page, /^Arabicara/);
  await pick(page, /^Kasep/);
  await expect(page.locator(`${open} [data-status]`)).toHaveAttribute("data-seen", "yes");
  await expect(page.locator(`${open} [data-status]`)).toHaveText("Recipes");
});

// A demo link scrolls to the projects and opens a tab. Focus has to follow:
// nothing on the page carries the id `demo-<slug>`, so the browser leaves it on
// the link, now off screen, and the next Tab would land back in Skills.
test("a demo link moves keyboard focus to the tab it opens, every time it is used", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await home(page);
  await page.getByRole("button", { name: /^Wise API/ }).click();
  const link = page.locator('[data-proof] a[href="#demo-subscription-payments-payouts"]');
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(selected)).toHaveText(/^Payments & payouts/);
  await expect(page.locator("#project-tab-subscription-payments-payouts")).toBeFocused();
  // Same link, same hash: no hashchange, and focus still moves.
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#project-tab-subscription-payments-payouts")).toBeFocused();
});

test("opening the page on a demo link does not take the focus", async ({ page }) => {
  await home(page, "/#demo-arabicara");
  await expect(page.locator(selected)).toHaveText(/^Arabicara/);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

// D2: stories are routes so that Back works. Back must also find the project
// the visitor was looking at, not the first tab.
for (const [slug, name] of [
  ["subscription-payments-payouts", /^Payments & payouts/],
  ["arabicara", /^Arabicara/],
] as const) {
  test(`Back from the ${slug} story finds its tab still open`, async ({ page }) => {
    await home(page);
    await pick(page, name);
    await page.locator(`${open} [data-story-link]`).click();
    await expect(page).toHaveURL(new RegExp(`/projects/${slug}$`));
    await expect(page.locator("h1")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(selected)).toHaveText(name);
    await expect(page.locator(open)).toHaveAttribute("data-demo", slug);
  });
}
