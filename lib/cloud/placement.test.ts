import { it, expect } from "vitest";
import { sectionTarget, progressTarget, placeCloud } from "./placement";

const viewport = { w: 1440, h: 900 }, halfH = 3.728, anchor = { left: 974, top: 28, width: 400, height: 500 };
const dock = { left: 60, top: 28, width: 200, height: 420 };

it("picks the shape from the scroll position", () => {
  expect(sectionTarget([-600, 400, 1400], 450)).toBe(1);
  expect(sectionTarget([-600, -400, 600], 450)).toBeCloseTo(1.684, 2);
  expect(sectionTarget([-900, -500, -100], 450)).toBe(2);
  expect([progressTarget(0, 1000), progressTarget(500, 1000), progressTarget(2000, 1000), progressTarget(10, 0)]).toEqual([0, 2.5, 5, 0]);
});

it("starts as a halo around the portrait", () => {
  const p = placeCloud({ h: 0, anchor, dock, viewport, small: false, halfH });
  expect(p.x).toBeCloseTo(3.76, 1);
  expect(p.y).toBeCloseTo(1.43, 1);
  expect([p.scale, p.opacity, p.state]).toEqual([1, 0.9, "halo"]);
  expect(placeCloud({ h: 0, anchor, dock: null, viewport, small: true, halfH }).scale).toBe(0.6);
});

it("docks inside the menu column and never outside it", () => {
  const p = placeCloud({ h: 1, anchor, dock, viewport, small: false, halfH });
  const pxPerUnit = viewport.h / (2 * halfH), halfW = halfH * viewport.w / viewport.h;
  const cx = (p.x / halfW + 1) / 2 * viewport.w, r = 2.6 * p.scale * pxPerUnit;
  expect(p.state).toBe("docked");
  expect(p.opacity).toBe(0.8);
  expect(r).toBeCloseTo(92, 0);
  expect(cx - r).toBeGreaterThanOrEqual(dock.left);
  expect(cx + r).toBeLessThanOrEqual(dock.left + dock.width);
});

it("hides when there is no room or no menu", () => {
  const tall = { ...dock, height: 732 };
  expect(placeCloud({ h: 1, anchor, dock: tall, viewport, small: false, halfH })).toMatchObject({ opacity: 0, state: "hidden" });
  expect(placeCloud({ h: 1, anchor, dock: null, viewport, small: true, halfH })).toMatchObject({ opacity: 0, state: "hidden" });
});

// Review Focus 2: narrow desktop widths. Over a sweep of menu widths and
// window sizes, a docked cloud stays inside the menu column and under the menu.
it("never leaves the menu column at any desktop size", () => {
  for (const w of [901, 1024, 1180, 1280, 1440, 1920]) {
    for (const vh of [500, 640, 720, 800, 900, 1200]) {
      for (const width of [96, 140, 180, 200, 240]) {
        for (const height of [200, 420, 600]) {
          const d = { left: 24, top: 28, width, height }, vp = { w, h: vh };
          const p = placeCloud({ h: 1, anchor, dock: d, viewport: vp, small: false, halfH });
          const free = vh - (d.top + d.height);
          if (free < 190) { expect(p.state).toBe("hidden"); expect(p.opacity).toBe(0); continue; }
          const ppu = vh / (2 * halfH), halfW = halfH * w / vh;
          const cx = (p.x / halfW + 1) / 2 * w, cy = (1 - p.y / halfH) / 2 * vh, r = 2.6 * p.scale * ppu;
          expect(p.state).toBe("docked");
          expect(r).toBeGreaterThan(0);
          expect(cx - r).toBeGreaterThanOrEqual(d.left - 1e-6);
          expect(cx + r).toBeLessThanOrEqual(d.left + d.width + 1e-6);
          expect(cy - r).toBeGreaterThanOrEqual(d.top + d.height - 1e-6);
          expect(cy + r).toBeLessThanOrEqual(vh + 1e-6);
        }
      }
    }
  }
});

it("blends size and state between the opener and the dock", () => {
  const mid = placeCloud({ h: 0.25, anchor, dock, viewport, small: false, halfH });
  expect(mid.state).toBe("halo");
  expect(mid.sizeFactor).toBeCloseTo(1 - 0.45 * 0.25, 6);
  expect(mid.opacity).toBeCloseTo(0.9 + (0.8 - 0.9) * 0.25, 6);
  expect(placeCloud({ h: 0, anchor, dock, viewport, small: false, halfH }).sizeFactor).toBe(1);
  expect(placeCloud({ h: 1, anchor, dock, viewport, small: false, halfH }).sizeFactor).toBeCloseTo(0.55, 6);
  expect(placeCloud({ h: 0.5, anchor, dock: { ...dock, width: 0 }, viewport, small: false, halfH }).state).toBe("hidden");
});
