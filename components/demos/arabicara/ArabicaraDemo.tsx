"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WORDS, arabicaraCopy } from "@/data/demo-samples";
import type { Project } from "@/data/projects";
import { pickArabicVoice, waveHeights, WAVE_BARS } from "@/lib/demos/arabicara";
import type { RunToken } from "@/lib/demos/runner";
import DemoFrame from "../DemoFrame";
import { useStepRunner } from "../useStepRunner";

const SAVE_MS = 600;
const TTS_MS = 900;
const STORE_MS = 600;
/** How long the word "plays" on the lesson screen. */
const PLAY_MS = 1700;

/** A flat line before the word has audio, its own wave once it does, beating while it plays. */
type Wave = "flat" | "ready" | "playing";
type Status = keyof typeof arabicaraCopy.status;

const FLAT = Array.from({ length: WAVE_BARS }, () => 4);

/**
 * Says the word with the device's Arabic voice. False when there is no
 * speech engine, no Arabic voice, or the engine fails.
 */
function speak(text: string): boolean {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    const voice = pickArabicVoice(synth.getVoices());
    if (!voice) return false;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.8;
    synth.cancel();
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/**
 * Arabicara: pick a word and watch the content pipeline save it, turn it
 * into audio and store it. The first word goes through by itself when the
 * demo appears. Sound is tried only after a visitor's click, never on that
 * automatic run. Picking another word mid-run ends the run in progress.
 */
export default function ArabicaraDemo({ project }: { project: Project }) {
  const { showcase } = project;
  const { views, set, reset, begin, alive, wait } = useStepRunner(showcase.steps);
  const [cur, setCur] = useState(0);
  const [made, setMade] = useState<number[]>([]);
  /** The library line counts the words with audio once this word is stored; until then it says there is none yet. */
  const [counted, setCounted] = useState(false);
  const [status, setStatus] = useState<Status>("lesson");
  const [wave, setWave] = useState<Wave>("flat");
  /** Play again waits while a word is being made or played. */
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState("");
  const [ping, setPing] = useState(0);

  /** The run whose word is on screen; Play again plays inside it. */
  const current = useRef<RunToken | null>(null);

  const play = useCallback(
    async (run: RunToken, index: number, byVisitor: boolean) => {
      setWave("playing");
      setStatus("playing");
      setBusy(true);
      if (byVisitor) setNote(speak(WORDS[index].ar) ? "" : arabicaraCopy.silent);
      if (!(await wait(PLAY_MS, run))) return;
      setWave("ready");
      setStatus("lesson");
      setBusy(false);
    },
    [wait],
  );

  const add = useCallback(
    async (index: number, byVisitor: boolean) => {
      const run = begin();
      current.current = run;
      const word = WORDS[index];
      setCur(index);
      setBusy(true);
      setWave("flat");
      setStatus("fresh");
      setCounted(false);
      reset();
      set(0, "on", arabicaraCopy.saving(word.latin));
      if (!(await wait(SAVE_MS, run))) return;
      set(0, "done", arabicaraCopy.saved(word.latin, word.meaning));
      set(1, "on", arabicaraCopy.generating);
      setWave("ready");
      if (!(await wait(TTS_MS, run))) return;
      set(1, "done", arabicaraCopy.ready);
      set(2, "on", arabicaraCopy.storing);
      if (!(await wait(STORE_MS, run))) return;
      setMade((list) => (list.includes(index) ? list : [...list, index]));
      setCounted(true);
      set(2, "done", arabicaraCopy.stored);
      setPing((count) => count + 1);
      void play(run, index, byVisitor);
    },
    [begin, play, reset, set, wait],
  );

  // Voices load in the background in some browsers; asking once early means
  // they are there by the time a visitor presses something.
  useEffect(() => {
    try {
      window.speechSynthesis?.getVoices();
    } catch {
      // No speech engine: the preview stays silent and says so.
    }
  }, []);

  // The first word goes through by itself, on the next tick after the demo appears.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!current.current) void add(0, false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [add]);

  const onPlayAgain = () => {
    const run = current.current;
    if (busy || !run || !alive(run)) return;
    void play(run, cur, true);
  };

  const word = WORDS[cur];
  const heights = wave === "flat" ? FLAT : waveHeights(cur);

  return (
    <DemoFrame
      project={project}
      controls={
        <div className="words" data-words>
          {WORDS.map((item, index) => (
            <button
              key={item.latin}
              type="button"
              className="pick"
              aria-pressed={index === cur}
              data-track="demo_run"
              data-track-location={project.slug}
              onClick={() => void add(index, true)}
            >
              <span lang="ar" dir="rtl">
                {item.ar}
              </span>
              <small>
                {item.latin} · {item.meaning}
              </small>
            </button>
          ))}
        </div>
      }
      device={
        <>
          <div className="device-bar">
            <b>{showcase.tab}</b>
            <span data-status role="status">
              {arabicaraCopy.status[status]}
            </span>
          </div>
          <div className="arabicara-lesson">
            <div className="arabicara-word" lang="ar" dir="rtl">
              {word.ar}
            </div>
            <div className="arabicara-latin" data-latin>
              {word.latin}
            </div>
            <div className="arabicara-meaning" data-meaning>
              {word.meaning}
            </div>
            <div className="arabicara-wave" data-wave={wave} aria-hidden="true">
              {heights.map((height, index) => (
                <span key={index} style={{ height: `${height}px` }} />
              ))}
            </div>
            <p className="arabicara-library" data-library>
              {counted ? arabicaraCopy.library(made.length, WORDS.length) : arabicaraCopy.noAudio}
            </p>
          </div>
          <div className="device-foot">
            {/* aria-disabled, not disabled: the button keeps keyboard focus while the word plays. */}
            <button type="button" className="device-go" data-go aria-disabled={busy ? true : undefined} onClick={onPlayAgain}>
              {arabicaraCopy.playAgain}
            </button>
          </div>
        </>
      }
      steps={views}
      note={note}
      ping={ping}
    />
  );
}
