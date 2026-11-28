import { it, expect } from "vitest";
import { litIndices, fadeDelays } from "./dots";

it("picks the same 13 dots every time", () => {
  const a = litIndices(650, 13, 11);
  expect(a).toHaveLength(13);
  expect(new Set(a).size).toBe(13);
  expect(a.slice(0, 2)).toEqual([0, 290]);
  expect(a.every((i) => i >= 0 && i < 650)).toBe(true);
  expect(litIndices(650, 13, 11)).toEqual(a);
});

// Beyond the plan's test.

it("picks other dots for another seed", () => {
  expect(litIndices(650, 13, 12)).not.toEqual(litIndices(650, 13, 11));
});

it("never asks for more dots than there are", () => {
  expect(litIndices(5, 9, 11).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
  expect(litIndices(0, 3, 11)).toEqual([]);
  expect(litIndices(650, 0, 11)).toEqual([]);
  expect(litIndices(650, -2, 11)).toEqual([]);
});

it("does not loop for ever on a seed the generator cannot leave", () => {
  // 0 and the modulus itself both map to 0 on every step.
  for (const seed of [0, 2147483647, -4, 1.5, Number.NaN]) {
    const picked = litIndices(650, 13, seed);
    expect(new Set(picked).size).toBe(13);
    expect(picked.every((i) => Number.isInteger(i) && i >= 0 && i < 650)).toBe(true);
  }
});

it("reads a seed with a fraction as its whole part", () => {
  expect(litIndices(650, 13, 11.9)).toEqual(litIndices(650, 13, 11));
});

it("gives every dot a fade delay up to the longest one, the same every time", () => {
  const delays = fadeDelays(650, 13, 11, 1.6);
  expect(delays).toHaveLength(650);
  expect(delays.every((d) => d >= 0 && d <= 1.6)).toBe(true);
  // Spread out, not one value repeated.
  expect(new Set(delays).size).toBeGreaterThan(100);
  expect(Math.max(...delays)).toBeGreaterThan(1.4);
  // A lit dot has no fade of its own, and takes no number from the stream:
  // the first unlit dot gets the draw that follows the 13 picks.
  const lit = litIndices(650, 13, 11);
  expect(lit.every((i) => delays[i] === 0)).toBe(true);
  const unlit = delays.filter((_, i) => !lit.includes(i));
  expect(unlit).toHaveLength(637);
  expect(unlit.filter((d) => d < 0.2).length).toBeGreaterThan(20);
  expect(delays[1]).toBe(0.61);
  expect(fadeDelays(650, 13, 11, 1.6)).toEqual(delays);
  // Two decimals, so the server and the browser print the same text.
  expect(delays.every((d) => Number(d.toFixed(2)) === d)).toBe(true);
});
