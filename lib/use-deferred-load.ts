"use client";

import { useEffect, useState } from "react";
import { TRIGGERS, hadEarlyInteraction } from "./early-interaction";

// Calls onReady once, after the visitor's first interaction (pointer, touch,
// wheel, scroll, key), the page load, and a spell of browser idle time.
// An interaction before hydration counts too: the root layout's inline script
// records it (lib/early-interaction.ts). Visitors who never interact never
// trigger it. Returns a cancel function
// that removes every listener and pending callback.
export function scheduleDeferredLoad(onReady: () => void): () => void {
  let cancelled = false;
  let idleId: number | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const run = () => {
    if (!cancelled) onReady();
  };
  const scheduleIdle = () => {
    if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(run, { timeout: 1500 });
    else timeoutId = setTimeout(run, 300);
  };
  const onFirstInteraction = () => {
    TRIGGERS.forEach((t) => window.removeEventListener(t, onFirstInteraction));
    if (document.readyState === "complete") scheduleIdle();
    else window.addEventListener("load", scheduleIdle, { once: true });
  };
  if (hadEarlyInteraction()) onFirstInteraction();
  else TRIGGERS.forEach((t) => window.addEventListener(t, onFirstInteraction, { passive: true, once: true }));

  return () => {
    cancelled = true;
    TRIGGERS.forEach((t) => window.removeEventListener(t, onFirstInteraction));
    window.removeEventListener("load", scheduleIdle);
    if (idleId !== undefined) window.cancelIdleCallback(idleId);
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  };
}

// True once the visitor has interacted, the page has loaded and the browser is
// idle. Stays false while `enabled` is false (for example under reduced motion).
export function useDeferredLoad(enabled: boolean): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    return scheduleDeferredLoad(() => setReady(true));
  }, [enabled]);

  return enabled && ready;
}
