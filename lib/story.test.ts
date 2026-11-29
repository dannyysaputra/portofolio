import { it, expect } from "vitest";
import { storySections, insideSentence, nextProject } from "./story";
import { readingMinutes } from "./reading-time";
import { projects, type Project } from "@/data/projects";
const by = (slug: string) => projects.find((p) => p.slug === slug)!;
it("lists only the parts a story has", () => {
  expect(storySections(by("kasep")).map((s) => s.label)).toEqual(["Overview", "The problem", "How it works", "Results", "Decisions", "What I learned"]);
  expect(storySections(by("lead-discovery-automation")).map((s) => s.label)).toEqual(["Overview", "The problem", "How it works", "Results"]);
  expect(insideSentence(by("kasep"))).toBe("Inside: the problem, how it works, the results, the decisions and what they cost, and what I learned.");
  expect(insideSentence(by("lead-discovery-automation"))).toBe("Inside: the problem, how it works, and the results.");
});
it("cycles through the stories and estimates reading time", () => {
  expect(nextProject("subscription-payments-payouts").slug).toBe("kasep");
  expect(projects.map(readingMinutes)).toEqual([1, 1, 1, 1, 1]);
});

// Beyond the plan's tests.

/** A copy of a real project with some fields replaced. */
function variant(change: Omit<Partial<Project>, "technical"> & { technical?: Partial<Project["technical"]> }): Project {
  const base = by("kasep");
  return { ...base, ...change, technical: { ...base.technical, ...change.technical } };
}

/** `count` words. */
const words = (count: number) => Array.from({ length: count }, () => "word").join(" ");

/** A project whose story text is exactly `count` words, all in `problem`. */
function ofLength(count: number): Project {
  return variant({
    problem: words(count),
    solution: "",
    results: [],
    technical: { howItsBuilt: "", decisions: undefined, tradeOffs: undefined, lessons: undefined, nextSteps: undefined },
  });
}

it("gives each part of a story a distinct anchor id", () => {
  expect(storySections(by("kasep")).map((s) => s.id)).toEqual(["s-top", "s-why", "s-how", "s-results", "s-choices", "s-learned"]);
  expect(storySections(by("subscription-payments-payouts")).map((s) => s.id)).toEqual(["s-top", "s-why", "s-how", "s-results"]);
});

it("names the decisions and the lessons independently of each other", () => {
  const onlyDecisions = variant({ technical: { lessons: undefined } });
  expect(storySections(onlyDecisions).map((s) => s.label)).toEqual(["Overview", "The problem", "How it works", "Results", "Decisions"]);
  expect(insideSentence(onlyDecisions)).toBe("Inside: the problem, how it works, the results, and the decisions and what they cost.");

  const onlyLessons = variant({ technical: { decisions: undefined } });
  expect(storySections(onlyLessons).map((s) => s.label)).toEqual(["Overview", "The problem", "How it works", "Results", "What I learned"]);
  expect(insideSentence(onlyLessons)).toBe("Inside: the problem, how it works, the results, and what I learned.");

  // An empty list of decisions is no decisions.
  expect(storySections(variant({ technical: { decisions: [], lessons: undefined } })).map((s) => s.id)).toEqual(["s-top", "s-why", "s-how", "s-results"]);
});

it("goes to the next story in tab order", () => {
  expect(projects.map((p) => nextProject(p.slug).slug)).toEqual([
    "arabicara",
    "ai-screening-service",
    "lead-discovery-automation",
    "subscription-payments-payouts",
    "kasep",
  ]);
});

it("refuses a project that does not exist", () => {
  expect(() => nextProject("nope")).toThrow(/nope/);
});

it("reads at 200 words a minute, rounded, and never under a minute", () => {
  expect(readingMinutes(ofLength(0))).toBe(1);
  expect(readingMinutes(ofLength(1))).toBe(1);
  expect(readingMinutes(ofLength(299))).toBe(1);
  expect(readingMinutes(ofLength(300))).toBe(2);
  expect(readingMinutes(ofLength(499))).toBe(2);
  expect(readingMinutes(ofLength(500))).toBe(3);
  expect(readingMinutes(ofLength(2000))).toBe(10);
});

it("counts every part of the story, and nothing else", () => {
  const empty = ofLength(0);
  const text = words(300);
  const split = [words(120), words(180)];
  // Each part alone, 300 words long, is a two-minute read.
  const alone: Project[] = [
    { ...empty, problem: text },
    { ...empty, solution: text },
    { ...empty, results: split },
    { ...empty, technical: { ...empty.technical, howItsBuilt: text } },
    { ...empty, technical: { ...empty.technical, decisions: split } },
    { ...empty, technical: { ...empty.technical, tradeOffs: split } },
    { ...empty, technical: { ...empty.technical, lessons: text } },
    { ...empty, technical: { ...empty.technical, nextSteps: split } },
  ];
  expect(alone.map(readingMinutes)).toEqual([2, 2, 2, 2, 2, 2, 2, 2]);
  // All eight together: 2400 words.
  const full: Project = {
    ...empty,
    problem: text,
    solution: text,
    results: split,
    technical: { ...empty.technical, howItsBuilt: text, decisions: split, tradeOffs: split, lessons: text, nextSteps: split },
  };
  expect(readingMinutes(full)).toBe(12);
  // Text that is not part of the story does not count.
  expect(
    readingMinutes({
      ...empty,
      title: words(4000),
      summary: words(4000),
      card: { problem: words(4000), solution: words(4000), result: words(4000) },
      technical: { ...empty.technical, stack: [words(4000)] },
      showcase: { ...empty.showcase, pitch: words(4000), hook: words(4000) },
    }),
  ).toBe(1);
});

it("does not count extra spaces or line breaks as words", () => {
  const spaced = ofLength(0);
  spaced.problem = `  ${Array.from({ length: 299 }, () => "word").join("  \n ")}  `;
  expect(readingMinutes(spaced)).toBe(1);
});
