import type { ReactNode } from "react";
import { projectsCopy, type Project } from "@/data/projects";
import Steps from "./Steps";
import StoryTeaser from "./StoryTeaser";
import type { StepView } from "./useStepRunner";

type DemoFrameProps = {
  project: Project;
  /** What the visitor operates, under the left column's title and hint. */
  controls: ReactNode;
  /** What goes on the device's screen. */
  device: ReactNode;
  steps: StepView[];
  /** Anything shown under the steps, such as the raw data a run returned. */
  extra?: ReactNode;
  experiment?: ReactNode;
  /** A short message under the controls; read out when it changes. */
  note?: string;
  /** A counter. Each increase replays the teaser's glint. */
  ping: number;
};

/**
 * The layout every demo shares: the project's name and pitch, the controls,
 * the device, the steps behind it, the result and stack, the line that says
 * it is a simulation, and the way into the story.
 */
export default function DemoFrame({ project, controls, device, steps, extra, experiment, note, ping }: DemoFrameProps) {
  const { showcase } = project;
  return (
    <div className="demo">
      <div className="demo-head">
        <div>
          <h3>{project.title}</h3>
          <p>{showcase.pitch}</p>
        </div>
        <span className="demo-meta type-small" data-demo-meta>
          {showcase.what} · {showcase.meta}
        </span>
      </div>

      <div className="play" data-play data-wide={showcase.device === "panel" ? "" : undefined}>
        <div className="demo-col">
          <h4>{showcase.controlsTitle}</h4>
          <p className="demo-hint type-small">{showcase.controlsHint}</p>
          {controls}
          <p className="demo-note type-small" data-note aria-live="polite">
            {note}
          </p>
        </div>
        <div className={showcase.device === "phone" ? "device-phone" : "device-panel"} data-device={showcase.device}>
          <div className="device-screen">{device}</div>
        </div>
        <div className="demo-col behind">
          <h4>{projectsCopy.behindTitle}</h4>
          <p className="demo-hint type-small">{showcase.behindHint}</p>
          <Steps steps={showcase.steps} views={steps} />
          {extra}
        </div>
      </div>

      <div className="demo-foot">
        <ul className="facts" data-facts>
          <li data-key>{project.resultHeadline}</li>
          {project.technical.stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <p className="sim type-small" data-sim>
        {showcase.sim}
      </p>
      {experiment}
      <StoryTeaser project={project} ping={ping} />
    </div>
  );
}
