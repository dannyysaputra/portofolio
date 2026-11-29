"use client";

import { useEffect, useRef } from "react";
import { parseIntent, type Intent } from "./hash-intent";

/** How the intent arrived: `initial` is true for the hash the page was opened on. */
export type IntentSource = { initial: boolean };

/**
 * Calls `handler` with the intent in the URL hash when it is of the given
 * kind: once on mount, and again each time the hash changes. A link to the
 * hash the page is already on changes nothing, so a click on one is read
 * too; otherwise the same link would work only the first time.
 *
 * Nothing on the page carries the hash's id, so the browser leaves keyboard
 * focus on the link that was used. A handler moves it to what the intent
 * opened when `initial` is false; on the first read nobody has used a link
 * yet, and the page keeps the browser's default focus.
 */
export function useIntent(kind: Intent["kind"], handler: (intent: Intent, source: IntentSource) => void): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const read = (initial: boolean) => {
      const intent = parseIntent(window.location.hash);
      if (intent && intent.kind === kind) latest.current(intent, { initial });
    };
    const onHashChange = () => read(false);
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const href = event.target.closest("a[href]")?.getAttribute("href");
      if (href && href.startsWith("#") && href === window.location.hash) read(false);
    };

    read(true);
    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("click", onClick);
    };
  }, [kind]);
}
