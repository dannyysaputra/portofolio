import { Fragment } from "react";
import type { Project } from "@/data/projects";

/** A big result longer than this many characters is set smaller, so it stays on one line. */
const SHORT_BIG = 4;

// The card that stands in for a photo on a story page: what the project is,
// its big result with the caption under it, and one numbered mark per step.
export default function Poster({ project }: { project: Project }) {
  const { sub, big, cap, steps } = project.showcase;
  return (
    <div className="poster" data-poster>
      <small className="type-label">{sub}</small>
      <div>
        <div className={big.length > SHORT_BIG ? "poster-big sm" : "poster-big"} data-poster-big>
          {big}
        </div>
        <div className="poster-cap">{cap}</div>
      </div>
      <div className="poster-trail" data-trail aria-hidden="true">
        {steps.map((step, i) => (
          <Fragment key={step.title}>
            {i > 0 ? <b /> : null}
            <i>{i + 1}</i>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
