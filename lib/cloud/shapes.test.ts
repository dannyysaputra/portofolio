import { it, expect } from "vitest";
import { makeShapes } from "./shapes";

it("builds six bounded, repeatable shapes", () => {
  const a = makeShapes(600), b = makeShapes(600);
  expect(a).toHaveLength(6);
  for (const s of a) {
    expect(s).toHaveLength(1800);
    for (let i = 0; i < s.length; i += 3) expect(Math.hypot(s[i], s[i + 1], s[i + 2])).toBeLessThanOrEqual(3.3);
  }
  expect(Array.from(a[3])).toEqual(Array.from(b[3]));
});

it("stacks the second shape in five layers", () => {
  const s = makeShapes(600)[1], levels = new Set<number>();
  for (let i = 1; i < s.length; i += 3) levels.add(Math.round(s[i] / 0.95));
  expect([...levels].sort((x, y) => x - y)).toEqual([-2, -1, 0, 1, 2]);
});

it("starts the first shape as the prototype's sphere of radius 2.5", () => {
  const s = makeShapes(600)[0];
  for (let i = 0; i < s.length; i += 3) expect(Math.hypot(s[i], s[i + 1], s[i + 2])).toBeCloseTo(2.5, 6);
});

it("gives a different stream for a different seed and the same one for the default", () => {
  expect(Array.from(makeShapes(300, 5)[1])).toEqual(Array.from(makeShapes(300)[1]));
  expect(Array.from(makeShapes(300, 7)[1])).not.toEqual(Array.from(makeShapes(300)[1]));
});
