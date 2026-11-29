"use client";

import { useEffect, useRef, useState } from "react";
import { contactCopy } from "@/data/contact";

/** How long the button keeps its result before going back to its label. */
const RESET_MS = 2200;

/** Thumb-sized on phones and on any screen without a mouse. */
const TOUCH_HEIGHT = "max-[900px]:min-h-11 pointer-coarse:min-h-11";

type Result = "idle" | "copied" | "selected";

const labels: Record<Result, string> = {
  idle: contactCopy.copy,
  copied: contactCopy.copied,
  selected: contactCopy.selected,
};

/**
 * The email address as a mail link, with a button that copies it. When the
 * browser refuses the clipboard, the address is selected instead so the
 * visitor can copy it by hand. `location` names the section for click tracking.
 */
export function CopyEmailButton({ email, location }: { email: string; location: string }) {
  const [result, setResult] = useState<Result>("idle");
  const address = useRef<HTMLAnchorElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(reset.current);
    };
  }, []);

  const copy = async () => {
    let next: Result = "copied";
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Blocked or missing clipboard (permissions, insecure context).
      next = "selected";
    }
    // The page may have been left while the clipboard was answering.
    if (!mounted.current) return;
    if (next === "selected" && address.current) {
      const range = document.createRange();
      range.selectNodeContents(address.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    // A second press starts the wait again.
    clearTimeout(reset.current);
    setResult(next);
    reset.current = setTimeout(() => setResult("idle"), RESET_MS);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <a
        ref={address}
        href={`mailto:${email}`}
        data-track="email_click"
        data-track-location={location}
        className={`inline-flex min-w-0 items-center text-fg underline-offset-4 [overflow-wrap:anywhere] hover:underline ${TOUCH_HEIGHT}`}
      >
        {email}
      </a>
      <button
        type="button"
        data-track="email_copy"
        data-track-location={location}
        onClick={copy}
        className={`type-small inline-flex items-center justify-center rounded-[var(--radius-control)] border border-line px-3.5 py-1.5 font-semibold text-fg transition-colors duration-200 hover:border-muted ${TOUCH_HEIGHT}`}
      >
        <span aria-live="polite">{labels[result]}</span>
      </button>
    </div>
  );
}
