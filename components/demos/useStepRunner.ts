"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DemoStep } from "@/data/projects";
import { createRunner, type RunToken, type Runner } from "@/lib/demos/runner";

/** What one step of "What happens behind it" shows right now. */
export type StepView = { state: "idle" | "on" | "done"; text: string };

const idleViews = (steps: DemoStep[]): StepView[] => steps.map((step) => ({ state: "idle", text: step.idle }));

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The step list of one demo plus the timing of its run.
 *
 * A demo's sequence starts with `begin()` and checks every `wait()`:
 *
 *   const run = begin();
 *   set(0, "on", "Sending...");
 *   if (!(await wait(700, run))) return;
 *
 * `begin()` and `cancel()` end the run before, so a sequence that is still
 * waiting when the visitor changes the input stops there and never writes
 * into the reset screen. Under reduced motion nothing waits. The run is
 * cancelled when the demo leaves the page.
 */
export function useStepRunner(steps: DemoStep[]): {
  views: StepView[];
  set(i: number, state: StepView["state"], text?: string): void;
  /** Puts every step back to its idle line. Does not end the run; use `cancel()` or a new `begin()` for that. */
  reset(): void;
  begin(): RunToken;
  cancel(): void;
  alive(t: RunToken): boolean;
  wait(ms: number, t: RunToken): Promise<boolean>;
} {
  const [views, setViews] = useState<StepView[]>(() => idleViews(steps));
  const latestSteps = useRef(steps);
  const runner = useRef<{ instant: boolean; api: Runner } | null>(null);

  useEffect(() => {
    latestSteps.current = steps;
  });

  // Whatever is still waiting when the demo unmounts is told to stop.
  useEffect(() => () => runner.current?.api.cancel(), []);

  const set = useCallback((i: number, state: StepView["state"], text?: string) => {
    setViews((current) => current.map((view, index) => (index === i ? { state, text: text ?? view.text } : view)));
  }, []);

  const reset = useCallback(() => setViews(idleViews(latestSteps.current)), []);

  const begin = useCallback(() => {
    // Read at the start of each run, so a visitor who switches the setting gets it on the next run.
    const instant = prefersReducedMotion();
    if (!runner.current || runner.current.instant !== instant) {
      runner.current?.api.cancel();
      runner.current = { instant, api: createRunner({ instant }) };
    }
    return runner.current.api.begin();
  }, []);

  const cancel = useCallback(() => runner.current?.api.cancel(), []);
  const alive = useCallback((t: RunToken) => runner.current?.api.alive(t) ?? false, []);
  const wait = useCallback(
    (ms: number, t: RunToken) => (runner.current ? runner.current.api.wait(ms, t) : Promise.resolve(false)),
    [],
  );

  return useMemo(
    () => ({ views, set, reset, begin, cancel, alive, wait }),
    [views, set, reset, begin, cancel, alive, wait],
  );
}
