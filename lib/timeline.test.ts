import { describe, it, expect } from "vitest";
import * as t from "./timeline";
import { experience, profile } from "@/data/profile";
import { projects } from "@/data/projects";

const edu = profile.education, school = { degree: edu.degree, name: edu.school };
const tl = t.buildTimeline(experience, edu, "2026-11");
const row = (id: string) => tl.rows.find((r) => r.id === id)!;

describe("timeline", () => {
  it("reads the month in Jakarta, not UTC", () => {
    expect(t.currentYm(new Date("2026-11-30T18:00:00Z"))).toBe("2026-12");
  });
  it("places every job by month", () => {
    expect(tl.months).toBe(26);
    expect([row("solve"), row("studyo"), row("m101"), row("medisoft")].map((r) => [r.from, r.to, r.current]))
      .toEqual([[18, 25, true], [15, 25, true], [13, 14, false], [0, 5, false]]);
    expect([tl.study.from, tl.study.to]).toEqual([0, 21]);
  });
  it("grows when viewed later and survives a clock in the past", () => {
    expect(t.buildTimeline(experience, edu, "2027-02").months).toBe(29);
    expect(t.buildTimeline(experience, edu, "2020-01").months).toBe(19);
  });
  it("draws bars to scale", () => {
    const b = t.barPercent(row("medisoft"), 26);
    expect(b.left).toBe(0);
    expect(b.width).toBeCloseTo(23.077, 3);
  });
  it("keeps the cursor inside a bar exactly when the job is active", () => {
    for (const r of [...tl.rows, tl.study]) for (let i = 0; i < tl.months; i++) {
      const b = t.barPercent(r, tl.months), c = t.cursorPercent(i, tl.months);
      expect(c >= b.left && c <= b.left + b.width).toBe(i >= r.from && i <= r.to);
    }
  });
  it("knows who was active when", () => {
    expect(t.activeIds(tl, 25)).toEqual(["solve", "studyo"]);
    expect(t.activeIds(tl, 14)).toEqual(["m101", "study"]);
    expect(t.activeIds(tl, 8)).toEqual(["study"]);
  });
  it("describes a month in a sentence", () => {
    expect(t.monthLabel(tl, 14)).toBe("December 2025");
    expect(t.describeMonth(tl, 25, experience, projects, school)).toBe("Right now: Product Engineer at Solve Education! and part-time Backend Developer at Studyo.io.");
    expect(t.describeMonth(tl, 14, experience, projects, school)).toBe("Backend Developer at PT Muslim Seratus Satu, while studying Informatics Engineering. This is also the year I built Kasep, Arabicara and AI Screening Service.");
    expect(t.describeMonth(tl, 8, experience, projects, school)).toBe("Studying Informatics Engineering at UIN Sunan Gunung Djati Bandung. This is also the year I built Kasep, Arabicara and AI Screening Service.");
  });
  it("formats durations and ranges", () => {
    expect([1, 8, 12, 14].map(t.durationLabel)).toEqual(["1 month", "8 months", "1 yr", "1 yr 2 mo"]);
    expect(t.rangeLabel(experience[0])).toBe("Apr 2026 – now");
    expect(t.rangeLabel(experience[2])).toBe("Nov 2025 – Dec 2025");
  });
});

// Beyond the plan's tests: edges the plan's rules imply but its cases do not reach.
describe("timeline edges", () => {
  it("reads the month in the zone it is given, and before the roll-over", () => {
    expect(t.currentYm(new Date("2026-11-30T18:00:00Z"), "UTC")).toBe("2026-11");
    expect(t.currentYm(new Date("2026-11-30T16:59:00Z"))).toBe("2026-11");
    expect(t.currentYm(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01");
  });
  it("counts months from year zero", () => {
    expect(t.ymIndex("2024-10")).toBe(2024 * 12 + 9);
    expect(t.ymIndex("2025-01") - t.ymIndex("2024-12")).toBe(1);
  });
  it("starts at the earliest job and keeps data order", () => {
    expect(tl.startYm).toBe("2024-10");
    expect(tl.rows.map((r) => r.id)).toEqual(experience.map((j) => j.id));
    expect(tl.study).toEqual({ id: "study", from: 0, to: 21, current: false });
  });
  it("keeps current jobs and the degree inside a short timeline", () => {
    const past = t.buildTimeline(experience, edu, "2020-01");
    const last = past.months - 1;
    expect(past.rows.filter((r) => r.current).map((r) => r.to)).toEqual([last, last]);
    expect(past.study.to).toBe(last);
    expect(past.study.current).toBe(true);
    for (const r of [...past.rows, past.study]) expect(r.from >= 0 && r.to <= last && r.from <= r.to).toBe(true);
  });
  it("runs current jobs to the last month when viewed later", () => {
    const later = t.buildTimeline(experience, edu, "2027-02");
    expect(later.rows.filter((r) => r.current).map((r) => [r.id, r.to])).toEqual([["solve", 28], ["studyo", 28]]);
    expect(later.rows.find((r) => r.id === "m101")).toEqual({ id: "m101", from: 13, to: 14, current: false });
    expect(t.describeMonth(later, 28, experience, projects, school)).toMatch(/^Right now: Product Engineer/);
    expect(t.describeMonth(later, 25, experience, projects, school)).toBe("Product Engineer at Solve Education! and part-time Backend Developer at Studyo.io.");
  });
  it("puts the cursor at both ends", () => {
    expect(t.cursorPercent(0, 26)).toBe(0);
    expect(t.cursorPercent(25, 26)).toBe(100);
    expect(t.cursorPercent(0, 1)).toBe(0);
  });
  it("keeps the cursor inside exactly the active bars at any length", () => {
    for (const now of ["2020-01", "2026-12", "2027-02", "2031-07"]) {
      const x = t.buildTimeline(experience, edu, now);
      for (const r of [...x.rows, x.study]) for (let i = 0; i < x.months; i++) {
        const b = t.barPercent(r, x.months), c = t.cursorPercent(i, x.months);
        expect(c >= b.left && c <= b.left + b.width).toBe(i >= r.from && i <= r.to);
      }
    }
  });
  it("labels the first and last month", () => {
    expect(t.monthLabel(tl, 0)).toBe("October 2024");
    expect(t.monthLabel(tl, 3)).toBe("January 2025");
    expect(t.monthLabel(tl, 25)).toBe("November 2026");
  });
  it("mentions the degree only while it runs, and no projects in a year without any", () => {
    expect(t.describeMonth(tl, 21, experience, projects, school)).toBe("Product Engineer at Solve Education! and part-time Backend Developer at Studyo.io, while studying Informatics Engineering.");
    expect(t.describeMonth(tl, 22, experience, projects, school)).toBe("Product Engineer at Solve Education! and part-time Backend Developer at Studyo.io.");
    expect(t.describeMonth(tl, 0, experience, projects, school)).toBe("Software Engineer at PT Dwi Medisoft Indonesia, while studying Informatics Engineering.");
  });
  it("leaves out a project that a job already links to", () => {
    const sentence = t.describeMonth(tl, 16, experience, projects, school);
    expect(sentence).toBe("Part-time Backend Developer at Studyo.io, while studying Informatics Engineering.");
    const unlinked = experience.map((j) => ({ ...j, projectSlug: undefined }));
    expect(t.describeMonth(tl, 16, unlinked, projects, school)).toBe("Part-time Backend Developer at Studyo.io, while studying Informatics Engineering. This is also the year I built Subscriptions & automated payouts.");
  });
  it("lists one, two or three projects in plain English", () => {
    const two = projects.filter((p) => p.slug !== "kasep");
    expect(t.describeMonth(tl, 8, experience, two, school)).toMatch(/I built Arabicara and AI Screening Service\.$/);
    const one = projects.filter((p) => p.slug === "kasep");
    expect(t.describeMonth(tl, 8, experience, one, school)).toMatch(/I built Kasep\.$/);
  });
  it("formats a range from the job's own months", () => {
    expect(t.rangeLabel(experience[3])).toBe("Oct 2024 – Mar 2025");
    expect(t.durationLabel(24)).toBe("2 yr");
    expect(t.durationLabel(6)).toBe("6 months");
  });
  it("marks each January after the start", () => {
    const ticks = t.yearTicks(tl);
    expect(ticks.map((k) => k.year)).toEqual([2025, 2026]);
    expect(ticks[0].percent).toBeCloseTo((3 / 26) * 100, 6);
    expect(ticks[1].percent).toBeCloseTo((15 / 26) * 100, 6);
    expect(t.yearTicks(t.buildTimeline(experience, edu, "2027-02")).map((k) => k.year)).toEqual([2025, 2026, 2027]);
  });
});
