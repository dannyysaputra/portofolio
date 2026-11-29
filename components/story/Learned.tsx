import { storyCopy } from "@/data/projects";
import { DotList } from "./BeforeAfter";

// The lesson as a large quote, beside what comes next.
export default function Learned({ lesson, nextSteps }: { lesson: string; nextSteps?: string[] }) {
  return (
    <div className="story-feat story-feat-even">
      <p className="story-quote" data-quote>
        {lesson}
      </p>
      {nextSteps?.length ? (
        <div>
          <p className="type-label story-feat-label">{storyCopy.nextSteps}</p>
          <DotList items={nextSteps} />
        </div>
      ) : null}
    </div>
  );
}
