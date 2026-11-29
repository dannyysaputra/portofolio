import { it, expect } from "vitest";
import { pickArabicVoice, waveHeights } from "./arabicara";

// The plan's test.

it("draws the same 26 bars for a word every time, and other bars for another word", () => {
  const first = waveHeights(0);
  expect(first).toHaveLength(26);
  for (const h of first) {
    expect(h).toBeGreaterThanOrEqual(10);
    expect(h).toBeLessThanOrEqual(52);
  }
  expect(waveHeights(0)).toEqual(first);
  expect(waveHeights(1)).not.toEqual(first);
});

it("picks the first Arabic voice, or none", () => {
  expect(pickArabicVoice([{ lang: "en-US" }, { lang: "ar-SA" }])).toEqual({ lang: "ar-SA" });
  expect(pickArabicVoice([{ lang: "en-US" }])).toBeNull();
});

// Beyond the plan.

it("follows the prototype's formula bar by bar", () => {
  // 10 + round(|sin((k + 1) * (word + 2) * 1.7)| * 42), worked out by hand for the first three bars.
  expect(waveHeights(0).slice(0, 3)).toEqual([
    10 + Math.round(Math.abs(Math.sin(1 * 2 * 1.7)) * 42),
    10 + Math.round(Math.abs(Math.sin(2 * 2 * 1.7)) * 42),
    10 + Math.round(Math.abs(Math.sin(3 * 2 * 1.7)) * 42),
  ]);
  // sin(3.4) = -0.2555..., so the sign is dropped: 10 + round(10.73) = 21.
  expect(waveHeights(0)[0]).toBe(21);
  expect(waveHeights(3)[25]).toBe(10 + Math.round(Math.abs(Math.sin(26 * 5 * 1.7)) * 42));
});

it("draws as many bars as asked, and every height is a whole number", () => {
  expect(waveHeights(2, 5)).toHaveLength(5);
  expect(waveHeights(2, 5)).toEqual(waveHeights(2).slice(0, 5));
  expect(waveHeights(2, 0)).toEqual([]);
  for (let word = 0; word < 6; word++) for (const h of waveHeights(word)) expect(Number.isInteger(h)).toBe(true);
});

it("gives each of the six sample words its own wave", () => {
  const shapes = new Set([0, 1, 2, 3, 4, 5].map((word) => waveHeights(word).join(",")));
  expect(shapes.size).toBe(6);
});

it("reads the language tag in any case, and only as a prefix", () => {
  const voices = [{ lang: "en-GB", name: "a" }, { lang: "AR-eg", name: "b" }, { lang: "ar-SA", name: "c" }];
  expect(pickArabicVoice(voices)).toBe(voices[1]);
  expect(pickArabicVoice([{ lang: "ar" }])).toEqual({ lang: "ar" });
  // "ar" inside a tag is not Arabic.
  expect(pickArabicVoice([{ lang: "fr-AR" }, { lang: "xar" }])).toBeNull();
  expect(pickArabicVoice([])).toBeNull();
});
