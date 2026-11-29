import Link from "next/link";
import { profile } from "@/data/profile";
import { projects, storyCopy, type Project } from "@/data/projects";
import { storySections } from "@/lib/story";

// The story page's side menu: who wrote it, the way back, the parts of this
// story (`data-nav`, marked by SectionSpy as the reader moves), and every
// story (`data-stories`, the open one marked as the current page). It carries
// `data-cloud-dock` like the home page's menu, for the 3D backdrop.
export default function StoryRail({ project }: { project: Project }) {
  return (
    <aside className="rail" data-cloud-dock>
      <div>
        <b className="type-heading block">{profile.name}</b>
        <span className="text-muted">{profile.tagline}</span>
      </div>
      <Link href={storyCopy.portfolioHref} className="rail-back">
        {storyCopy.backToPortfolio}
      </Link>
      <div>
        <p className="type-label rail-label">{storyCopy.inThisStory}</p>
        <nav aria-label={storyCopy.partsNavLabel} data-nav>
          {storySections(project).map((part) => (
            <a key={part.id} href={`#${part.id}`}>
              {part.label}
            </a>
          ))}
        </nav>
      </div>
      <div>
        <p className="type-label rail-label">{storyCopy.allStories}</p>
        <nav aria-label={storyCopy.allStories} data-stories>
          {projects.map((p) => (
            <Link
              key={p.slug}
              href={`/projects/${p.slug}`}
              aria-current={p.slug === project.slug ? "page" : undefined}
            >
              {p.showcase.tab}
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  );
}
