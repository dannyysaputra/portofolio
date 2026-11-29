import type { Cv } from "@/data/demo-samples";

export type CandidateScore = { name: string; about: string; score: number; found: string[]; missing: string[] };

/**
 * Scores each CV against the requirements switched on: the share of them it
 * lists, as a whole percent. Found and missing skills follow the order of
 * `required`. Highest score first; a tie keeps the order of `cvs`. With no
 * requirements there is nothing to score against, so nothing comes back.
 */
export function scoreCandidates(required: string[], cvs: Cv[]): CandidateScore[] {
  if (required.length === 0) return [];
  return cvs
    .map((cv) => {
      const found = required.filter((skill) => cv.skills.includes(skill));
      const missing = required.filter((skill) => !cv.skills.includes(skill));
      return { name: cv.name, about: cv.about, score: Math.round((found.length / required.length) * 100), found, missing };
    })
    .sort((a, b) => b.score - a.score);
}
