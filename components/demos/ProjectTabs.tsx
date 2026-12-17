"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { featuredProjects as projects, projectsCopy } from "@/data/projects";
import { useIntent } from "@/lib/use-intent";
import { demos } from "./registry";

const tabId = (slug: string) => `project-tab-${slug}`;
// Not `demo-<slug>`: that is the hash of a link to the demo, and the browser
// would try to scroll to a panel that may still be hidden.
const panelId = (slug: string) => `project-panel-${slug}`;

/**
 * The open tab is kept in the history entry, so Back from a story finds the
 * project the visitor left from. Not in the URL: a hash would be read as a
 * link to the demo and scroll the page. Next.js keeps its own keys in the
 * same object, so they are copied along.
 */
const HISTORY_KEY = "projectTab";
function rememberTab(slug: string): void {
  try {
    window.history.replaceState({ ...(window.history.state ?? {}), [HISTORY_KEY]: slug }, "");
  } catch {
    // A browser that refuses (too many calls) only loses the restore on Back.
  }
}
function rememberedTab(): string | null {
  const saved: unknown = window.history.state?.[HISTORY_KEY];
  return typeof saved === "string" && projects.some((project) => project.slug === saved) ? saved : null;
}

/**
 * Which tab a key press moves to, or -1 when the key is not one the tabs
 * answer. Up and Down are left alone: they scroll the page.
 */
function targetIndex(key: string, index: number, last: number): number {
  switch (key) {
    case "ArrowRight":
      return index === last ? 0 : index + 1;
    case "ArrowLeft":
      return index === 0 ? last : index - 1;
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return -1;
  }
}

/**
 * The project tabs and the stage under them. A demo is mounted the first
 * time its tab is opened and stays mounted, hidden, when another tab is
 * picked, so coming back finds it as it was left. A link to `#demo-<slug>`
 * anywhere on the page opens that tab and brings the section into view.
 * The open tab is restored when the visitor comes Back to the page.
 */
export default function ProjectTabs() {
  const first = projects[0].slug;
  const [active, setActive] = useState(first);
  const [opened, setOpened] = useState<string[]>([first]);
  const root = useRef<HTMLDivElement>(null);

  const open = (slug: string) => {
    setActive(slug);
    setOpened((list) => (list.includes(slug) ? list : [...list, slug]));
    rememberTab(slug);
  };

  // Before the first paint, and before the hash intent below, which wins.
  useLayoutEffect(() => {
    const saved = rememberedTab();
    if (saved && saved !== first) open(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  useIntent("demo", (intent, { initial }) => {
    if (intent.kind !== "demo") return;
    // A project that does not exist is not an error; the link just does nothing.
    if (!projects.some((project) => project.slug === intent.slug)) return;
    if (initial) setOpened([intent.slug]);
    open(intent.slug);
    root.current?.closest("section")?.scrollIntoView();
    // Keyboard focus follows the link to the tab it opened (see useIntent).
    if (!initial) document.getElementById(tabId(intent.slug))?.focus({ preventScroll: true });
  });

  useIntent("lab", () => open("subscription-payments-payouts"));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = projects.findIndex((project) => project.slug === active);
    const target = targetIndex(event.key, index, projects.length - 1);
    if (target === -1) return;
    event.preventDefault();
    const slug = projects[target].slug;
    open(slug);
    document.getElementById(tabId(slug))?.focus();
  };

  return (
    <div ref={root} className="project-tabs">
      <div className="demo-tabs" role="tablist" aria-label={projectsCopy.tabsLabel} data-reveal onKeyDown={onKeyDown}>
        {projects.map((project) => {
          const selected = project.slug === active;
          return (
            <button
              key={project.slug}
              type="button"
              role="tab"
              id={tabId(project.slug)}
              aria-selected={selected}
              aria-controls={panelId(project.slug)}
              tabIndex={selected ? 0 : -1}
              onClick={() => open(project.slug)}
            >
              <span>{project.showcase.tab}</span>
              <small>{project.showcase.sub}</small>
            </button>
          );
        })}
      </div>
      <div className="stage" data-reveal>
        {projects.map((project) => {
          const Demo = demos[project.slug];
          return (
            <div
              key={project.slug}
              role="tabpanel"
              id={panelId(project.slug)}
              aria-labelledby={tabId(project.slug)}
              data-demo={project.slug}
              hidden={project.slug !== active}
            >
              {Demo && opened.includes(project.slug) ? <Demo project={project} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
