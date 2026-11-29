"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COMPANIES, leadsCopy } from "@/data/demo-samples";
import type { Project } from "@/data/projects";
import { reviewStatus, type Decision } from "@/lib/demos/leads";
import DemoFrame from "../DemoFrame";
import { useStepRunner } from "../useStepRunner";

/** The demo runs the research by itself, this long after it appears. */
const FIRST_RUN_MS = 700;
const COLLECT_MS = 600;
/** Per company: reading about it, then writing its brief. */
const READ_MS = 520;
const WRITE_MS = 420;

/** The step where a person reviews the briefs. */
const REVIEW_STEP = 3;

type Phase = "idle" | "busy" | "done";
type Decisions = Record<number, Decision | undefined>;

const ALL = COMPANIES.map((_, i) => i);

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lead discovery: leave companies out of the list, run the research, and the
 * pipeline writes a brief for each company in turn. Then the visitor marks
 * each brief as contact or skip. Changing the list at any point ends the run
 * in progress and clears the briefs and the decisions.
 */
export default function LeadsDemo({ project }: { project: Project }) {
  const { showcase } = project;
  const { views, set, reset, begin, cancel, wait } = useStepRunner(showcase.steps);
  /** The companies still in the list, by their place in COMPANIES. */
  const [kept, setKept] = useState(ALL);
  const [phase, setPhase] = useState<Phase>("idle");
  /** The companies whose brief is written, in the order they were written. */
  const [briefs, setBriefs] = useState<number[]>([]);
  /** The company being read about right now. */
  const [reading, setReading] = useState<number | null>(null);
  /** The visitor's decision on each brief, by its place in `briefs`. */
  const [decisions, setDecisions] = useState<Decisions>({});
  const [ping, setPing] = useState(0);

  // What the timers read when they fire, long after the render that set them.
  const latest = useRef({ kept, phase, decisions });
  const show = useCallback((next: Phase) => {
    latest.current.phase = next;
    setPhase(next);
  }, []);
  const record = useCallback((next: Decisions) => {
    latest.current.decisions = next;
    setDecisions(next);
  }, []);

  /** Ends whatever is running and empties the briefs. */
  const toWaiting = useCallback(() => {
    cancel();
    reset();
    show("idle");
    setBriefs([]);
    setReading(null);
    record({});
  }, [cancel, record, reset, show]);

  const research = useCallback(
    async (todo: number[]) => {
      if (todo.length === 0) return;
      const run = begin();
      show("busy");
      setBriefs([]);
      setReading(null);
      record({});
      reset();
      set(0, "on", leadsCopy.collecting);
      if (!(await wait(COLLECT_MS, run))) return;
      set(0, "done", leadsCopy.collected(todo.length));
      for (const [n, i] of todo.entries()) {
        setReading(i);
        set(1, "on", leadsCopy.readingAbout(COMPANIES[i].name));
        if (!(await wait(READ_MS, run))) return;
        set(2, "on", leadsCopy.writing(n + 1, todo.length));
        if (!(await wait(WRITE_MS, run))) return;
        setReading(null);
        setBriefs((current) => [...current, i]);
      }
      set(1, "done", leadsCopy.gathered(todo.length));
      set(2, "done", leadsCopy.written(todo.length));
      // Decisions taken while the briefs came in count from here.
      const review = reviewStatus(latest.current.decisions, todo.length);
      const anyDecided = Object.values(latest.current.decisions).some(Boolean);
      set(REVIEW_STEP, review.done ? "done" : "on", anyDecided ? review.text : leadsCopy.yourTurn);
      show("done");
      setPing((count) => count + 1);
    },
    [begin, record, reset, set, show, wait],
  );

  const toggle = (i: number) => {
    const current = latest.current.kept;
    const next = ALL.filter((k) => (k === i ? !current.includes(k) : current.includes(k)));
    latest.current.kept = next;
    setKept(next);
    toWaiting();
  };

  const decide = (place: number, choice: Decision) => {
    const current = latest.current.decisions;
    const next = { ...current, [place]: current[place] === choice ? undefined : choice };
    record(next);
    // While the briefs are still coming in, the review step waits for them.
    if (latest.current.phase !== "done") return;
    const review = reviewStatus(next, briefs.length);
    set(REVIEW_STEP, review.done ? "done" : "on", review.text);
  };

  // With every company left out, `research` does nothing by itself.
  const onGo = () => {
    if (phase !== "busy") void research(kept);
  };

  // One run by itself, so the visitor sees what the demo does. Not if they
  // have already started one, and at once when motion is reduced.
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (latest.current.phase === "idle") void research(latest.current.kept);
      },
      prefersReducedMotion() ? 0 : FIRST_RUN_MS,
    );
    return () => window.clearTimeout(timer);
  }, [research]);

  const canRun = phase !== "busy" && kept.length > 0;
  const status = briefs.length === 0 ? leadsCopy.status.idle(kept.length) : leadsCopy.status.progress(briefs.length, kept.length);
  const companyStatus = (i: number) => {
    if (!kept.includes(i)) return leadsCopy.company.out;
    if (briefs.includes(i)) return leadsCopy.company.done;
    return reading === i ? leadsCopy.company.reading : leadsCopy.company.waiting;
  };

  return (
    <DemoFrame
      project={project}
      controls={
        <div className="cos" data-companies>
          {COMPANIES.map((c, i) => (
            <button key={c.name} type="button" className="pick" aria-pressed={kept.includes(i)} onClick={() => toggle(i)}>
              <span>{c.name}</span>
              <small data-company-status>{companyStatus(i)}</small>
            </button>
          ))}
        </div>
      }
      device={
        <>
          <div className="device-bar">
            <b>{leadsCopy.title}</b>
            <span data-status role="status">
              {status}
            </span>
          </div>
          {phase === "idle" ? (
            <p className="briefs-blank" data-blank>
              {leadsCopy.blank}
            </p>
          ) : (
            <ol className="briefs" data-briefs>
              {briefs.map((i, place) => {
                const c = COMPANIES[i];
                return (
                  <li key={c.name} className="brief" data-brief>
                    <b>{c.name}</b>
                    <dl>
                      <dt>{leadsCopy.whatTheyDo}</dt>
                      <dd>{c.does}</dd>
                      <dt>{leadsCopy.worthKnowing}</dt>
                      <dd>{c.note}</dd>
                    </dl>
                    <div className="acts" role="group" aria-label={c.name}>
                      {(["yes", "no"] as const).map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          data-decision={choice}
                          aria-pressed={decisions[place] === choice}
                          onClick={() => decide(place, choice)}
                        >
                          {choice === "yes" ? leadsCopy.contact : leadsCopy.skip}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="device-foot">
            {/* aria-disabled, not disabled: the button keeps keyboard focus through a run. */}
            <button
              type="button"
              className="device-go"
              data-go
              aria-disabled={canRun ? undefined : true}
              data-track={canRun ? "demo_run" : undefined}
              data-track-location={canRun ? project.slug : undefined}
              onClick={onGo}
            >
              {leadsCopy.button[phase]}
            </button>
          </div>
        </>
      }
      steps={views}
      note={kept.length === 0 ? leadsCopy.noCompanies : ""}
      ping={ping}
    />
  );
}
