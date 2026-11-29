import Link from "next/link";
import Glance, { type GlanceTile } from "@/components/home/Glance";
import Portrait from "@/components/home/Portrait";
import { storyCopy, type Project } from "@/data/projects";
import Poster from "./Poster";

function tilesFor(project: Project): GlanceTile[] {
  const { tiles } = storyCopy;
  const list: GlanceTile[] = [];
  if (project.year) list.push({ value: project.year, label: tiles.year });
  if (project.teamType) {
    list.push({ value: project.teamType, label: project.teamType === "Solo" ? tiles.solo : tiles.team });
  }
  list.push(
    { value: String(project.showcase.steps.length), label: tiles.steps },
    { value: String(project.technical.stack.length), label: tiles.stack },
  );
  return list;
}

// The opening of a story (`s-top`): where the reader is, the project's name
// as the page's h1, its result and pitch, the poster in the tilting frame,
// and a row of number tiles.
export default function StoryHero({ project, next }: { project: Project; next: Project }) {
  const { showcase } = project;
  return (
    <section id="s-top" aria-labelledby="s-top-title" className="story-hero">
      <div>
        <p className="story-crumb">
          <Link href={storyCopy.portfolioHref}>{storyCopy.crumbHome}</Link>
          <span aria-hidden="true">/</span>
          <span>{storyCopy.crumbHere}</span>
        </p>
        <h1 id="s-top-title" className="type-display">
          {project.title}
        </h1>
        <p className="story-what">{showcase.what}</p>
        <p className="story-result">{project.resultHeadline}</p>
        <p className="story-lede">{showcase.pitch}</p>
        <div className="story-btns">
          <Link href={`/#demo-${project.slug}`} className="story-btn story-btn-main">
            {storyCopy.tryDemo}
          </Link>
          <Link href={`/projects/${next.slug}`} className="story-btn">
            {storyCopy.nextStoryLead}
            {next.showcase.tab}
          </Link>
        </div>
      </div>
      <Portrait
        tags={{
          a: project.role ? (
            <>
              {project.role}
              {project.year ? <small>{project.year}</small> : null}
            </>
          ) : undefined,
          b: project.teamType ? (project.teamType === "Solo" ? storyCopy.soloTag : storyCopy.teamTag) : undefined,
        }}
      >
        <Poster project={project} />
      </Portrait>
      <Glance tiles={tilesFor(project)} />
    </section>
  );
}
