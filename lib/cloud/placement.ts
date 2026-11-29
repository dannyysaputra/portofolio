/**
 * Where the 3D cloud sits and which shape it shows. Pure rules, ported from
 * the prototype's frame() and target(), so the "never on top of content"
 * promise (Review Focus 2) can be tested without a browser.
 */

export type Rect = { left: number; top: number; width: number; height: number };

export type CloudPlacement = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  sizeFactor: number;
  state: "halo" | "docked" | "hidden";
};

/** The cloud's radius in world units at scale 1 (the sphere is 2.5, plus a margin). */
const CLOUD_RADIUS = 2.6;
/** Largest docked radius in px. */
const MAX_DOCK_RADIUS = 92;
/** Free space under the menu below which the cloud does not dock. */
const MIN_FREE = 190;
/** Scale used while fading out when there is no room (the prototype's value). */
const HIDDEN_SCALE = 0.3;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);

/**
 * Home page: tops are each section's top relative to the viewport, line is
 * 45% of the viewport height. Returns the index of the last section whose top
 * is at or above the line, easing toward the next one over the last 40% of it.
 */
export function sectionTarget(tops: number[], line: number): number {
  if (tops.length === 0) return 0;
  let i = 0;
  for (let k = 0; k < tops.length; k++) if (tops[k] <= line) i = k;
  if (i === tops.length - 1) return i;
  const a = tops[i], b = tops[i + 1];
  if (!(b > a)) return i;
  return i + ease(clamp01(((line - a) / (b - a) - 0.6) / 0.4));
}

/** Story pages: the scroll progress spread across the shapes. */
export function progressTarget(scrollY: number, max: number, shapes = 6): number {
  return max > 0 ? clamp01(scrollY / max) * (shapes - 1) : 0;
}

export function placeCloud(i: {
  h: number;
  anchor: Rect;
  dock: Rect | null;
  viewport: { w: number; h: number };
  small: boolean;
  halfH: number;
}): CloudPlacement {
  const { anchor, dock, viewport, small, halfH } = i;
  const h = clamp01(i.h);
  const W = viewport.w, H = viewport.h;
  const halfW = (halfH * W) / H;
  const pxPerUnit = H / (2 * halfH);
  const toX = (px: number) => ((px / W) * 2 - 1) * halfW;
  const toY = (py: number) => -((py / H) * 2 - 1) * halfH;

  const px = toX(anchor.left + anchor.width / 2);
  const py = toY(anchor.top + anchor.height / 2);

  const bottom = dock ? dock.top + dock.height : 0;
  const free = H - bottom;
  const room = dock !== null && dock.width > 0 && free >= MIN_FREE;

  // With a menu, head for the free space under it; with none, stay put and fade.
  const ex = dock ? toX(dock.left + dock.width / 2) : px;
  const ey = dock ? toY(bottom + free / 2) : py;

  const s0 = small ? 0.6 : 1;
  const radius = room ? Math.min(MAX_DOCK_RADIUS, free / 2 - 24, dock.width / 2 - 4) : 0;
  const s1 = room && radius > 0 ? radius / (CLOUD_RADIUS * pxPerUnit) : HIDDEN_SCALE;
  const docked = room && radius > 0;
  const o1 = docked ? 0.8 : 0;

  return {
    x: px + (ex - px) * h,
    y: py + (ey - py) * h,
    scale: s0 + (s1 - s0) * h,
    opacity: 0.9 + (o1 - 0.9) * h,
    sizeFactor: 1 - 0.45 * h,
    state: h < 0.5 ? "halo" : docked ? "docked" : "hidden",
  };
}
