import Image from "next/image";
import { storyCopy, type Project } from "@/data/projects";

/**
 * How wide the screenshot is drawn, not how wide its frame is. The frame
 * (`.story-shot`, 190px by 394px) shows only the phone in a wide picture
 * (1827 by 958), so `object-fit: cover` and the 1.13 zoom draw it about 850px
 * wide. A `sizes` of the frame's width made the browser fetch a 256px file and
 * blow it up, blurring the phone.
 */
const SHOT_DRAWN_WIDTH = "850px";

// One tile per result, its short label in brass over the full sentence, and
// the screenshot of the real app when the project has one, cropped to the
// phone in the picture.
export default function Results({ project }: { project: Project }) {
  const { resultLabels, shot } = project.showcase;
  return (
    <>
      <div className="wins story-wins">
        {project.results.map((result, i) => (
          <div key={result} className="win" data-reveal>
            <div className="win-result" data-result-label>
              {resultLabels[i]}
            </div>
            <p>{result}</p>
          </div>
        ))}
      </div>
      {shot ? (
        <div className="story-feat story-shot-row">
          <div className="story-shot" data-shot>
            <Image src={shot.src} alt={shot.alt} fill sizes={SHOT_DRAWN_WIDTH} className="story-shot-img" />
          </div>
          <div>
            <p className="type-label story-feat-label">{storyCopy.shotLabel}</p>
            <h3 className="story-feat-title">{storyCopy.shotTitle}</h3>
            <p className="text-muted">{shot.caption}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
