import type { ReactNode } from "react";

// The brass "Try it" pill plus one line telling the visitor what they can operate.
export default function TryHint({ children }: { children: ReactNode }) {
  return (
    <p className="type-small mt-3 flex items-baseline gap-2.5 text-fg">
      <b className="type-label flex-none rounded-[var(--radius-tag)] bg-accent px-2 py-0.5 text-accent-fg">Try it</b>
      <span>{children}</span>
    </p>
  );
}
