import { test as base, expect, type Page } from "@playwright/test";

/**
 * The shared `test`. Every test that uses `page` fails if the page logs a
 * console error or throws an uncaught exception, even when its own
 * assertions pass.
 *
 * Scroll reveals (`[data-reveal]`) are held at their end state unless a test
 * asks for them with `test.use({ reveals: true })`. A part below the fold is
 * otherwise faded and tilted, so a test that measures its boxes or checks its
 * contrast would read a passing moment of the animation, and when it does
 * depends on whether headless Chromium has started the view timeline yet.
 * e2e/motion.spec.ts runs with reveals on, and checks they never widen the page.
 * The switch covers the test's own `page` and any context it opens with
 * `browser.newContext()`. It is a script, so a context with JavaScript off
 * still runs the reveals; a test there measures laid-out sizes, not drawn boxes.
 */
const holdReveals = () => {
  const style = document.createElement("style");
  style.setAttribute("data-test-reveals", "off");
  style.textContent = "[data-reveal] { animation: none !important; }";
  if (document.documentElement) {
    document.documentElement.append(style);
  } else {
    // The root does not exist yet: add the style the moment it does.
    new MutationObserver((_, observer) => {
      if (!document.documentElement) return;
      document.documentElement.append(style);
      observer.disconnect();
    }).observe(document, { childList: true });
  }
};

/**
 * The 3D cloud (components/backdrop) is kept asleep unless a test asks for it
 * with `test.use({ cloud: true })`. Almost every test moves the mouse, clicks
 * or scrolls, which wakes the cloud; headless Chromium draws it in software
 * (SwiftShader, "GPU stall due to ReadPixels" in the browser log), and with
 * every worker drawing up to 1900 points each frame the suite slowed by half
 * to several times over, and timing-sensitive tests (the awards Replay
 * polls) failed. Measured with the same build and workers: 3.1 minutes and a
 * failure with the cloud awake everywhere, 2.5 minutes and green asleep.
 * The switch goes through the site's own gate: it reports save-data, which
 * canRender3D() already refuses, so nothing in the site changes for tests and
 * three.js is never fetched. e2e/backdrop.spec.ts runs with the cloud on and
 * checks that this switch really keeps it asleep.
 */
const sleepCloud = () => {
  Object.defineProperty(Navigator.prototype, "connection", {
    configurable: true,
    get: () => ({ saveData: true }),
  });
};

type Options = { reveals: boolean; cloud: boolean };
const initScripts = ({ reveals, cloud }: Options) => [...(reveals ? [] : [holdReveals]), ...(cloud ? [] : [sleepCloud])];

export const test = base.extend<Options & { testSwitches: void }>({
  reveals: [false, { option: true }],
  cloud: [false, { option: true }],
  testSwitches: [
    async ({ browser, reveals, cloud }, provide) => {
      const scripts = initScripts({ reveals, cloud });
      if (scripts.length === 0) {
        await provide();
        return;
      }
      // Tests in a worker run one at a time, so swapping this in for one test is safe.
      const newContext = browser.newContext.bind(browser);
      browser.newContext = async (options) => {
        const context = await newContext(options);
        for (const script of scripts) await context.addInitScript(script);
        return context;
      };
      try {
        await provide();
      } finally {
        browser.newContext = newContext;
      }
    },
    { auto: true },
  ],
  context: async ({ context, reveals, cloud }, provide) => {
    for (const script of initScripts({ reveals, cloud })) await context.addInitScript(script);
    await provide(context);
  },
  page: async ({ page }, provide) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        problems.push(`console error: ${message.text()} (${message.location().url})`);
      }
    });
    page.on("pageerror", (error) => {
      problems.push(`page error: ${error.message}`);
    });

    await provide(page);

    expect(problems, "the page logged console errors or threw").toEqual([]);
  },
});

export { expect };

/** Fails when the document is wider than the viewport. */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `page scrolls horizontally: content is ${scrollWidth}px wide in a ${clientWidth}px viewport`,
  ).toBeLessThanOrEqual(clientWidth);
}
