import { describe, it, expect } from "vitest";
import { featuredProjects, projects } from "./projects";
import { profile, experience, awards, certifications } from "./profile";
import { skillGroups } from "./skills";
import {
  INGREDIENTS,
  RECIPES,
  WORDS,
  REQUIREMENTS,
  DEFAULT_REQUIREMENTS,
  CVS,
  COMPANIES,
  PRODUCTS,
  PAYOUT_SHARE_PERCENT,
} from "./demo-samples";

describe("data", () => {
  it("keeps chronological story order and leads with payments on the homepage", () => {
    expect(featuredProjects[0].slug).toBe("subscription-payments-payouts");
    expect(projects.map((p) => p.slug)).toEqual(["kasep", "arabicara", "ai-screening-service", "lead-discovery-automation", "subscription-payments-payouts"]);
  });
  it("gives every project a complete showcase", () => {
    expect(projects.map((p) => p.showcase.steps.length)).toEqual([3, 3, 3, 4, 4]);
    for (const p of projects) expect(p.showcase.resultLabels).toHaveLength(p.results.length);
  });
  it("dates every job by month", () => {
    expect(experience.map((j) => [j.id, j.start, j.end])).toEqual([["solve", "2026-04", undefined], ["studyo", "2026-01", undefined], ["m101", "2025-11", "2025-12"], ["medisoft", "2024-10", "2025-03"]]);
    expect(experience[1].projectSlug).toBe("subscription-payments-payouts");
    expect(experience[0].highlight).toContain("still in development");
    expect(experience[2].notes).toContain("Kafka");
    expect(experience[3].notes).toContain("lab-equipment");
  });
  it("lists 23 skills in five groups, each proof pointing at something real", () => {
    expect(skillGroups.map((g) => g.name)).toEqual(["Web and backend", "AI and automation", "Data", "Payments", "Cloud and servers"]);
    const all = skillGroups.flatMap((g) => g.skills);
    expect(all).toHaveLength(23);
    expect(all.find((s) => s.name === "Python")!.evidence).toHaveLength(3);
    for (const s of all) for (const e of s.evidence) {
      if (e.ref.kind === "project") expect(projects.some((p) => p.slug === (e.ref as { slug: string }).slug)).toBe(true);
      if (e.ref.kind === "job") expect(experience.some((j) => j.id === (e.ref as { id: string }).id)).toBe(true);
    }
  });
  it("carries the Hackfest field size for the dot chart", () => {
    const h = awards.find((a) => a.title.includes("Hackfest"))!;
    expect([h.big, h.rank, h.fieldSize]).toEqual(["Top 13", 13, 650]);
    expect(certifications[0].big).toBe("RHCSA");
  });
  it("describes Danny as a backend engineer and keeps the removed stat out", () => {
    expect(profile.role).toBe("Backend Engineer");
    expect(JSON.stringify({ projects, experience, awards, skillGroups, profile })).not.toContain("40%");
  });
});

// Added beyond the plan's six tests: the plan gives the sample data no guard,
// and the demo logic in later tasks depends on these shapes.
describe("demo samples", () => {
  it("has the sample counts the demos are built around", () => {
    expect([INGREDIENTS.length, RECIPES.length, WORDS.length, REQUIREMENTS.length, CVS.length, COMPANIES.length]).toEqual([12, 9, 6, 6, 3, 5]);
    expect(DEFAULT_REQUIREMENTS).toEqual(["Python", "REST APIs", "PostgreSQL", "Docker"]);
  });
  it("only references ingredients and requirements that exist", () => {
    const keys = new Set(INGREDIENTS.map((i) => i.key));
    expect(keys.size).toBe(INGREDIENTS.length);
    for (const r of RECIPES) for (const k of r.needs) expect(keys.has(k), `${r.name} needs ${k}`).toBe(true);
    for (const r of DEFAULT_REQUIREMENTS) expect(REQUIREMENTS).toContain(r);
    for (const cv of CVS) for (const s of cv.skills) expect(REQUIREMENTS, `${cv.name} lists ${s}`).toContain(s);
  });
  it("prices products in whole cents", () => {
    expect(PRODUCTS.map((p) => p.cents)).toEqual([1200, 9600, 3000]);
    expect(PRODUCTS.map((p) => p.subscription)).toEqual([true, true, false]);
    expect(PAYOUT_SHARE_PERCENT).toBe(70);
  });
});

describe("showcase details", () => {
  it("gives every step a title, an idle line and a note", () => {
    for (const p of projects) for (const s of p.showcase.steps) {
      expect(s.title.length, p.slug).toBeGreaterThan(0);
      expect(s.idle.length, p.slug).toBeGreaterThan(0);
      expect(s.note.length, p.slug).toBeGreaterThan(0);
      for (const t of s.tech) expect(p.technical.stack, `${p.slug} step tech ${t}`).toContain(t);
    }
  });
  it("shows a simulation line and a story hook on every project", () => {
    for (const p of projects) {
      expect(p.showcase.sim.startsWith("This is a simulation"), p.slug).toBe(true);
      expect(p.showcase.hook.startsWith("How "), p.slug).toBe(true);
    }
  });
  it("keeps year, role and team as the prototype story shows them", () => {
    expect(projects.map((p) => [p.year, p.role, p.teamType])).toEqual([
      ["2025", "Fullstack AI Engineer", "Solo"],
      ["2025", "Backend Engineer", "Team"],
      ["2025", "Backend / AI Engineer", "Team"],
      [undefined, undefined, undefined],
      ["2026", "Backend Developer, part-time", "Team"],
    ]);
  });
  it("links a job's project to a real project", () => {
    for (const j of experience) if (j.projectSlug) expect(projects.some((p) => p.slug === j.projectSlug)).toBe(true);
  });
});
