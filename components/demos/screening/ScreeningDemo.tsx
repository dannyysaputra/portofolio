"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CVS, DEFAULT_REQUIREMENTS, REQUIREMENTS, screeningCopy } from "@/data/demo-samples";
import type { Project } from "@/data/projects";
import { scoreCandidates, type CandidateScore } from "@/lib/demos/screening";
import DemoFrame from "../DemoFrame";
import { useStepRunner } from "../useStepRunner";

/** The demo screens the CVs by itself, this long after it appears. */
const FIRST_RUN_MS = 700;
const READ_MS = 700;
/** Per CV. */
const CV_MS = 480;
const RANK_MS = 800;

type Phase = "idle" | "busy" | "done";

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * AI Screening: switch the job's requirements on or off and screen three
 * sample CVs against them. Each CV gets its score in turn, then the list is
 * ranked. Switching a requirement at any point ends the run in progress and
 * puts every CV back to waiting.
 */
export default function ScreeningDemo({ project }: { project: Project }) {
  const { showcase } = project;
  const { views, set, reset, begin, cancel, wait } = useStepRunner(showcase.steps);
  const [need, setNeed] = useState(DEFAULT_REQUIREMENTS);
  const [phase, setPhase] = useState<Phase>("idle");
  /** The scores given so far in this run, by candidate. */
  const [scored, setScored] = useState<Record<string, CandidateScore>>({});
  /** The ranked list, once the run has finished. */
  const [ranked, setRanked] = useState<CandidateScore[] | null>(null);
  const [ping, setPing] = useState(0);

  // What the timer of the first run reads when it fires, long after the render that set it.
  const latest = useRef({ need, phase });
  const show = useCallback((next: Phase) => {
    latest.current.phase = next;
    setPhase(next);
  }, []);

  /** Ends whatever is running and puts every CV back to waiting. */
  const toWaiting = useCallback(() => {
    cancel();
    reset();
    show("idle");
    setScored({});
    setRanked(null);
  }, [cancel, reset, show]);

  const screen = useCallback(
    async (required: string[]) => {
      if (required.length === 0) return;
      const run = begin();
      show("busy");
      setScored({});
      setRanked(null);
      reset();
      set(0, "on", screeningCopy.reading(CVS.length));
      if (!(await wait(READ_MS, run))) return;
      set(0, "done", screeningCopy.read(CVS.length));
      set(1, "on", screeningCopy.checking(required.length));
      const result = scoreCandidates(required, CVS);
      const byName = Object.fromEntries(result.map((c) => [c.name, c]));
      // In the order the CVs came in; the ranking comes after.
      for (const cv of CVS) {
        if (!(await wait(CV_MS, run))) return;
        setScored((current) => ({ ...current, [cv.name]: byName[cv.name] }));
      }
      set(1, "done", screeningCopy.compared(required));
      set(2, "on", screeningCopy.ranking);
      if (!(await wait(RANK_MS, run))) return;
      setRanked(result);
      set(2, "done", screeningCopy.bestFit(result[0].name, result[0].score));
      show("done");
      setPing((count) => count + 1);
    },
    [begin, reset, set, show, wait],
  );

  const toggle = (skill: string) => {
    const current = latest.current.need;
    const next = REQUIREMENTS.filter((x) => (x === skill ? !current.includes(x) : current.includes(x)));
    latest.current.need = next;
    setNeed(next);
    toWaiting();
  };

  // With no requirement on, `screen` does nothing by itself.
  const onGo = () => {
    if (phase !== "busy") void screen(need);
  };

  // One run by itself, so the visitor sees what the demo does. Not if they
  // have already started one, and at once when motion is reduced.
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (latest.current.phase === "idle") void screen(latest.current.need);
      },
      prefersReducedMotion() ? 0 : FIRST_RUN_MS,
    );
    return () => window.clearTimeout(timer);
  }, [screen]);

  const canRun = phase !== "busy" && need.length > 0;
  const list = ranked ?? CVS.map((cv) => ({ name: cv.name, about: cv.about }));
  const raw = ranked
    ? JSON.stringify(
        ranked.map((c) => ({ candidate: c.name, score: c.score, skills_found: c.found, skills_missing: c.missing })),
        null,
        2,
      )
    : "[]";
  const status = phase === "idle" ? screeningCopy.status.idle(CVS.length) : screeningCopy.status[phase];
  const label = phase === "idle" ? screeningCopy.button.idle(CVS.length) : screeningCopy.button[phase];

  return (
    <DemoFrame
      project={project}
      controls={
        <div className="reqs" data-reqs>
          {REQUIREMENTS.map((skill) => (
            <button key={skill} type="button" className="pick" aria-pressed={need.includes(skill)} onClick={() => toggle(skill)}>
              {skill}
            </button>
          ))}
        </div>
      }
      device={
        <>
          <div className="device-bar">
            <b>{screeningCopy.job}</b>
            <span data-status role="status">
              {status}
            </span>
          </div>
          <ol className="cvs" data-cvs>
            {list.map((cv) => {
              const result = scored[cv.name];
              return (
                <li key={cv.name} className="cv" data-cv data-done={result ? "" : undefined}>
                  <div className="cv-head">
                    <b>{cv.name}</b>
                    <span className="cv-score" data-score>
                      {result ? `${result.score}%` : screeningCopy.noScore}
                    </span>
                  </div>
                  <p>{cv.about}</p>
                  <div className="meter" aria-hidden="true">
                    <i data-meter style={{ width: `${result ? result.score : 0}%` }} />
                  </div>
                  <div className="cv-tags" data-tags>
                    {result
                      ? [
                          ...result.found.map((skill) => <span key={skill}>{skill}</span>),
                          ...result.missing.map((skill) => (
                            <span key={skill} data-gap>
                              {screeningCopy.needs(skill)}
                            </span>
                          )),
                        ]
                      : null}
                  </div>
                </li>
              );
            })}
          </ol>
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
              {label}
            </button>
          </div>
        </>
      }
      steps={views}
      extra={
        <details className="demo-raw">
          <summary>{screeningCopy.rawLabel}</summary>
          {/* Focusable: the ranked list is taller than the block, so keyboard users must be able to scroll it. */}
          <pre data-raw tabIndex={0}>
            {raw}
          </pre>
        </details>
      }
      note={need.length === 0 ? screeningCopy.noRequirements : ""}
      ping={ping}
    />
  );
}
