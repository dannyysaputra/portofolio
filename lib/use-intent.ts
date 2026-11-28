"use client";

import { useEffect, useRef } from "react";
import { parseIntent, type Intent } from "./hash-intent";

/**
 * Calls `handler` with the intent in the URL hash when it is of the given
 * kind: once on mount, and again each time the hash changes. A link to the
 * hash the page is already on changes nothing, so a click on one is read
 * too; otherwise the same link would work only the first time.
 */
export function useIntent(kind: Intent["kind"], handler: (intent: Intent) => void): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const read = () => {
      const intent = parseIntent(window.location.hash);
      if (intent && intent.kind === kind) latest.current(intent);
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const href = event.target.closest("a[href]")?.getAttribute("href");
      if (href && href.startsWith("#") && href === window.location.hash) read();
    };

    read();
    window.addEventListener("hashchange", read);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", read);
      document.removeEventListener("click", onClick);
    };
  }, [kind]);
}
