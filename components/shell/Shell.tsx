import type { ReactNode } from "react";

/** One entry of the side menu or the bottom bar. */
export type NavItem = { href: string; label: string; count?: number };

type ShellProps = {
  /** The side menu, shown above 900px. */
  rail: ReactNode;
  /** The bottom bar, shown at 900px and below. */
  dock: ReactNode;
  /** The page's sections. They become the direct children of `<main>`. */
  children: ReactNode;
};

// The page frame: side menu and content side by side, bottom bar on phones.
export default function Shell({ rail, dock, children }: ShellProps) {
  return (
    <>
      <div className="shell">
        {rail}
        <main id="main" className="shell-main">
          {children}
        </main>
      </div>
      {dock}
    </>
  );
}
