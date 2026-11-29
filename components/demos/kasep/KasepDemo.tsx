"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DEFAULT_BOARD, INGREDIENTS, RECIPES, kasepCopy } from "@/data/demo-samples";
import type { Project } from "@/data/projects";
import { matchRecipes, toggleIngredient, type RecipeMatch } from "@/lib/demos/kasep";
import DemoFrame from "../DemoFrame";
import { useStepRunner } from "../useStepRunner";
import { IngredientIcon } from "./icons";

/** The demo takes its first photo by itself, this long after it appears. */
const FIRST_RUN_MS = 900;
const SEND_MS = 700;
/** Per ingredient found. */
const ITEM_MS = 330;
const SETTLE_MS = 450;
const MATCH_MS = 650;
/** Each recipe rises in this much later than the one above it. */
const STAGGER_MS = 90;

type Phase = "camera" | "busy" | "done";

const NAME: Record<string, string> = Object.fromEntries(INGREDIENTS.map((item) => [item.key, item.name]));

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Kasep: put ingredients on the board, take the photo, get recipes. The
 * "photo" walks the three steps the real app runs. Changing the board at any
 * point ends the scan in progress and goes back to the camera.
 */
export default function KasepDemo({ project }: { project: Project }) {
  const { showcase } = project;
  const { views, set, reset, begin, cancel, wait } = useStepRunner(showcase.steps);
  const [sel, setSel] = useState(DEFAULT_BOARD);
  const [phase, setPhase] = useState<Phase>("camera");
  /** The green line is on the board. It stops a little before the scan ends. */
  const [sweeping, setSweeping] = useState(false);
  /** How many ingredients on the board, in order, the scan has boxed. */
  const [found, setFound] = useState(0);
  /** What the last finished scan returned. Shown only while its recipes are on screen. */
  const [matches, setMatches] = useState<RecipeMatch[] | null>(null);
  const [note, setNote] = useState("");
  const [ping, setPing] = useState(0);
  const titleId = useId();

  // What the timer of the first run reads when it fires, long after the render that set it.
  const latest = useRef({ sel, phase });
  const show = useCallback((next: Phase) => {
    latest.current.phase = next;
    setPhase(next);
  }, []);

  const shoot = useCallback(
    async (board: string[]) => {
      if (board.length === 0) return;
      // Always from the camera: the steps are idle and nothing is boxed yet.
      const run = begin();
      show("busy");
      setSweeping(true);
      set(0, "on", kasepCopy.sending);
      if (!(await wait(SEND_MS, run))) return;
      set(0, "done", kasepCopy.received);
      set(1, "on", kasepCopy.looking);
      const names: string[] = [];
      for (const key of board) {
        if (!(await wait(ITEM_MS, run))) return;
        names.push(NAME[key]);
        setFound(names.length);
        set(1, "on", names.join(", "));
      }
      if (!(await wait(SETTLE_MS, run))) return;
      set(1, "done", kasepCopy.found(names));
      set(2, "on", kasepCopy.matching);
      setSweeping(false);
      if (!(await wait(MATCH_MS, run))) return;
      const result = matchRecipes(board, RECIPES);
      set(2, "done", result.length > 0 ? kasepCopy.matched(result.length) : kasepCopy.noMatch);
      setMatches(result);
      show("done");
      setPing((count) => count + 1);
    },
    [begin, set, show, wait],
  );

  /** Ends whatever is running and shows the camera again, with nothing found. */
  const backToCamera = () => {
    cancel();
    reset();
    show("camera");
    setSweeping(false);
    setFound(0);
  };

  const toggle = (key: string) => {
    const next = toggleIngredient(latest.current.sel, key);
    if (next.full) {
      // The board is as it was, so a scan in progress carries on.
      setNote(kasepCopy.boardFull);
      return;
    }
    setNote("");
    latest.current.sel = next.sel;
    setSel(next.sel);
    backToCamera();
  };

  const onGo = () => {
    if (phase === "done") backToCamera();
    else if (phase === "camera") void shoot(sel);
  };

  // One photo by itself, so the visitor sees what the demo does. Not if they
  // have already taken one, and at once when motion is reduced.
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (latest.current.phase === "camera") void shoot(latest.current.sel);
      },
      prefersReducedMotion() ? 0 : FIRST_RUN_MS,
    );
    return () => window.clearTimeout(timer);
  }, [shoot]);

  const canShoot = phase === "camera" && sel.length > 0;
  const raw =
    phase === "done" && matches
      ? JSON.stringify(
          {
            ingredients: sel,
            recipes: matches.map((match) => ({ name: match.name, uses: match.have.length, missing: match.missing })),
          },
          null,
          2,
        )
      : "{}";

  return (
    <DemoFrame
      project={project}
      controls={
        <div className="pantry" data-pantry>
          {INGREDIENTS.map((item) => (
            <button key={item.key} type="button" className="pick" aria-pressed={sel.includes(item.key)} onClick={() => toggle(item.key)}>
              <IngredientIcon name={item.key} />
              {item.name}
            </button>
          ))}
        </div>
      }
      device={
        <>
          <div className="device-bar">
            <b>{showcase.tab}</b>
            <span data-status role="status">
              {kasepCopy.status[phase]}
            </span>
          </div>
          {phase === "done" && matches ? (
            <div className="kasep-results" data-results role="group" aria-labelledby={titleId} tabIndex={0}>
              <p id={titleId} className="kasep-results-title" data-results-title>
                {matches.length > 0 ? kasepCopy.resultsTitle : kasepCopy.emptyTitle}
              </p>
              {matches.length > 0 ? (
                matches.map((match, index) => (
                  <div key={match.name} className="kasep-dish" data-recipe style={{ animationDelay: `${index * STAGGER_MS}ms` }}>
                    <b data-dish>{match.name}</b>
                    <p>{match.about}</p>
                    <div className="kasep-uses">{kasepCopy.uses(match.have.length)}</div>
                    {match.missing.length > 0 ? (
                      <div className="kasep-needs">{kasepCopy.stillNeeds(match.missing.map((key) => NAME[key].toLowerCase()))}</div>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="kasep-dish" data-recipe>
                  <b>{kasepCopy.emptyHeading}</b>
                  <p>{kasepCopy.emptyAdvice}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="kasep-board" data-board data-busy={sweeping ? "" : undefined}>
              {sel.length > 0 ? (
                <div className="kasep-tray">
                  {sel.map((key, index) => (
                    <div key={key} className="kasep-cell" data-cell data-found={index < found ? "" : undefined}>
                      <IngredientIcon name={key} />
                      <span>{NAME[key]}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="kasep-empty">{kasepCopy.boardEmpty}</p>
              )}
              <div className="kasep-scan" data-scan aria-hidden="true" />
            </div>
          )}
          <div className="device-foot">
            {/* aria-disabled, not disabled: the button keeps keyboard focus through a scan. */}
            <button
              type="button"
              className="device-go"
              data-go
              aria-disabled={phase === "done" || canShoot ? undefined : true}
              data-track={canShoot ? "demo_run" : undefined}
              data-track-location={canShoot ? project.slug : undefined}
              onClick={onGo}
            >
              {kasepCopy.button[phase]}
            </button>
          </div>
        </>
      }
      steps={views}
      extra={
        <details className="demo-raw">
          <summary>{kasepCopy.rawLabel}</summary>
          <pre data-raw>{raw}</pre>
        </details>
      }
      note={note}
      ping={ping}
    />
  );
}
