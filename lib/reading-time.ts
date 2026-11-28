import type { Project } from "@/data/projects";

const WORDS_PER_MINUTE = 200;

/** Whole minutes to read a project's story: its words at 200 a minute, at least one. */
export function readingMinutes(p: Project): number {
  const { technical } = p;
  const text = [
    p.problem,
    p.solution,
    ...p.results,
    technical.howItsBuilt,
    ...(technical.decisions ?? []),
    ...(technical.tradeOffs ?? []),
    technical.lessons ?? "",
    ...(technical.nextSteps ?? []),
  ].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
