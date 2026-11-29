"use client";

import { useRef, useState } from "react";
import { experienceCopy } from "@/data/experience";
import { cursorPercent } from "@/lib/timeline";
import { useIntent } from "@/lib/use-intent";

export type TimelineMonth = { ym: string; label: string; sentence: string; active: string[] };

export type TimelineRow = {
  id: string;
  company: string;
  title: string;
  range: string;
  duration: string;
  notes: string;
  highlight?: string;
  demoHref?: string;
  /** Where the bar starts and how wide it is, in percent of the track. */
  left: number;
  width: number;
  current: boolean;
};

type Props = {
  /** One entry per month on the timeline, oldest first. Never empty. */
  months: TimelineMonth[];
  rows: TimelineRow[];
  study: TimelineRow;
  ticks: { year: number; percent: number }[];
};

const labels = {
  slider: experienceCopy.sliderLabel,
  now: experienceCopy.nowBadge,
  demo: experienceCopy.demoLink,
};

const percent = (value: number) => `${value.toFixed(3)}%`;

/**
 * The slider and the rows it lights up. All words and positions arrive as
 * props; the only state is the selected month, which starts on the last one.
 * A `#when-YYYY-MM` link selects that month, brings the section into view
 * and moves keyboard focus to the slider.
 */
export default function ExperienceTimeline({ months, rows, study, ticks }: Props) {
  const last = months.length - 1;
  const [selected, setSelected] = useState(last);
  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);

  useIntent("month", (intent, { initial }) => {
    if (intent.kind !== "month") return;
    const index = months.findIndex((month) => month.ym === intent.ym);
    // A month outside the timeline is not an error; the link just does nothing.
    if (index === -1) return;
    setSelected(index);
    root.current?.closest("section")?.scrollIntoView();
    // Keyboard focus follows the link to the slider it moved (see useIntent).
    if (!initial) slider.current?.focus({ preventScroll: true });
  });

  const index = Math.min(Math.max(selected, 0), last);
  const month = months[index];
  const cursor = percent(cursorPercent(index, months.length));

  const renderRow = (row: TimelineRow, isStudy: boolean) => {
    const active = month.active.includes(row.id);
    return (
      <div key={row.id} className={`gantt-row${isStudy ? " gantt-study" : ""}`} data-row={row.id} data-active={active} data-reveal>
        <div className="job">
          <h3 className="type-heading">
            {row.company}
            {row.current ? <span className="job-now type-label">{labels.now}</span> : null}
          </h3>
          <p className="job-title">{row.title}</p>
          <p className="job-dates type-small">
            {row.range} · {row.duration}
          </p>
          <p className="job-notes type-small">{row.notes}</p>
          {row.highlight ? <p className="job-won type-small">{row.highlight}</p> : null}
          {row.demoHref ? (
            <a className="job-link type-small" href={row.demoHref}>
              {labels.demo}
            </a>
          ) : null}
        </div>
        <div className="track" aria-hidden="true">
          <div className="track-in">
            <span className="bar" style={{ left: percent(row.left), width: percent(row.width) }} />
            <span className="cursor" style={{ left: cursor }} />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div ref={root}>
      <div className="when">
        <p className="when-month" data-month>
          {month.label}
        </p>
        <p className="when-say" data-month-sentence aria-live="polite">
          {month.sentence}
        </p>
      </div>
      <div className="gantt">
        <div className="gantt-row gantt-axis">
          <div />
          <div className="scale">
            <div className="scale-in" aria-hidden="true">
              {ticks.map((tick) => (
                <span key={tick.year} style={{ left: percent(tick.percent) }}>
                  {tick.year}
                </span>
              ))}
            </div>
            <input
              ref={slider}
              type="range"
              min={0}
              max={last}
              step={1}
              value={index}
              onChange={(event) => setSelected(Number(event.target.value))}
              aria-label={labels.slider}
              aria-valuetext={month.label}
            />
          </div>
        </div>
        {rows.map((row) => renderRow(row, false))}
        {renderRow(study, true)}
      </div>
    </div>
  );
}
