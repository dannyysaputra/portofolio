import type { DemoStep } from "@/data/projects";
import type { StepView } from "./useStepRunner";

/**
 * The numbered steps behind a demo. Each shows its title and one line that
 * changes as the demo runs; `data-state` is idle, on or done.
 */
export default function Steps({ steps, views }: { steps: DemoStep[]; views: StepView[] }) {
  return (
    <ol className="steps">
      {steps.map((step, index) => {
        const view = views[index];
        return (
          <li key={step.title} data-step data-state={view?.state ?? "idle"}>
            <b>{step.title}</b>
            <p className="type-small">{view?.text ?? step.idle}</p>
          </li>
        );
      })}
    </ol>
  );
}
