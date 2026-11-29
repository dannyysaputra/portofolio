import Image from "next/image";
import { storyCopy, type Project } from "@/data/projects";

// One tile per result, its short label in brass over the full sentence, and
// the screenshot of the real app when the project has one, cropped to the
// phone in the picture.
export default function Results({ project }: { project: Project }) {
  const { resultLabels, shot } = project.showcase;
  return (
    <>
      <div className="wins story-wins">
        {project.results.map((result, i) => (
          <div key={result} className="win">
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
            <Image src={shot.src} alt={shot.alt} fill sizes="215px" className="story-shot-img" />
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
