"use client";

import { useState } from "react";
import type { Project } from "@/data/projects";
import DemoFrame from "./DemoFrame";
import { useStepRunner } from "./useStepRunner";

/*
 * TEMPORARY stand-in for a demo that is not built yet (Tasks 13 to 17). It
 * walks the project's steps one by one so the shared frame, the step runner
 * and the teaser's glint can be seen and tested. A finished step shows the
 * step's own longer sentence. Its labels are placeholders, not portfolio
 * copy; they leave with this file.
 */
const STEP_MS = 500;
const LABELS = { run: "Run the steps", ready: "Ready", running: "Running", done: "Done" };

export default function StubDemo({ project }: { project: Project }) {
  const { steps } = project.showcase;
  const { views, set, reset, begin, wait } = useStepRunner(steps);
  const [status, setStatus] = useState(LABELS.ready);
  const [ping, setPing] = useState(0);

  async function run() {
    const token = begin();
    reset();
    setStatus(LABELS.running);
    for (let index = 0; index < steps.length; index++) {
      set(index, "on");
      if (!(await wait(STEP_MS, token))) return;
      set(index, "done", steps[index].note);
    }
    setStatus(LABELS.done);
    setPing((count) => count + 1);
  }

  return (
    <DemoFrame
      project={project}
      controls={
        <button
          type="button"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] bg-accent px-5 font-bold text-accent-fg hover:bg-accent-hover"
          data-track="demo_run"
          data-track-location={project.slug}
          onClick={run}
        >
          {LABELS.run}
        </button>
      }
      device={
        <div className="device-bar">
          <b>{project.showcase.tab}</b>
          <span data-status>{status}</span>
        </div>
      }
      steps={views}
      ping={ping}
    />
  );
}
