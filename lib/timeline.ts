import type { Job } from "@/data/profile";
import type { Project } from "@/data/projects";

/** One bar on the timeline. `from` and `to` are month offsets from the start, both inclusive. */
export type Row = { id: string; from: number; to: number; current: boolean };
export type Timeline = { startYm: string; months: number; rows: Row[]; study: Row };

const STUDY_ID = "study";
const DEFAULT_ZONE = "Asia/Jakarta";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** The current month as "YYYY-MM", read in the given time zone rather than in UTC. */
export function currentYm(date: Date = new Date(), timeZone: string = DEFAULT_ZONE): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}`;
}

/** Months since year zero: year * 12 + month - 1. */
export function ymIndex(ym: string): number {
  const [year, month] = ym.split("-").map(Number);
  return year * 12 + month - 1;
}

function ymOf(index: number): { year: number; month: number } {
  return { year: Math.floor(index / 12), month: index % 12 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * The timeline starts at the earliest job start and ends at the later of `nowYm`
 * and the latest job start, so a clock set in the past cannot cut a job off.
 * A job without an end runs to the last month.
 */
export function buildTimeline(jobs: Job[], education: { start: string; end: string }, nowYm: string): Timeline {
  const starts = jobs.map((job) => ymIndex(job.start));
  const now = ymIndex(nowYm);
  const first = Math.min(...starts);
  const lastIndex = Math.max(now, ...starts);
  const months = lastIndex - first + 1;
  const last = months - 1;

  const rows = jobs.map((job): Row => {
    const current = job.end === undefined;
    const from = clamp(ymIndex(job.start) - first, 0, last);
    const to = current ? last : clamp(ymIndex(job.end as string) - first, from, last);
    return { id: job.id, from, to, current };
  });

  const studyEnd = ymIndex(education.end);
  const studyFrom = clamp(ymIndex(education.start) - first, 0, last);
  const study: Row = {
    id: STUDY_ID,
    from: studyFrom,
    to: clamp(studyEnd - first, studyFrom, last),
    current: studyEnd >= now,
  };

  const { year, month } = ymOf(first);
  return { startYm: `${year}-${String(month + 1).padStart(2, "0")}`, months, rows, study };
}

/** Where a bar sits, in percent of the track. Each month is one equal slot. */
export function barPercent(row: Row, months: number): { left: number; width: number } {
  const left = (row.from / months) * 100;
  const right = ((row.to + 1) / months) * 100;
  return { left, width: right - left };
}

/** Where the cursor sits for month `i`: the first month at 0, the last at 100. */
export function cursorPercent(i: number, months: number): number {
  return months > 1 ? (i / (months - 1)) * 100 : 0;
}

function covers(row: Row, i: number): boolean {
  return i >= row.from && i <= row.to;
}

/** The rows active in month `i`: jobs in data order, then "study". */
export function activeIds(tl: Timeline, i: number): string[] {
  const ids = tl.rows.filter((row) => covers(row, i)).map((row) => row.id);
  return covers(tl.study, i) ? [...ids, STUDY_ID] : ids;
}

function monthAt(tl: Timeline, i: number): { year: number; month: number } {
  return ymOf(ymIndex(tl.startYm) + i);
}

/** "December 2025". */
export function monthLabel(tl: Timeline, i: number): string {
  const { year, month } = monthAt(tl, i);
  return `${MONTHS[month]} ${year}`;
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** One sentence about month `i`: the jobs running, the degree, and the projects built that year. */
export function describeMonth(
  tl: Timeline,
  i: number,
  jobs: Job[],
  projects: Project[],
  school: { degree: string; name: string },
): string {
  const active = tl.rows.filter((row) => covers(row, i)).map((row) => row.id);
  const says = jobs.filter((job) => active.includes(job.id)).map((job) => job.say);
  const studying = covers(tl.study, i);

  let sentence = "";
  if (says.length > 0) {
    sentence = says.join(" and ") + (studying ? `, while studying ${school.degree}.` : ".");
  } else if (studying) {
    sentence = `Studying ${school.degree} at ${school.name}.`;
  }

  const year = String(monthAt(tl, i).year);
  const linked = new Set(jobs.map((job) => job.projectSlug).filter(Boolean));
  const built = projects.filter((p) => p.year === year && !linked.has(p.slug)).map((p) => p.title);
  if (built.length > 0) {
    sentence += `${sentence ? " " : ""}This is also the year I built ${joinNames(built)}.`;
  }

  const capitalised = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  return (i === tl.months - 1 ? "Right now: " : "") + capitalised;
}

/** "8 months", "1 yr", "1 yr 2 mo". */
export function durationLabel(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? "month" : "months"}`;
  const rest = months % 12;
  return `${Math.floor(months / 12)} yr${rest ? ` ${rest} mo` : ""}`;
}

function shortYm(ym: string): string {
  const { year, month } = ymOf(ymIndex(ym));
  return `${MONTHS[month].slice(0, 3)} ${year}`;
}

/** "Apr 2026 – now" or "Nov 2025 – Dec 2025". */
export function rangeLabel(job: Job): string {
  return `${shortYm(job.start)} – ${job.end ? shortYm(job.end) : "now"}`;
}

/** One tick for each January after the start, placed on the same scale as the bars. */
export function yearTicks(tl: Timeline): { year: number; percent: number }[] {
  const first = ymIndex(tl.startYm);
  const ticks: { year: number; percent: number }[] = [];
  for (let year = Math.floor(first / 12) + 1; year * 12 - first < tl.months; year++) {
    ticks.push({ year, percent: ((year * 12 - first) / tl.months) * 100 });
  }
  return ticks;
}
