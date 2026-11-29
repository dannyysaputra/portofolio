import { it, expect } from "vitest";
import { resolveEvidence } from "./skills";
import { skillGroups } from "@/data/skills";

it("turns a proof reference into a destination", () => {
  expect(resolveEvidence({ kind: "project", slug: "kasep" })).toEqual({ kind: "Project", name: "Kasep", href: "#demo-kasep", cta: "Try the project" });
  expect(resolveEvidence({ kind: "job", id: "m101" })).toEqual({ kind: "Job", name: "PT Muslim Seratus Satu", href: "#when-2025-12", cta: "See it on the timeline" });
  expect(resolveEvidence({ kind: "cert" })).toEqual({ kind: "Certification", name: "Red Hat", href: "#awards", cta: "See it in awards" });
});

// Beyond the plan's test.

it("points a job that is still running at the month it started", () => {
  expect(resolveEvidence({ kind: "job", id: "solve" })).toEqual({
    kind: "Job",
    name: "Solve Education!",
    href: "#when-2026-04",
    cta: "See it on the timeline",
  });
});

it("points a finished job at its last month", () => {
  expect(resolveEvidence({ kind: "job", id: "medisoft" }).href).toBe("#when-2025-03");
});

it("names a project by its title, not its slug", () => {
  expect(resolveEvidence({ kind: "project", slug: "ai-screening-service" })).toMatchObject({
    name: "AI Screening Service",
    href: "#demo-ai-screening-service",
  });
});

it("refuses a reference to something that does not exist", () => {
  expect(() => resolveEvidence({ kind: "project", slug: "nope" })).toThrow(/nope/);
  expect(() => resolveEvidence({ kind: "job", id: "nowhere" })).toThrow(/nowhere/);
});

it("resolves every proof in the data to a link the page understands", () => {
  const all = skillGroups.flatMap((group) => group.skills).flatMap((skill) => skill.evidence);
  expect(all.length).toBeGreaterThan(23);
  for (const item of all) {
    expect(resolveEvidence(item.ref).href).toMatch(/^#(demo-[a-z0-9-]+|when-\d{4}-(0[1-9]|1[0-2])|awards)$/);
  }
});
