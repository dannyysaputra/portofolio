import ProjectTabs from "@/components/demos/ProjectTabs";
import SectionHead from "@/components/ui/SectionHead";
import { featuredProjects as projects, projectsCopy } from "@/data/projects";
import { sections } from "@/data/sections";

const SECTION_ID = "projects";
const head = sections.find((section) => section.id === SECTION_ID);

/**
 * Five projects, each with a demo the visitor can run. Without JavaScript
 * the demos cannot run, so a plain list links every project's story instead.
 */
export default function Projects({ shape }: { shape: number }) {
  return (
    <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-title`} data-cloud-shape={shape}>
      <SectionHead id={SECTION_ID} title={head?.title ?? "Projects"} sub={head?.sub} tryHint={head?.tryHint} />
      <ProjectTabs />
      <noscript>
        <ul className="story-list" data-story-list aria-label={projectsCopy.storyListLabel}>
          {projects.map((project) => (
            <li key={project.slug}>
              <a href={`/projects/${project.slug}`}>
                {project.title}: {project.showcase.pitch}
              </a>
            </li>
          ))}
        </ul>
      </noscript>
    </section>
  );
}
