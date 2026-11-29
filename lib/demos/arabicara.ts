/** How many bars the sound wave on the lesson screen has. */
export const WAVE_BARS = 26;

/**
 * The bar heights, in pixels, of the sound wave drawn for a word once its
 * audio exists. Each word gets its own fixed shape, between 10 and 52.
 */
export function waveHeights(wordIndex: number, bars: number = WAVE_BARS): number[] {
  return Array.from({ length: bars }, (_, k) => 10 + Math.round(Math.abs(Math.sin((k + 1) * (wordIndex + 2) * 1.7)) * 42));
}

/** The first voice whose language tag starts with "ar", in any case, or null when there is none. */
export function pickArabicVoice<T extends { lang: string }>(voices: T[]): T | null {
  return voices.find((voice) => /^ar/i.test(voice.lang)) ?? null;
}
