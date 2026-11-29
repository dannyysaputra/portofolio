import Link from "next/link";
import { storyCopy, type Project } from "@/data/projects";

// The card at the end of a story: one link to the next one, with its pitch
// and its big result.
export default function NextStory({ next }: { next: Project }) {
  return (
    <Link href={`/projects/${next.slug}`} className="next-card" data-next-story data-reveal>
      <span>
        <small className="type-label">{storyCopy.nextStory}</small>
        <b>{next.title}</b>
        <span className="next-card-pitch">{next.showcase.pitch}</span>
      </span>
      <em>{next.showcase.big}</em>
    </Link>
  );
}
