import type { ReactNode } from "react";

export type Pane = {
  label: string;
  /** The lit pane gets the brass edge and the brighter text. */
  lit?: boolean;
  children: ReactNode;
};

// Two panes side by side, one stacked over the other on a phone. Used for
// the problem against what was built, and for what was chosen against what
// it cost.
export default function BeforeAfter({ panes }: { panes: [Pane, Pane] | [Pane] }) {
  return (
    <div className="story-ba" data-reveal>
      {panes.map((pane) => (
        <div key={pane.label} data-pane data-lit={pane.lit ? "" : undefined}>
          <small className="type-label">{pane.label}</small>
          {pane.children}
        </div>
      ))}
    </div>
  );
}

/** A list with a brass dot before each line. */
export function DotList({ items }: { items: string[] }) {
  return (
    <ul className="dot-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
