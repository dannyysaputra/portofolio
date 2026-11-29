import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleDeferredLoad } from "./use-deferred-load";
import { EARLY_INTERACTION_FLAG, earlyInteractionScript } from "./early-interaction";

type Listener = () => void;

function fakeWindow(withIdle: boolean) {
  const listeners = new Map<string, Set<Listener>>();
  let idle: Listener | undefined;
  const win: Record<string, unknown> = {
    addEventListener: (type: string, cb: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(cb);
    },
    removeEventListener: (type: string, cb: Listener) => {
      listeners.get(type)?.delete(cb);
    },
  };
  if (withIdle) {
    win.requestIdleCallback = (cb: Listener) => {
      idle = cb;
      return 1;
    };
    win.cancelIdleCallback = () => {
      idle = undefined;
    };
  }
  return {
    win,
    fire: (type: string) => [...(listeners.get(type) ?? [])].forEach((cb) => cb()),
    count: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
    runIdle: () => {
      const cb = idle;
      idle = undefined;
      cb?.();
    },
    hasIdle: () => idle !== undefined,
  };
}

function setup(readyState: string, withIdle = true) {
  const fake = fakeWindow(withIdle);
  const doc = { readyState };
  vi.stubGlobal("window", fake.win);
  vi.stubGlobal("document", doc);
  return { ...fake, doc };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("scheduleDeferredLoad", () => {
  it("does nothing until the visitor interacts", () => {
    const env = setup("complete");
    const onReady = vi.fn();
    scheduleDeferredLoad(onReady);
    env.runIdle();
    vi.advanceTimersByTime(10_000);
    expect(onReady).not.toHaveBeenCalled();
  });

  it.each(["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"])(
    "fires after %s, once the browser is idle",
    (trigger) => {
      const env = setup("complete");
      const onReady = vi.fn();
      scheduleDeferredLoad(onReady);
      env.fire(trigger);
      expect(onReady).not.toHaveBeenCalled();
      env.runIdle();
      expect(onReady).toHaveBeenCalledTimes(1);
    },
  );

  it("waits for the page load when the visitor interacts early", () => {
    const env = setup("loading");
    const onReady = vi.fn();
    scheduleDeferredLoad(onReady);
    env.fire("scroll");
    expect(env.hasIdle()).toBe(false);
    env.fire("load");
    env.runIdle();
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("fires only once however many times the visitor interacts", () => {
    const env = setup("complete");
    const onReady = vi.fn();
    scheduleDeferredLoad(onReady);
    env.fire("scroll");
    env.fire("keydown");
    env.fire("pointermove");
    env.runIdle();
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(env.count()).toBe(0);
  });

  it("uses a short timer where requestIdleCallback is missing", () => {
    const env = setup("complete", false);
    const onReady = vi.fn();
    scheduleDeferredLoad(onReady);
    env.fire("touchstart");
    vi.advanceTimersByTime(299);
    expect(onReady).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("cancel before interaction removes every listener", () => {
    const env = setup("complete");
    const onReady = vi.fn();
    const cancel = scheduleDeferredLoad(onReady);
    cancel();
    expect(env.count()).toBe(0);
    env.fire("scroll");
    env.runIdle();
    expect(onReady).not.toHaveBeenCalled();
  });

  it("cancel while waiting for idle never fires", () => {
    const env = setup("complete");
    const onReady = vi.fn();
    const cancel = scheduleDeferredLoad(onReady);
    env.fire("scroll");
    cancel();
    expect(env.hasIdle()).toBe(false);
    env.runIdle();
    expect(onReady).not.toHaveBeenCalled();
  });

  it("cancel while waiting for load never fires", () => {
    const env = setup("loading");
    const onReady = vi.fn();
    const cancel = scheduleDeferredLoad(onReady);
    env.fire("scroll");
    cancel();
    expect(env.count()).toBe(0);
    env.fire("load");
    expect(env.hasIdle()).toBe(false);
    env.runIdle();
    expect(onReady).not.toHaveBeenCalled();
  });

  it("cancel while waiting on the fallback timer never fires", () => {
    const env = setup("complete", false);
    const onReady = vi.fn();
    const cancel = scheduleDeferredLoad(onReady);
    env.fire("scroll");
    cancel();
    vi.advanceTimersByTime(1000);
    expect(onReady).not.toHaveBeenCalled();
  });
});

describe("an interaction before the page's script runs", () => {
  it("counts: the loader goes straight to the idle wait without listening", () => {
    const env = setup("complete");
    env.win[EARLY_INTERACTION_FLAG] = true;
    const onReady = vi.fn();
    scheduleDeferredLoad(onReady);
    expect(env.count()).toBe(0);
    env.runIdle();
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("is recorded by the inline script on the first trigger, and only once", () => {
    const env = setup("loading");
    new Function(earlyInteractionScript)();
    expect(env.win[EARLY_INTERACTION_FLAG]).toBeUndefined();
    expect(env.count()).toBe(6);
    env.fire("keydown");
    expect(env.win[EARLY_INTERACTION_FLAG]).toBe(true);
    expect(env.count()).toBe(0);
  });

  it("without one, the loader still waits for an interaction", () => {
    const env = setup("complete");
    new Function(earlyInteractionScript)();
    const onReady = vi.fn();
    scheduleDeferredLoad(onReady);
    env.runIdle();
    expect(onReady).not.toHaveBeenCalled();
    env.fire("wheel");
    env.runIdle();
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
