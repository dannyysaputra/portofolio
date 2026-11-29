"use client";

import { useEffect, useRef } from "react";

// The thin brass line at the top that fills as the page scrolls. Where the
// browser has CSS scroll timelines, `.progress-bar` in app/globals.css drives
// it. This script sets `--p` (0 to 1) on every scroll as well, so the bar
// still fills where there is no scroll timeline and under reduced motion,
// which switches every animation off: the bar follows the reader's own
// scroll, so it is not motion the page starts by itself.
export default function ProgressBar() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.current?.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return <div ref={bar} className="progress-bar" aria-hidden="true" />;
}
