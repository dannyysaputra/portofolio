"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { storyCopy, type DemoStep } from "@/data/projects";
import { createRunner, type Runner } from "@/lib/demos/runner";

const STEP_MS = 1500;

const noSubscribe = () => () => {};
const isClient = () => true;
const isServer = () => false;

type FlowState = "idle" | "on" | "done";

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The story's "How it works" as a step-through. Picking step `i` marks the
 * earlier steps done and `i` on; "Play the steps" walks them 1500 ms apart
 * and then marks them all done. The panel beside the list shows the current
 * step's note and its tools.
 *
 * Picking a step or playing again ends the play before it, so a stale play
 * never moves the list on. Under reduced motion play finishes at once.
 */
export default function StoryFlow({ steps }: { steps: DemoStep[] }) {
  // The step the panel shows, and whether every step is done (after a play).
  const [current, setCurrent] = useState(0);
  const [allDone, setAllDone] = useState(false);
  // False in the server HTML, true once the page's script answers clicks.
  const ready = useSyncExternalStore(noSubscribe, isClient, isServer);
  const runner = useRef<{ instant: boolean; api: Runner } | null>(null);

  // A play still waiting when the page is left is told to stop.
  useEffect(() => () => runner.current?.api.cancel(), []);

  const show = (i: number) => {
    setCurrent(i);
    setAllDone(false);
  };

  const pick = (i: number) => {
    runner.current?.api.cancel();
    show(i);
  };

  const play = async () => {
    // Read at each play, so a reader who switches the setting gets it on the next one.
    const instant = prefersReducedMotion();
    if (!runner.current || runner.current.instant !== instant) {
      runner.current?.api.cancel();
      runner.current = { instant, api: createRunner({ instant }) };
    }
    const { api } = runner.current;
    const run = api.begin();
    // `wait` answers false as soon as a pick or a new play ends this run, and
    // nothing else awaits, so the run is still current wherever it writes.
    for (let i = 0; i < steps.length; i++) {
      show(i);
      if (!(await api.wait(STEP_MS, run))) return;
    }
    setAllDone(true);
  };

  const stateOf = (i: number): FlowState => (allDone || i < current ? "done" : i === current ? "on" : "idle");
  const step = steps[current];

  return (
    <div className="flow" data-flow data-ready={ready ? "" : undefined}>
      <div className="flow-side">
        <ol className="steps steps-pick">
          {steps.map((s, i) => (
            <li key={s.title} data-flow-step data-state={stateOf(i)}>
              <button type="button" aria-current={stateOf(i) === "on" ? "step" : undefined} onClick={() => pick(i)}>
                <b>{s.title}</b>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="story-btn" data-play onClick={play}>
          {storyCopy.flow.play}
        </button>
      </div>
      <div className="flow-panel" data-flow-panel aria-live="polite">
        <small className="type-label">{storyCopy.flow.stepOf(current + 1, steps.length)}</small>
        <h3>{step.title}</h3>
        <p>{step.note}</p>
        {step.tech.length ? (
          <ul className="facts">
            {step.tech.map((tool) => (
              <li key={tool} data-key>
                {tool}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
