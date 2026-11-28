import { it, expect, vi, afterEach } from "vitest";
import { createRunner } from "./runner";

afterEach(() => {
  vi.useRealTimers();
});

it("waits, and tells a cancelled run to stop", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const first = r.begin(), p1 = r.wait(500, first);
  const second = r.begin(), p2 = r.wait(500, second);
  await vi.advanceTimersByTimeAsync(500);
  expect(await p1).toBe(false);
  expect(await p2).toBe(true);
  expect(r.alive(first)).toBe(false);
  vi.useRealTimers();
});
it("does not wait at all when instant", async () => {
  const r = createRunner({ instant: true });
  expect(await r.wait(60000, r.begin())).toBe(true);
});

// Beyond the plan's tests.

/** Resolves to the promise's value, or "pending" when it has not settled yet. */
async function peek<T>(promise: Promise<T>): Promise<T | "pending"> {
  return Promise.race([promise, Promise.resolve("pending" as const)]);
}

it("keeps a run waiting for the whole delay, not a moment less", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const p = r.wait(500, r.begin());
  await vi.advanceTimersByTimeAsync(499);
  expect(await peek(p)).toBe("pending");
  await vi.advanceTimersByTimeAsync(1);
  expect(await p).toBe(true);
});

it("has no live run before the first begin, and one live run after it", () => {
  const r = createRunner({ instant: false });
  const token = r.begin();
  expect(r.alive(token)).toBe(true);
  expect(r.alive({ id: token.id + 1 })).toBe(false);
  expect(r.alive({ id: 0 })).toBe(false);
});

it("gives every run its own token, across runners too", () => {
  const a = createRunner({ instant: false });
  const b = createRunner({ instant: true });
  const ids = [a.begin().id, b.begin().id, a.begin().id, b.begin().id];
  expect(new Set(ids).size).toBe(4);
  // A token from one runner is never alive in another.
  const mine = a.begin();
  b.begin();
  expect(b.alive(mine)).toBe(false);
});

it("stops a waiting run at once when it is cancelled, and leaves no timer behind", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const token = r.begin();
  const p = r.wait(60000, token);
  r.cancel();
  // No clock movement: the answer is already there.
  expect(await p).toBe(false);
  expect(r.alive(token)).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});

it("stops the old run's wait at once when a new run begins", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const p1 = r.wait(60000, r.begin());
  const second = r.begin();
  expect(await p1).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
  expect(r.alive(second)).toBe(true);
});

it("answers a dead run without waiting", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const first = r.begin();
  r.begin();
  expect(await r.wait(60000, first)).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});

it("tells a cancelled run to stop even when instant", async () => {
  const r = createRunner({ instant: true });
  const first = r.begin();
  const second = r.begin();
  expect(await r.wait(500, first)).toBe(false);
  expect(await r.wait(500, second)).toBe(true);
  r.cancel();
  expect(await r.wait(500, second)).toBe(false);
});

it("lets one run wait several times in a row", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const token = r.begin();
  const order: string[] = [];
  const run = (async () => {
    if (!(await r.wait(300, token))) return;
    order.push("a");
    if (!(await r.wait(300, token))) return;
    order.push("b");
  })();
  await vi.advanceTimersByTimeAsync(300);
  expect(order).toEqual(["a"]);
  await vi.advanceTimersByTimeAsync(300);
  await run;
  expect(order).toEqual(["a", "b"]);
});

it("a stale run writes nothing after a restart in the middle of a wait", async () => {
  vi.useFakeTimers();
  const r = createRunner({ instant: false });
  const written: string[] = [];
  const sequence = async (name: string) => {
    const token = r.begin();
    if (!(await r.wait(400, token))) return;
    written.push(`${name}:1`);
    if (!(await r.wait(400, token))) return;
    written.push(`${name}:2`);
  };
  const first = sequence("first");
  await vi.advanceTimersByTimeAsync(600);
  const second = sequence("second");
  await vi.advanceTimersByTimeAsync(800);
  await Promise.all([first, second]);
  expect(written).toEqual(["first:1", "second:1", "second:2"]);
});
