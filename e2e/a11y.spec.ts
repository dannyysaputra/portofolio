import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

/**
 * Task 27: the whole page, not one section, passes axe at a desktop and a
 * phone width. Only "serious" and "critical" findings fail the test; the
 * section specs already hold their own parts to zero findings of any impact.
 */

/**
 * Waits until nothing on the page is mid-way through a finite animation.
 * A part that fades in would otherwise be read by axe at half opacity, and its
 * contrast would depend on when the scan happened to run. Endless animations
 * (the brass pulse, a running demo's loop) are left alone; none fades text.
 * So are scroll-driven ones (the progress bar): they follow the scroll
 * position, not the clock, and their `finished` would only settle at the
 * bottom of the page.
 */
async function settled(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.timeline instanceof DocumentTimeline)
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

const pages = ["/", "/projects/kasep"];
const widths = [1440, 390];

for (const path of pages) {
  for (const width of widths) {
    test(`${path} has no serious or critical accessibility findings at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.waitForLoadState("load");
      await settled(page);
      const report = await new AxeBuilder({ page }).analyze();
      const blocking = report.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      expect(blocking).toEqual([]);
      // Control: the scan really looked at the page. A run over an empty or
      // broken document would also report no violations.
      expect(report.passes.length).toBeGreaterThan(10);
    });
  }
}
