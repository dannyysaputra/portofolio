"use client";

import { useRef, type ReactNode } from "react";

const DEFAULT_MAX_DEG = 4;

// Pointer tilt using CSS perspective transforms. Mouse only; the CSS disables
// it under prefers-reduced-motion. Transform-only, so it never shifts layout.
// `max` is the lean in degrees when the pointer is at an edge of the element.
type TiltProps = { children: ReactNode; className?: string; max?: number };

export default function Tilt({ children, className = "", max = DEFAULT_MAX_DEG }: TiltProps) {
  const ref = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);

  const set = (rx: number, ry: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--tilt-ry", `${ry.toFixed(2)}deg`);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const box = area.current;
    if (!box) return;
    const { clientX, clientY } = e;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = box.getBoundingClientRect();
      const x = (clientX - r.left) / r.width - 0.5;
      const y = (clientY - r.top) / r.height - 0.5;
      set(-y * 2 * max, x * 2 * max);
    });
  };

  const onPointerLeave = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    set(0, 0);
  };

  // The pointer is read on an outer box that never tilts, as the prototype reads
  // it on `.portrait`. On the tilting element itself, a pointer near an edge
  // falls off it as it leans away, which reset the lean and set it again.
  return (
    <div ref={area} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <div ref={ref} className={`tilt ${className}`}>
        {children}
      </div>
    </div>
  );
}
