"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { projects, projectsCopy } from "@/data/projects";
import { useIntent } from "@/lib/use-intent";
import { demos } from "./registry";

const tabId = (slug: string) => `project-tab-${slug}`;
// Not `demo-<slug>`: that is the hash of a link to the demo, and the browser
// would try to scroll to a panel that may still be hidden.
const panelId = (slug: string) => `project-panel-${slug}`;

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
 */
export default function ProjectTabs() {
  const first = projects[0].slug;
  const [active, setActive] = useState(first);
  const [opened, setOpened] = useState<string[]>([first]);
  const root = useRef<HTMLDivElement>(null);

  const open = (slug: string) => {
    setActive(slug);
    setOpened((list) => (list.includes(slug) ? list : [...list, slug]));
  };

  useIntent("demo", (intent) => {
    if (intent.kind !== "demo") return;
    // A project that does not exist is not an error; the link just does nothing.
    if (!projects.some((project) => project.slug === intent.slug)) return;
    open(intent.slug);
    root.current?.closest("section")?.scrollIntoView();
  });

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
