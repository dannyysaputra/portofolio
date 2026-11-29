/**
 * The six point-cloud shapes of the 3D backdrop, one per home section:
 * sphere (About), five layers (Projects), rising spiral (Experience),
 * five clusters (Skills), cup (Awards), ring (Contact).
 * The formulas are the prototype's six mk(...) calls, in the same order and
 * drawing from one shared random stream, so the same n and seed give the
 * same points on every load.
 */

const MODULUS = 2147483647;
const MULTIPLIER = 16807;
const TAU = Math.PI * 2;

type Point = [number, number, number];

/** The prototype's generator. A seed it would be stuck on becomes 1. */
function stream(seed: number): () => number {
  let s = Math.floor(Math.abs(seed)) % MODULUS;
  if (s === 0) s = 1;
  return () => (s = (s * MULTIPLIER) % MODULUS) / MODULUS;
}

export function makeShapes(n: number, seed = 5): Float32Array[] {
  const rnd = stream(seed);
  const shapes: Float32Array[] = [];
  const mk = (f: (i: number, t: number) => Point) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const p = f(i, i / n);
      a[i * 3] = p[0];
      a[i * 3 + 1] = p[1];
      a[i * 3 + 2] = p[2];
    }
    shapes.push(a);
  };

  // About: a sphere around the portrait.
  mk((i) => {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    return [Math.cos(th) * r * 2.5, y * 2.5, Math.sin(th) * r * 2.5];
  });
  // Projects: five layers.
  mk((i) => [(rnd() - 0.5) * 3.4, ((i % 5) - 2) * 0.95 + (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 3.4]);
  // Experience: a path winding upward.
  mk((_i, t) => {
    const a = t * TAU * 4;
    return [Math.cos(a) * 1.5 + (rnd() - 0.5) * 0.16, (t - 0.5) * 5.4, Math.sin(a) * 1.5 + (rnd() - 0.5) * 0.16];
  });
  // Skills: five groups.
  mk((i) => {
    const a = ((i % 5) / 5) * TAU, d = Math.cbrt(rnd()) * 0.85, u = rnd() * 2 - 1, ph = rnd() * TAU, s = Math.sqrt(1 - u * u);
    return [Math.cos(a) * 2.1 + d * s * Math.cos(ph), Math.sin(a) * 2.1 + d * u, d * s * Math.sin(ph)];
  });
  // Awards: a cup.
  mk((_i, t) => {
    const y = t * 4.6 - 2.3;
    const r = y < -1.9 ? 1.2 * Math.sqrt(rnd()) : y < -0.4 ? 0.22 : 0.4 + 1.5 * Math.sqrt((y + 0.4) / 2.7);
    const a = rnd() * TAU;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  // Contact: a ring.
  mk(() => {
    const a = rnd() * TAU, b = rnd() * TAU, r = 2 + 0.5 * Math.cos(b);
    return [Math.cos(a) * r, 0.5 * Math.sin(b), Math.sin(a) * r];
  });

  return shapes;
}
