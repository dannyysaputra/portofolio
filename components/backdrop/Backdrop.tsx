"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { canRender3D } from "@/lib/can-render-3d";
import { useDeferredLoad } from "@/lib/use-deferred-load";

// three.js lives only in this chunk, which is fetched the first time
// CloudCanvas renders: after the visitor's first interaction, never before.
const CloudCanvas = dynamic(() => import("./CloudCanvas"), { ssr: false });

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
/** The server and the first render assume reduced motion, so nothing is scheduled before the real answer. */
const assumeReducedMotion = () => true;

/**
 * The 3D backdrop's loader, in the root layout so it survives page changes.
 * Renders nothing until the visitor has interacted and the browser is idle,
 * and never under reduced motion or on a device that fails canRender3D()
 * (save-data, 2 or fewer cores, 2 GB or less memory, no WebGL). The page is
 * complete without it.
 */
export default function Backdrop() {
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, assumeReducedMotion);
  const ready = useDeferredLoad(!reducedMotion);
  const [capable, setCapable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!ready || capable !== null) return;
    // The device check needs the DOM, so it runs here, once, after the wait.
    const id = requestAnimationFrame(() => setCapable(canRender3D()));
    return () => cancelAnimationFrame(id);
  }, [ready, capable]);

  if (!ready || !capable) return null;
  return <CloudCanvas />;
}
