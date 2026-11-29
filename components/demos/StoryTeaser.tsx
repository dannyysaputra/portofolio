import Link from "next/link";
import { projectsCopy, type Project } from "@/data/projects";
import { readingMinutes } from "@/lib/reading-time";
import { insideSentence } from "@/lib/story";

/**
 * The single way from a demo into the project's story. `ping` is a counter:
 * each time it goes up, a brass glint runs across the card once and the
 * "Read the story" pill pops, to point at the story after a demo has run.
 */
export default function StoryTeaser({ project, ping = 0 }: { project: Project; ping?: number }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="teaser"
      data-story-link
      data-track="story_open"
      data-track-location={project.slug}
    >
      <span>
        <small className="type-label">{projectsCopy.teaserLabel}</small>
        <b>{project.showcase.hook}</b>
        <span className="teaser-inside type-small">
          {insideSentence(project)}{" "}
          <i>
            {readingMinutes(project)}
            {projectsCopy.minuteRead}
          </i>
        </span>
      </span>
      {/* A new key restarts the animation; nothing animates until the first run. */}
      <span key={ping} className="teaser-go" data-pinged={ping > 0 ? "" : undefined}>
        {projectsCopy.teaserCta}
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {ping > 0 ? <span key={`glint-${ping}`} className="teaser-glint" data-glint aria-hidden="true" /> : null}
    </Link>
  );
}
