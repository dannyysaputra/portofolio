import Link from "next/link";
import { storyCopy, type Project } from "@/data/projects";
import { nextProject } from "@/lib/story";

// The story page's bottom bar at 900px and below, in place of the side menu:
// back to the portfolio, into this project's demo, on to the next story.
export default function StoryDock({ project }: { project: Project }) {
  const next = nextProject(project.slug);
  return (
    <nav className="dock" aria-label={storyCopy.dock.label} data-dock>
      <Link href={storyCopy.portfolioHref}>{storyCopy.dock.portfolio}</Link>
      <Link href={`/#demo-${project.slug}`} className="dock-main">
        {storyCopy.dock.demo}
      </Link>
      <Link href={`/projects/${next.slug}`}>{storyCopy.dock.next}</Link>
    </nav>
  );
}
