/** The prototype's generator: the modulus, and the multiplier of each step. */
const MODULUS = 2147483647;
const MULTIPLIER = 16807;

/**
 * A repeatable stream of numbers from 0 up to, not including, 1. The same
 * seed gives the same stream on the server and in the browser. A seed the
 * generator would be stuck on (0 or a multiple of the modulus) becomes 1.
 */
function stream(seed: number): () => number {
  let state = Math.floor(Math.abs(seed)) % MODULUS;
  if (!Number.isFinite(state) || state === 0) state = 1;
  return () => {
    state = (state * MULTIPLIER) % MODULUS;
    return state / MODULUS;
  };
}

function pick(total: number, count: number, next: () => number): number[] {
  const wanted = Math.min(Math.floor(count), Math.floor(total));
  const picked = new Set<number>();
  while (picked.size < wanted) picked.add(Math.floor(next() * total));
  return [...picked];
}

/**
 * Which `count` of `total` dots are lit, in the order they were drawn.
 * Never more than there are dots.
 */
export function litIndices(total: number, count: number, seed: number): number[] {
  return pick(total, count, stream(seed));
}

/**
 * Seconds each dot waits before it fades, one entry per dot, rounded to two
 * decimals. Drawn from the same stream right after the lit dots, as the
 * prototype does; a lit dot draws nothing and gets 0.
 */
export function fadeDelays(total: number, count: number, seed: number, longest: number): number[] {
  const next = stream(seed);
  const lit = new Set(pick(total, count, next));
  return Array.from({ length: Math.max(0, Math.floor(total)) }, (_, index) =>
    lit.has(index) ? 0 : Number((next() * longest).toFixed(2)),
  );
}
