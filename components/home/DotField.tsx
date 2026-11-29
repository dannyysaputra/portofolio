"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { awardsCopy } from "@/data/awards";
import { fadeDelays, litIndices } from "@/lib/dots";

/** The slowest dot starts to fade this many seconds in. The lit ones light up just after (see `.dot-field` in globals.css). */
const LONGEST_FADE_DELAY = 1.6;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
/** The server cannot know, so it renders the still version: no button until the browser says motion is fine. */
const assumeReducedMotion = () => true;

/**
 * One dot per team, with the finalists lit. Which dots are lit and how long
 * each of the others waits before fading come from a seeded generator, so the
 * server and the browser draw the same field.
 *
 * It is drawn finished. A replay shows the full field for a moment and lets
 * it narrow down again: once on its own when the field first scrolls into
 * view, and again on every press of the button. Neither happens under
 * reduced motion, where the button is not rendered at all.
 */
export default function DotField({ total, lit, seed }: { total: number; lit: number; seed: number }) {
  const litSet = useMemo(() => new Set(litIndices(total, lit, seed)), [total, lit, seed]);
  const delays = useMemo(() => fadeDelays(total, lit, seed, LONGEST_FADE_DELAY), [total, lit, seed]);

  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, assumeReducedMotion);

  // "full": every dot at full strength, with transitions off. "narrowed": the result.
  // `run` counts replays. Each press is a new run, so the effect below starts
  // again even when the field already reads "full", and a narrow asked for by
  // an earlier run is dropped instead of landing on a newer one. (Without the
  // count, a press between a run's last frame asking to narrow and React
  // drawing it folded both into "full", and the field stayed full for good.)
  const [{ phase, run }, setField] = useState<{ phase: "full" | "narrowed"; run: number }>({
    phase: "narrowed",
    run: 0,
  });

  // A press in the middle of a run starts over: the field snaps back to full
  // from wherever the fade had got to.
  const replay = useCallback(() => setField((field) => ({ phase: "full", run: field.run + 1 })), []);

  // Two frames after the full field is painted, narrow it down; the browser
  // then animates from one to the other.
  useEffect(() => {
    if (phase !== "full") return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() =>
        setField((field) => (field.run === run ? { phase: "narrowed", run } : field)),
      );
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [phase, run]);

  const field = useRef<HTMLDivElement>(null);
  const playedOnSight = useRef(false);
  useEffect(() => {
    const element = field.current;
    if (reducedMotion || playedOnSight.current || !element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        playedOnSight.current = true;
        replay();
      },
      { threshold: 0.6 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [reducedMotion, replay]);

  const narrowed = phase === "narrowed";

  return (
    <div>
      <div
        ref={field}
        className="dot-field"
        data-dots
        data-phase={phase}
        role="img"
        aria-label={awardsCopy.dotsLabel(total, lit)}
      >
        {delays.map((delay, index) =>
          litSet.has(index) ? (
            <i key={index} data-dot data-lit={narrowed ? "" : undefined} />
          ) : (
            <i key={index} data-dot style={{ transitionDelay: `${delay}s` }} />
          ),
        )}
      </div>
      <div className="dot-caption type-small">
        <span>{awardsCopy.caption(lit)}</span>
        {reducedMotion ? null : (
          <button type="button" className="replay type-small" onClick={replay}>
            {awardsCopy.replay}
          </button>
        )}
      </div>
    </div>
  );
}
