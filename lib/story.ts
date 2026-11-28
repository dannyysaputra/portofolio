import { insideCopy, projects, storyParts, type Project } from "@/data/projects";

type Part = { id: string; label: string; inside?: string };

/** The parts this project's story has, in page order. Decisions and lessons are optional. */
function parts(p: Project): Part[] {
  const list: Part[] = [storyParts.top, storyParts.problem, storyParts.how, storyParts.results];
  if (p.technical.decisions?.length) list.push(storyParts.decisions);
  if (p.technical.lessons) list.push(storyParts.lessons);
  return list;
}

/** The story page's menu: one anchor per part the story has. */
export function storySections(p: Project): { id: string; label: string }[] {
  return parts(p).map(({ id, label }) => ({ id, label }));
}

/** One sentence naming what the story holds, for the teaser under a demo. */
export function insideSentence(p: Project): string {
  const names = parts(p).flatMap((part) => (part.inside ? [part.inside] : []));
  const last = names.pop();
  return `${insideCopy.lead}${names.join(", ")}, ${insideCopy.last}${last}.`;
}

/** The story after this one, in tab order; the last leads back to the first. */
export function nextProject(slug: string): Project {
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) throw new Error(`No project with the slug "${slug}".`);
  return projects[(index + 1) % projects.length];
}
