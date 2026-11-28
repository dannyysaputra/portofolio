import SectionHead from "@/components/ui/SectionHead";
import { experienceCopy } from "@/data/experience";
import { experience, profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { sections } from "@/data/sections";
import {
  activeIds,
  barPercent,
  buildTimeline,
  describeMonth,
  durationLabel,
  monthLabel,
  rangeLabel,
  yearTicks,
  ymIndex,
} from "@/lib/timeline";
import ExperienceTimeline, { type TimelineMonth, type TimelineRow } from "./ExperienceTimeline";

const SECTION_ID = "experience";
const head = sections.find((section) => section.id === SECTION_ID);

function ymAt(startYm: string, offset: number): string {
  const index = ymIndex(startYm) + offset;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/**
 * The jobs and the degree on one timeline. Everything is worked out here, on
 * the server, for the month it is given: where each bar sits, and what each
 * month says. The browser only keeps which month is selected.
 */
export default function Experience({ shape, nowYm }: { shape: number; nowYm: string }) {
  const { education } = profile;
  const timeline = buildTimeline(experience, education, nowYm);
  const school = { degree: education.degree, name: education.school };

  const months: TimelineMonth[] = Array.from({ length: timeline.months }, (_, i) => ({
    ym: ymAt(timeline.startYm, i),
    label: monthLabel(timeline, i),
    sentence: describeMonth(timeline, i, experience, projects, school),
    active: activeIds(timeline, i),
  }));

  const rows: TimelineRow[] = experience.map((job, index) => {
    const row = timeline.rows[index];
    return {
      id: job.id,
      company: job.company,
      title: job.title,
      range: rangeLabel(job),
      duration: durationLabel(row.to - row.from + 1),
      notes: job.notes,
      highlight: job.highlight,
      demoHref: job.projectSlug ? `#demo-${job.projectSlug}` : undefined,
      ...barPercent(row, timeline.months),
      current: row.current,
    };
  });

  const study: TimelineRow = {
    id: timeline.study.id,
    company: education.degree,
    title: education.school,
    range: education.date,
    duration: `${experienceCopy.gpaLabel} ${education.gpa} / ${education.gpaScale}`,
    notes: experienceCopy.studyNote,
    ...barPercent(timeline.study, timeline.months),
    // The badge is for jobs; the degree row never shows it.
    current: false,
  };

  return (
    <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-title`} data-cloud-shape={shape}>
      <SectionHead id={SECTION_ID} title={head?.title ?? "Experience"} sub={head?.sub} tryHint={head?.tryHint} />
      <ExperienceTimeline months={months} rows={rows} study={study} ticks={yearTicks(timeline)} />
    </section>
  );
}
