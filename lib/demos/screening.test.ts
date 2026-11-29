import { it, expect } from "vitest";
import { scoreCandidates } from "./screening";
import { CVS, DEFAULT_REQUIREMENTS, REQUIREMENTS, type Cv } from "@/data/demo-samples";

it("ranks the three sample CVs against the default job", () => {
  const r = scoreCandidates(DEFAULT_REQUIREMENTS, CVS);
  expect(r.map((c) => [c.name, c.score])).toEqual([["Candidate A", 100], ["Candidate B", 50], ["Candidate C", 25]]);
  expect(r[1].missing).toEqual(["REST APIs", "Docker"]);
});

it("keeps input order on a tie and returns nothing for no requirements", () => {
  expect(scoreCandidates(["Testing"], CVS).map((c) => [c.name, c.score])).toEqual([["Candidate A", 100], ["Candidate C", 100], ["Candidate B", 0]]);
  expect(scoreCandidates([], CVS)).toEqual([]);
});

it("rounds the score to a whole percent: 2 of 3 is 67, 1 of 3 is 33", () => {
  const r = scoreCandidates(["Python", "REST APIs", "PostgreSQL"], CVS);
  expect(r.map((c) => [c.name, c.score])).toEqual([["Candidate A", 100], ["Candidate B", 67], ["Candidate C", 33]]);
});

it("lists found and missing skills in the order of the requirements, and carries the CV's line", () => {
  const r = scoreCandidates(["Testing", "Docker", "Python", "Cloud deployment"], CVS);
  const c = r.find((x) => x.name === "Candidate C")!;
  expect(c.found).toEqual(["Testing", "Cloud deployment"]);
  expect(c.missing).toEqual(["Docker", "Python"]);
  expect(c.about).toBe(CVS[2].about);
  expect(r.map((x) => x.name)).toEqual(["Candidate A", "Candidate C", "Candidate B"]);
});

it("scores every requirement switched on, and a CV with no skills at zero", () => {
  const cvs: Cv[] = [...CVS, { name: "Empty", about: "Nothing listed.", skills: [] }];
  const r = scoreCandidates(REQUIREMENTS, cvs);
  expect(r.map((c) => [c.name, c.score])).toEqual([["Candidate A", 83], ["Candidate C", 50], ["Candidate B", 33], ["Empty", 0]]);
  expect(r[3]).toEqual({ name: "Empty", about: "Nothing listed.", score: 0, found: [], missing: REQUIREMENTS });
});

it("does not change the CVs it is given", () => {
  const before = JSON.stringify(CVS);
  scoreCandidates(["Testing"], CVS);
  expect(JSON.stringify(CVS)).toBe(before);
});
