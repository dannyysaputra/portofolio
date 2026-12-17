import type { ReactNode } from "react";

/** One entry of the side menu or the bottom bar. */
export type NavItem = { href: string; label: string; count?: number };

type ShellProps = {
  /** The homepage masthead or the desktop story menu. */
  rail: ReactNode;
  /** The bottom bar, shown at 900px and below. */
  dock: ReactNode;
  /** The page's sections. They become the direct children of `<main>`. */
  children: ReactNode;
};

// The homepage and project stories share the same main landmark and mobile dock.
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
